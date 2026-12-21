import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  addToOutbox,
  cancelHelpRequest,
  createHelpRequest,
  getMyRequests,
  type HelpRequest,
  type NewHelpRequest,
  readOutbox,
  removeFromOutbox,
  updateOutboxItem,
} from "@/entities/help-request";
import { ApiError } from "@/shared/api";
import { setUserId } from "@/shared/session";
import { readDraft, saveDraft } from "./draft";
import { flushOutbox, sendOutboxItem, subscribeSendResults } from "./sendOutbox";

vi.mock("@/entities/help-request", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/help-request")>()),
  createHelpRequest: vi.fn(),
  getMyRequests: vi.fn(),
  cancelHelpRequest: vi.fn(),
}));

const create = vi.mocked(createHelpRequest);
const mine = vi.mocked(getMyRequests);
const cancel = vi.mocked(cancelHelpRequest);

const BODY: NewHelpRequest = {
  category: "medical",
  urgency: "high",
  description: "Bà ngoại bị ngã",
  contactName: "Trần Thị Mai",
  contactPhone: "0912345678",
  location: { lat: 16.4637, lng: 107.5909 },
};

const stored = (over: Partial<HelpRequest> = {}): HelpRequest => ({
  id: "r1",
  ...BODY,
  status: "pending",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [],
  createdAt: "2026-12-16T03:00:00Z",
  updatedAt: "2026-12-16T03:00:00Z",
  ...over,
});

const fail = (status: number, code?: string, details?: Record<string, unknown>) =>
  new ApiError({ status, message: "x", code, details });

const online = (value: boolean) => vi.spyOn(navigator, "onLine", "get").mockReturnValue(value);

beforeEach(() => {
  online(true);
  setUserId("u1");
});

afterEach(() => {
  vi.restoreAllMocks();
  create.mockReset();
  mine.mockReset();
  cancel.mockReset();
  for (const user of ["u1", "u2"])
    for (const item of readOutbox(user)) removeFromOutbox(user, item.clientRequestId);
  window.localStorage.clear();
});

test.each([
  ["201", () => create.mockResolvedValue({ request: stored() }), { kind: "sent" }, false],
  ["network failure", () => create.mockRejectedValue(fail(0)), { kind: "retry" }, true],
  ["503", () => create.mockRejectedValue(fail(503)), { kind: "retry" }, true],
  [
    "409 open limit",
    () => create.mockRejectedValue(fail(409, "OPEN_REQUESTS_LIMIT", { limit: 5 })),
    { kind: "limit", limit: 5 },
    false,
  ],
  ["400", () => create.mockRejectedValue(fail(400)), { kind: "invalid", draft: true }, false],
  ["403", () => create.mockRejectedValue(fail(403)), { kind: "blocked" }, false],
  ["401", () => create.mockRejectedValue(fail(401)), { kind: "session-ended" }, true],
])("%s", async (_name, answer, expected, kept) => {
  answer();
  const item = addToOutbox("u1", BODY);

  const result = await sendOutboxItem("u1", item);

  expect(result).toMatchObject(expected);
  expect(readOutbox("u1").length).toBe(kept ? 1 : 0);
  if (kept) expect(readOutbox("u1")[0].attempts).toBe(1);
});

test("a retry keeps the error for the item", async () => {
  create.mockRejectedValue(fail(0));
  const item = addToOutbox("u1", BODY);
  await sendOutboxItem("u1", item);
  expect(readOutbox("u1")[0].lastError).toBe("x");
});

test("a 400 puts the body back into the draft", async () => {
  create.mockRejectedValue(fail(400));
  const item = addToOutbox("u1", BODY);
  await sendOutboxItem("u1", item);
  const { location, ...values } = BODY;
  expect(readDraft("u1")).toMatchObject({ values, location });
});

test("a 400 keeps a draft the person started meanwhile", async () => {
  create.mockRejectedValue(fail(400));
  const item = addToOutbox("u1", BODY);
  saveDraft("u1", { values: { description: "typing another" }, location: null });

  const result = await sendOutboxItem("u1", item);

  expect(result).toMatchObject({ kind: "invalid", draft: false });
  expect(readDraft("u1")).toMatchObject({ values: { description: "typing another" } });
  expect(readOutbox("u1")).toEqual([]);
});

