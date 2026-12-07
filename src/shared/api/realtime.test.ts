import { beforeEach, expect, test, vi } from "vitest";

// A stand-in for the Socket.IO client: records how it was opened and lets a
// test play what the server does (refuse it, drop it).
type Handler = (arg: unknown) => void;
const fake = vi.hoisted(() => {
  const state = {
    options: undefined as { auth?: (cb: (data: object) => void) => void } | undefined,
    handlers: new Map<string, Handler[]>(),
    connect: vi.fn(),
    disconnect: vi.fn(),
  };
  const socket = {
    on(name: string, handler: Handler) {
      state.handlers.set(name, [...(state.handlers.get(name) ?? []), handler]);
      return socket;
    },
    off() {
      return socket;
    },
    connect: (...args: unknown[]) => (state.connect(...args), socket),
    disconnect: (...args: unknown[]) => (state.disconnect(...args), socket),
  };
  return { state, socket };
});

vi.mock("socket.io-client", () => ({
  io: (_url: string, options: typeof fake.state.options) => {
    fake.state.options = options;
    return fake.socket;
  },
}));

const refreshSession = vi.fn<() => Promise<void>>();
vi.mock("./client", () => ({ refreshSession: () => refreshSession() }));

const server = (name: string, arg?: unknown) =>
  (fake.state.handlers.get(name) ?? []).forEach((handler) => handler(arg));

// What the socket sends as `auth` on its next (re)connect.
const auth = () =>
  new Promise<object>((resolve) => fake.state.options?.auth?.((data) => resolve(data)));

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

let session: typeof import("@/shared/session");

beforeEach(async () => {
  vi.resetModules();
  fake.state.handlers.clear();
  fake.state.connect.mockClear();
  fake.state.disconnect.mockClear();
  refreshSession.mockReset();
  window.localStorage.clear();
  session = await import("@/shared/session");
  const { getSocket } = await import("./realtime");
  getSocket();
});

test("a guest connects without a user id; a signed-in person sends theirs", async () => {
  expect(await auth()).toEqual({});
  session.setUserId("u1");
  expect(await auth()).toEqual({ userId: "u1" });
});

test("signing in or out reconnects, so the server puts the socket in the right rooms", () => {
  session.setUserId("u1");
  expect(fake.state.disconnect).toHaveBeenCalledTimes(1);
  expect(fake.state.connect).toHaveBeenCalledTimes(1);
  session.clearUserId("sign-out");
  expect(fake.state.connect).toHaveBeenCalledTimes(2);
});

test("refused for its session: renews it, then connects again", async () => {
  session.setUserId("u1");
  fake.state.connect.mockClear();
  refreshSession.mockResolvedValue();

  server("connect_error", new Error("unauthorized"));
  await flush();

  expect(refreshSession).toHaveBeenCalledTimes(1);
  expect(fake.state.connect).toHaveBeenCalledTimes(1);
  expect(await auth()).toEqual({ userId: "u1" });
});

test("dropped by the server as the token ran out: renews it, then connects again", async () => {
  session.setUserId("u1");
  fake.state.connect.mockClear();
  refreshSession.mockResolvedValue();

  server("disconnect", "io server disconnect");
  await flush();

  expect(refreshSession).toHaveBeenCalledTimes(1);
  expect(fake.state.connect).toHaveBeenCalledTimes(1);
});

test("a lost connection is left to Socket.IO's own reconnecting", async () => {
  session.setUserId("u1");
  server("disconnect", "transport close");
  server("connect_error", new Error("xhr poll error"));
  await flush();
  expect(refreshSession).not.toHaveBeenCalled();
});

test("when the session cannot be renewed it ends, and the socket goes on as a guest", async () => {
  session.setUserId("u1");
  refreshSession.mockRejectedValue(new Error("401"));

  server("connect_error", new Error("unauthorized"));
  await flush();

  expect(session.getUserId()).toBeNull();
  expect(session.getSessionEnd()).toBe("expiry");
  expect(await auth()).toEqual({});
});

test("refused again right after renewing: goes on as a guest instead of looping", async () => {
  session.setUserId("u1");
  refreshSession.mockResolvedValue();

  server("connect_error", new Error("unauthorized"));
  await flush();
  server("connect_error", new Error("unauthorized"));
  await flush();

  expect(refreshSession).toHaveBeenCalledTimes(1);
  expect(await auth()).toEqual({});
  // The HTTP session is not the socket's to end.
  expect(session.getUserId()).toBe("u1");
});
