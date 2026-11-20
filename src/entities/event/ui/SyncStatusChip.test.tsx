import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { SyncStatusChip } from "./SyncStatusChip";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});
afterEach(() => {
  vi.restoreAllMocks();
});

const renderChip = () =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <SyncStatusChip />
    </QueryClientProvider>,
  );

test("shows the last update and which source is down", async () => {
  vi.spyOn(api, "get").mockResolvedValue({
    sources: [
      {
        source: "usgs",
        ok: true,
        lastSuccessAt: "2026-11-20T03:05:00Z",
        lastAttemptAt: "2026-11-20T03:05:00Z",
      },
      {
        source: "gdacs",
        ok: false,
        lastSuccessAt: "2026-11-20T02:00:00Z",
        lastAttemptAt: "2026-11-20T03:00:00Z",
      },
    ],
  });
  renderChip();
  expect(await screen.findByText(/Cập nhật lúc/)).toBeInTheDocument();
  expect(screen.getByText("GDACS tạm lỗi")).toBeInTheDocument();
});

test("before any sync: says there is no data yet", async () => {
  vi.spyOn(api, "get").mockResolvedValue({
    sources: [
      { source: "usgs", ok: false, lastSuccessAt: null, lastAttemptAt: null },
      { source: "gdacs", ok: false, lastSuccessAt: null, lastAttemptAt: null },
    ],
  });
  renderChip();
  expect(await screen.findByText("Chưa có dữ liệu")).toBeInTheDocument();
});

test("data last updated long ago is flagged as possibly out of date, with its date", async () => {
  vi.spyOn(api, "get").mockResolvedValue({
    sources: [
      {
        source: "usgs",
        ok: true,
        lastSuccessAt: "2026-01-02T03:05:00Z",
        lastAttemptAt: "2026-01-02T03:05:00Z",
      },
    ],
  });
  renderChip();
  expect(await screen.findByText(/Dữ liệu có thể đã cũ/)).toBeInTheDocument();
  expect(screen.getByText(/2026/)).toBeInTheDocument();
});

test("when the status itself cannot be loaded, says so", async () => {
  vi.spyOn(api, "get").mockRejectedValue(new Error("offline"));
  renderChip();
  expect(await screen.findByText("Không kiểm tra được dữ liệu")).toBeInTheDocument();
});