test("attempts is saved before the API is called", async () => {
  let seen = -1;
  create.mockImplementation(async () => {
    seen = readOutbox("u1")[0].attempts;
    return { request: stored() };
  });
  await sendOutboxItem("u1", addToOutbox("u1", BODY));
  expect(seen).toBe(1);
});

test("the body sent carries clientRequestId and queuedAt", async () => {
  create.mockResolvedValue({ request: stored() });
  const item = addToOutbox("u1", BODY, new Date("2026-12-16T03:00:00Z"));
  await sendOutboxItem("u1", item);
  expect(create).toHaveBeenCalledWith({
    ...BODY,
    clientRequestId: item.clientRequestId,
    queuedAt: "2026-12-16T03:00:00.000Z",
  });
});

test("flush stops at the first retry and keeps the rest in order", async () => {
  const a = addToOutbox("u1", BODY);
  const b = addToOutbox("u1", { ...BODY, description: "second" });
  create.mockRejectedValue(fail(0));
  const results: string[] = [];

  await flushOutbox("u1", (item, result) => results.push(`${item.clientRequestId}:${result.kind}`));

  expect(create).toHaveBeenCalledTimes(1);
  expect(results).toEqual([`${a.clientRequestId}:retry`]);
  expect(readOutbox("u1").map((i) => i.clientRequestId)).toEqual([
    a.clientRequestId,
    b.clientRequestId,
  ]);
});

test("flush sends every item when all go through, and tells the subscribers", async () => {
  addToOutbox("u1", BODY);
  addToOutbox("u1", BODY);
  create.mockResolvedValue({ request: stored() });
  const heard = vi.fn();
  const stop = subscribeSendResults(heard);

  await flushOutbox("u1");
  stop();

  expect(create).toHaveBeenCalledTimes(2);
  expect(readOutbox("u1")).toEqual([]);
  expect(heard).toHaveBeenCalledTimes(2);
  expect(heard.mock.calls[0][0]).toBe("u1");
  expect(heard.mock.calls[0][2]).toMatchObject({ kind: "sent" });
});

test("does nothing while offline", async () => {
  online(false);
  addToOutbox("u1", BODY);
  await flushOutbox("u1");
  expect(create).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toHaveLength(1);
});

test("a cancel before any try just drops the item, no API call", async () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { cancelRequested: true });

  await flushOutbox("u1");

  expect(readOutbox("u1")).toEqual([]);
  expect(create).not.toHaveBeenCalled();
  expect(mine).not.toHaveBeenCalled();
});

test("a cancel after a try cancels the request on the server when it arrived", async () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1, cancelRequested: true });
  mine.mockResolvedValue({
    requests: [stored({ id: "r9", clientRequestId: item.clientRequestId })],
    openLimit: 5,
  });
  cancel.mockResolvedValue({ request: stored({ id: "r9", status: "cancelled" }) });

  await flushOutbox("u1");

  expect(cancel).toHaveBeenCalledWith("r9");
  expect(readOutbox("u1")).toEqual([]);
  expect(create).not.toHaveBeenCalled();
});

test("a cancel after a try drops the item when it never arrived", async () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1, cancelRequested: true });
  mine.mockResolvedValue({
    requests: [stored({ id: "r9", clientRequestId: "other" })],
    openLimit: 5,
  });

  await flushOutbox("u1");

  expect(cancel).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toEqual([]);
});

test("a cancel that cannot reach the server keeps the item", async () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1, cancelRequested: true });
  mine.mockRejectedValue(fail(0));

  await flushOutbox("u1");

  expect(readOutbox("u1")).toHaveLength(1);
});

