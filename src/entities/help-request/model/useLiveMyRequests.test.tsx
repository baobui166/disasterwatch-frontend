import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { helpRequestKeys } from "./queries";
import type { HelpRequest } from "./types";
import { useLiveMyRequests } from "./useLiveMyRequests";

// A stand-in socket: lets the test fire the server's messages.
const handlers = new Map<string, (request: HelpRequest) => void>();
vi.mock("@/shared/api", () => ({
  getSocket: () => ({
    on: (name: string, fn: (request: HelpRequest) => void) => handlers.set(name, fn),
    off: (name: string) => handlers.delete(name),
  }),
}));

const request = (over: Partial<HelpRequest>): HelpRequest => ({
  id: "r1",
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Bình",
  contactPhone: "0912345678",
  location: { lat: 16, lng: 108 },
  status: "pending",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [],
  createdAt: "2026-12-08T00:00:00Z",
  updatedAt: "2026-12-08T00:00:00Z",
  ...over,
});

let client: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

beforeEach(() => {
  client = new QueryClient();
  client.setQueryData(helpRequestKeys.mine, {
    requests: [request({}), request({ id: "r2" })],
    openLimit: 5,
  });
});

const list = () => client.getQueryData<{ requests: HelpRequest[] }>(helpRequestKeys.mine)?.requests;

test("a changed request replaces its old self in the list and is reported", () => {
  const onChange = vi.fn();
  renderHook(() => useLiveMyRequests(onChange), { wrapper });

  const checked = request({ status: "verified" });
  act(() => handlers.get("request:updated")?.(checked));

  expect(list()?.map((r) => r.status)).toEqual(["verified", "pending"]);
  expect(onChange).toHaveBeenCalledWith(checked);
});

test("the same status again is taken in without a second report", () => {
  const onChange = vi.fn();
  renderHook(() => useLiveMyRequests(onChange), { wrapper });

  act(() => handlers.get("request:updated")?.(request({ description: "Hết gạo và nước" })));

  expect(list()?.[0].description).toBe("Hết gạo và nước");
  expect(onChange).not.toHaveBeenCalled();
});

test("stops listening when the page goes", () => {
  const { unmount } = renderHook(() => useLiveMyRequests(), { wrapper });
  unmount();
  expect(handlers.has("request:updated")).toBe(false);
});
