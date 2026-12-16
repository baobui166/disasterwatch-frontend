import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { eventKeys } from "@/entities/event";
import {
  addToOutbox,
  type NewHelpRequest,
  readOutbox,
  removeFromOutbox,
} from "@/entities/help-request";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, setUserId } from "@/shared/session";
import { OfflineBanner } from "./OfflineBanner";

const BODY: NewHelpRequest = {
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Mai",
  contactPhone: "0912345678",
  location: { lat: 16.05, lng: 108.2 },
};

let onLine = false;

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

beforeEach(() => {
  onLine = false;
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => onLine);
  vi.spyOn(api, "get").mockRejectedValue(new Error("offline"));
  setUserId("u1");
});

afterEach(() => {
  for (const item of readOutbox("u1")) removeFromOutbox("u1", item.clientRequestId);
  clearUserId();
  vi.restoreAllMocks();
});

const at1405 = () => {
  const d = new Date();
  d.setHours(14, 5, 0, 0);
  return d;
};

function show(seed: (client: QueryClient) => void = () => {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  seed(client);
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <OfflineBanner />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

test("hidden while online, shown with the data's time once offline", () => {
  onLine = true;
  show((client) =>
    client.setQueryData(eventKeys.lastSync, {
      sources: [
        { source: "usgs", lastSuccessAt: at1405().toISOString(), lastAttemptAt: null, ok: true },
      ],
    }),
  );
  expect(screen.queryByRole("status")).toBeNull();

  act(() => {
    onLine = false;
    window.dispatchEvent(new Event("offline"));
  });
  expect(screen.getByRole("status")).toHaveTextContent("Đang mất mạng · dữ liệu lúc 14:05");
});

test("without a sync status, the time the events on screen were fetched", () => {
  show((client) =>
    client.setQueryData(eventKeys.list("7d"), [], { updatedAt: at1405().getTime() }),
  );
  expect(screen.getByRole("status")).toHaveTextContent("dữ liệu lúc 14:05");
});

test("no data on the device at all", () => {
  show();
  expect(screen.getByRole("status")).toHaveTextContent("Đang mất mạng · chưa có dữ liệu trên máy");
});

test("requests waiting to be sent are counted, linking to My requests", () => {
  addToOutbox("u1", BODY);
  addToOutbox("u1", BODY);
  show();
  const link = screen.getByRole("link", { name: "2 yêu cầu đang chờ gửi" });
  expect(link).toHaveAttribute("href", "/requests");
});