test("a cancel refused for one item still cancels the next", async () => {
  const first = addToOutbox("u1", BODY);
  const second = addToOutbox("u1", { ...BODY, description: "second" });
  for (const { clientRequestId } of [first, second])
    updateOutboxItem("u1", clientRequestId, { attempts: 1, cancelRequested: true });
  mine.mockResolvedValue({
    requests: [
      stored({ id: "r1", clientRequestId: first.clientRequestId }),
      stored({ id: "r2", clientRequestId: second.clientRequestId }),
    ],
    openLimit: 5,
  });
  cancel.mockRejectedValueOnce(fail(409)); // closed meanwhile
  cancel.mockResolvedValueOnce({ request: stored({ id: "r2", status: "cancelled" }) });

  await flushOutbox("u1");

  expect(cancel.mock.calls).toEqual([["r1"], ["r2"]]);
  expect(readOutbox("u1")).toEqual([]);
});

test("a cancel refused because another account signed in keeps the items", async () => {
  const first = addToOutbox("u1", BODY);
  const second = addToOutbox("u1", { ...BODY, description: "second" });
  for (const { clientRequestId } of [first, second])
    updateOutboxItem("u1", clientRequestId, { attempts: 1, cancelRequested: true });
  mine.mockResolvedValue({
    requests: [
      stored({ id: "r1", clientRequestId: first.clientRequestId }),
      stored({ id: "r2", clientRequestId: second.clientRequestId }),
    ],
    openLimit: 5,
  });
  cancel.mockImplementation(async () => {
    setUserId("u2");
    throw fail(403);
  });

  await flushOutbox("u1");

  expect(cancel).toHaveBeenCalledTimes(1);
  expect(readOutbox("u1")).toHaveLength(2);
});

test("two flushes at once send each item once", async () => {
  // Web Locks as the browser gives them: one holder at a time, in order.
  let queue = Promise.resolve<unknown>(undefined);
  Object.defineProperty(navigator, "locks", {
    configurable: true,
    value: {
      request: (_name: string, work: () => Promise<unknown>) => {
        const run = queue.then(work);
        queue = run.catch(() => undefined);
        return run;
      },
    },
  });
  addToOutbox("u1", BODY);
  create.mockImplementation(
    () => new Promise((resolve) => setTimeout(() => resolve({ request: stored() }), 20)),
  );

  await Promise.all([flushOutbox("u1"), flushOutbox("u1")]);

  expect(create).toHaveBeenCalledTimes(1);
  delete (navigator as { locks?: unknown }).locks;
});

test("a flush for an account that is no longer signed in sends nothing", async () => {
  addToOutbox("u1", BODY);
  setUserId("u2");
  create.mockResolvedValue({ request: stored() });

  await flushOutbox("u1");

  expect(create).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toHaveLength(1);
});

test("a flush stops when another account signs in while it runs", async () => {
  addToOutbox("u1", BODY);
  const second = addToOutbox("u1", { ...BODY, description: "second" });
  create.mockImplementation(async () => {
    setUserId("u2");
    return { request: stored() };
  });

  await flushOutbox("u1");

  expect(create).toHaveBeenCalledTimes(1);
  expect(readOutbox("u1").map((i) => i.clientRequestId)).toEqual([second.clientRequestId]);
});

test("a cancel for an account that is no longer signed in is left for later", async () => {
  const item = addToOutbox("u1", BODY);
  updateOutboxItem("u1", item.clientRequestId, { attempts: 1, cancelRequested: true });
  setUserId("u2");

  await flushOutbox("u1");

  expect(mine).not.toHaveBeenCalled();
  expect(cancel).not.toHaveBeenCalled();
  expect(readOutbox("u1")).toHaveLength(1);
});

test("only the signed-in user's outbox is flushed", async () => {
  addToOutbox("u1", BODY);
  const mineItem = addToOutbox("u2", BODY);
  create.mockResolvedValue({ request: stored() });
  setUserId("u2");

  await flushOutbox("u2");

  expect(create).toHaveBeenCalledTimes(1);
  expect(create.mock.calls[0][0].clientRequestId).toBe(mineItem.clientRequestId);
  expect(readOutbox("u1")).toHaveLength(1);
});
