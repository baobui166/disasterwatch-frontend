import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import {
  addToOutbox,
  type HelpRequest,
  type NewHelpRequest,
  type OutboxItem,
  readOutbox,
  removeFromOutbox,
} from "@/entities/help-request";
import { ApiError } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, setUserId } from "@/shared/session";
import { flushOutbox, type SendResult } from "./sendOutbox";
import { useOutboxRunner } from "./useOutboxRunner";

type Listener = (userId: string, item: OutboxItem, result: SendResult) => void;
const listeners = new Set<Listener>();

vi.mock("./sendOutbox", () => ({
  flushOutbox: vi.fn(async () => {}),
  subscribeSendResults: (listener: Listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
}));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const flush = vi.mocked(flushOutbox);

const BODY: NewHelpRequest = {
  category: "medical",
  urgency: "high",
  description: "Bà ngoại bị ngã",
  contactName: "Trần Thị Mai",
  contactPhone: "0912345678",
  location: { lat: 16.4637, lng: 107.5909 },
};

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  setUserId("u1");
});

afterEach(() => {
  vi.useRealTimers();
  flush.mockClear();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  for (const item of readOutbox("u1")) removeFromOutbox("u1", item.clientRequestId);
  clearUserId();
  window.history.pushState({}, "", "/");
});

function start() {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  renderHook(() => useOutboxRunner(), { wrapper });
  return { invalidate };
}

const after = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

test("flushes when it starts", () => {
  start();
  expect(flush).toHaveBeenCalledWith("u1");
});

test("flushes when the network comes back", () => {
  start();
  flush.mockClear();
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
  expect(flush).toHaveBeenCalledTimes(1);
});

test("flushes when the app comes back to the front", () => {
  start();
  flush.mockClear();
  vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(flush).toHaveBeenCalledTimes(1);
});

test("while items wait it tries again after 15 s, 30 s, 60 s... up to 5 minutes", async () => {
  addToOutbox("u1", BODY);
  start();
  flush.mockClear();

  const gaps = [15, 30, 60, 120, 240, 300, 300].map((s) => s * 1000);
  for (const gap of gaps) {
    await after(gap - 1);
    expect(flush).toHaveBeenCalledTimes(0);
    await after(1);
    expect(flush).toHaveBeenCalledTimes(1);
    flush.mockClear();
  }
});

test("the network coming back starts the wait at 15 s again", async () => {
  addToOutbox("u1", BODY);
  start();
  await after(15_000);
  await after(30_000); // the next wait is now 60 s
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
  flush.mockClear();

  await after(15_000);
  expect(flush).toHaveBeenCalledTimes(1);
});

test("no timer when nothing waits", async () => {
  start();
  flush.mockClear();
  await after(10 * 60_000);
  expect(flush).not.toHaveBeenCalled();
});

test("does nothing without a signed-in user", async () => {
  clearUserId();
  addToOutbox("u1", BODY);
  start();
  act(() => {
    window.dispatchEvent(new Event("online"));
  });
  await after(10 * 60_000);
  expect(flush).not.toHaveBeenCalled();
});

const sent = (item: OutboxItem): SendResult => ({
  kind: "sent",
  request: { id: "r1", clientRequestId: item.clientRequestId } as HelpRequest,
});

function emitSent() {
  const item = addToOutbox("u1", BODY, new Date(2026, 11, 16, 9, 5));
  act(() => listeners.forEach((listener) => listener("u1", item, sent(item))));
}

test("a request sent from the outbox refreshes the account's requests and shows a toast", () => {
  window.history.pushState({}, "", "/requests");
  const { invalidate } = start();
  emitSent();
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["help-requests", "mine"] });
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["user", "me"] });
  expect(toast.success).toHaveBeenCalledWith("Đã gửi yêu cầu bấm lúc 09:05");
});

test("no toast on the send page, which shows the outcome itself", () => {
  window.history.pushState({}, "", "/requests/new");
  start();
  emitSent();
  expect(toast.success).not.toHaveBeenCalled();
});

function emit(result: (item: OutboxItem) => SendResult) {
  const item = addToOutbox("u1", BODY, new Date(2026, 11, 16, 9, 5));
  act(() => listeners.forEach((listener) => listener("u1", item, result(item))));
}

// A request the person believes is on its way must not vanish without a word.
test("refused for the open limit away from the send page: a toast that stays", () => {
  window.history.pushState({}, "", "/requests");
  const { invalidate } = start();
  emit(() => ({ kind: "limit", limit: 5 }));
  expect(toast.error).toHaveBeenCalledWith(
    "Yêu cầu bấm lúc 09:05 không gửi được: bạn đã có 5 yêu cầu đang mở.",
    expect.objectContaining({ duration: Infinity }),
  );
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["help-requests", "mine"] });
});

test("refused as invalid: back in the draft, with a way to fix it", () => {
  window.history.pushState({}, "", "/requests");
  start();
  emit(() => ({
    kind: "invalid",
    error: new ApiError({ status: 400, message: "bad" }),
    draft: true,
  }));
  expect(toast.error).toHaveBeenCalledWith(
    "Yêu cầu bấm lúc 09:05 không gửi được. Nội dung đã về bản nháp để bạn sửa rồi gửi lại.",
    expect.objectContaining({
      duration: Infinity,
      action: expect.objectContaining({ label: "Sửa" }),
    }),
  );
});

test("refused as invalid while another draft is kept: says it needs entering again", () => {
  window.history.pushState({}, "", "/requests");
  start();
  emit(() => ({
    kind: "invalid",
    error: new ApiError({ status: 400, message: "bad" }),
    draft: false,
  }));
  expect(toast.error).toHaveBeenCalledWith(
    expect.stringMatching(/^Yêu cầu bấm lúc 09:05 không gửi được và cần nhập lại.+Lý do: .+/),
    expect.objectContaining({ duration: Infinity, closeButton: true }),
  );
  expect(vi.mocked(toast.error).mock.calls[0]![1]).not.toHaveProperty("action");
});

test("refused because the account is blocked: says why", () => {
  window.history.pushState({}, "", "/");
  start();
  emit(() => ({ kind: "blocked", error: new ApiError({ status: 403, message: "blocked" }) }));
  expect(toast.error).toHaveBeenCalledWith(
    expect.stringMatching(/^Yêu cầu bấm lúc 09:05 không gửi được: .+/),
    expect.objectContaining({ duration: Infinity }),
  );
});

test("no refusal toast on the send page, which shows the outcome itself", () => {
  window.history.pushState({}, "", "/requests/new");
  start();
  emit(() => ({ kind: "limit", limit: 5 }));
  expect(toast.error).not.toHaveBeenCalled();
});
