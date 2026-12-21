import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { afterEach, beforeEach, expect, test } from "vitest";
import { clearUserId, getUserId, setUserId } from "@/shared/session";
import { api, http } from "./client";
import { ApiError } from "./errors";

let server: MockAdapter; // the app's own client
let bare: MockAdapter; // plain axios, which the refresh call uses

beforeEach(() => {
  server = new MockAdapter(http);
  bare = new MockAdapter(axios);
});

afterEach(() => {
  server.restore();
  bare.restore();
  clearUserId();
});

test("sends x-client-id when signed in, and not when signed out", async () => {
  const seen: (string | undefined)[] = [];
  server.onGet("/ping").reply((config) => {
    seen.push(config.headers?.["x-client-id"]);
    return [200, { message: "OK", status: 200, metadata: {} }];
  });

  await api.get("/ping");
  setUserId("u1");
  await api.get("/ping");

  expect(seen).toEqual([undefined, "u1"]);
});

test("returns only the metadata of a successful response", async () => {
  server
    .onGet("/auth/me")
    .reply(200, { message: "OK", status: 200, metadata: { user: { _id: "u1" } } });

  await expect(api.get("/auth/me")).resolves.toEqual({ user: { _id: "u1" } });
});

test("an error body becomes an ApiError with its code", async () => {
  server
    .onPost("/x")
    .reply(409, { status: 409, message: "Taken", code: "EMAIL_TAKEN", details: { a: 1 } });

  const error = await api.post("/x").catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ status: 409, code: "EMAIL_TAKEN", details: { a: 1 } });
});

test("a network failure becomes status 0", async () => {
  server.onGet("/x").networkError();

  await expect(api.get("/x")).rejects.toMatchObject({ status: 0 });
});

test("three 401s at once trigger one refresh, then all three are retried", async () => {
  setUserId("u1");
  let refreshed = false;
  bare.onPost(/\/auth\/refresh-token$/).reply(() => {
    refreshed = true;
    return [200, { message: "OK", status: 200, metadata: {} }];
  });
  server
    .onGet(/\/data\/\d/)
    .reply(() =>
      refreshed
        ? [200, { message: "OK", status: 200, metadata: "ok" }]
        : [401, { status: 401, message: "expired" }],
    );

  const results = await Promise.all([api.get("/data/1"), api.get("/data/2"), api.get("/data/3")]);

  expect(results).toEqual(["ok", "ok", "ok"]);
  expect(bare.history.post).toHaveLength(1);
});

test("a failed refresh clears the session and never navigates", async () => {
  setUserId("u1");
  const before = window.location.pathname;
  bare.onPost(/\/auth\/refresh-token$/).reply(401, { status: 401, message: "Invalid session" });
  server.onGet("/auth/me").reply(401, { status: 401, message: "expired" });

  await expect(api.get("/auth/me")).rejects.toMatchObject({ status: 401 });
  expect(getUserId()).toBeNull();
  expect(window.location.pathname).toBe(before);
});

test("a 401 from login is a real answer and is not refreshed", async () => {
  setUserId("u1");
  server.onPost("/auth/login").reply(401, { status: 401, message: "Invalid email or password" });

  await expect(api.post("/auth/login", {})).rejects.toMatchObject({ status: 401 });
  expect(bare.history.post).toHaveLength(0);
  expect(getUserId()).toBe("u1");
});

test("a request is not replayed for another account that signed in during the refresh", async () => {
  setUserId("u1");
  bare.onPost(/\/auth\/refresh-token$/).reply(() => {
    setUserId("u2"); // signed in in another tab meanwhile; the cookies are shared
    return [200, { message: "OK", status: 200, metadata: {} }];
  });
  server.onPost("/help-requests").reply(401, { status: 401, message: "expired" });

  await expect(api.post("/help-requests", {})).rejects.toMatchObject({ status: 401 });
  expect(server.history.post).toHaveLength(1);
});
