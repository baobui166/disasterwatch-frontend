import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { AdminStats } from "@/entities/help-request";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { AdminStatsPage } from "./AdminStatsPage";

// Recharts measures the page to draw, and jsdom has no layout: the two charts
// are stood in for, and the browser check covers them.
vi.mock("./StatusColumns", () => ({ StatusColumns: () => <div data-testid="status-columns" /> }));
vi.mock("./MedianLine", () => ({ MedianLine: () => <div data-testid="median-line" /> }));

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// A computer's screen (design C) or a phone's (design A).
const screenIsWide = (wide: boolean) =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: wide,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

const day = (start: string, completed: number, open: number, closedOther: number) => ({
  start,
  completed,
  open,
  closedOther,
  medianToVerifiedMs: null,
});

const STATS: AdminStats = {
  range: "7d",
  bucket: "day",
  from: "2026-12-02T17:00:00.000Z",
  to: "2026-12-09T03:17:00.000Z",
  total: 113,
  previousTotal: 12,
  byStatus: { pending: 20, verified: 13, completed: 65, rejected: 10, cancelled: 5 },
  byCategory: { food: 40, evacuation: 61, medical: 12 },
  rejectedByReason: {
    duplicate: 5,
    unreachable: 0,
    incorrect: 3,
    out_of_area: 1,
    helped_elsewhere: 1,
  },
  medians: { toVerifiedMs: 12 * 60_000, toCompletedMs: (3 * 60 + 40) * 60_000 },
  series: [day("2026-12-02T17:00:00.000Z", 30, 0, 9), day("2026-12-03T17:00:00.000Z", 35, 33, 6)],
};

const renderWith = (stats: AdminStats, wide = true) => {
  screenIsWide(wide);
  const get = vi
    .spyOn(api, "get")
    .mockImplementation(async (url: string) => (url === "/admin/stats" ? stats : {}));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "/admin/stats", element: <AdminStatsPage /> }], {
    initialEntries: ["/admin/stats"],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  const asked = () =>
    get.mock.calls.filter(([url]) => url === "/admin/stats").map(([, config]) => config?.params);
  return { asked };
};

test("asks for 7 days first, and again when the range changes", async () => {
  const { asked } = renderWith(STATS);
  await screen.findByRole("list", { name: "Số liệu chính" });
  expect(asked()).toEqual([{ range: "7d" }]);
  expect(screen.getByRole("radio", { name: "7 ngày" })).toBeChecked();

  await userEvent.click(screen.getByRole("radio", { name: "30 ngày" }));

  await waitFor(() => expect(asked()).toContainEqual({ range: "30d" }));
  expect(document.title).toBe("Thống kê · DisasterWatch");
});

test("the tiles follow design C: order, numbers with their units, notes", async () => {
  renderWith(STATS);
  const tiles = await screen.findByRole("list", { name: "Số liệu chính" });
  const items = within(tiles).getAllByRole("listitem");
  expect(items.map((item) => item.firstChild?.textContent)).toEqual([
    "Yêu cầu đã gửi",
    "Gửi → xác minh",
    "Xác minh → xong",
    "Bị từ chối",
  ]);
  const [sent, toVerified, toCompleted, rejected] = items;
  expect(sent).toHaveTextContent("113");
  expect(sent).toHaveTextContent("7 ngày trước đó: 12");
  expect(toVerified).toHaveTextContent("12 phút");
  expect(toVerified).toHaveTextContent("Trung vị: một nửa số yêu cầu nhanh hơn");
  expect(toCompleted).toHaveTextContent("3 giờ 40 phút");
  expect(rejected).toHaveTextContent("10 9%");
  expect(rejected).toHaveTextContent("Trùng 5 · sai thông tin 3 · khác 2");
});

test("a median with nothing to go on shows a dash", async () => {
  renderWith({ ...STATS, medians: { toVerifiedMs: 12 * 60_000, toCompletedMs: null } });
  expect(await screen.findByText("—")).toBeInTheDocument();
});

test("needs are ranked, most first, beside the ring", async () => {
  renderWith(STATS);
  const needs = await screen.findByRole("region", { name: "Theo loại nhu cầu" });
  const rows = within(needs).getAllByRole("listitem");
  expect(rows.map((row) => row.textContent)).toEqual(["Sơ tán61", "Lương thực40", "Y tế12"]);
  expect(within(needs).getByText("113")).toBeInTheDocument();
});

test("on a phone: short tiles, sent and refused first, then bars by status and need", async () => {
  renderWith(STATS, false);
  const tiles = await screen.findByRole("list", { name: "Số liệu chính" });
  const items = within(tiles).getAllByRole("listitem");
  expect(items.map((item) => item.textContent)).toEqual([
    "Đã gửi113",
    "Bị từ chối10 9%",
    "Gửi → xác minh12 ph",
    "Xác minh → xong3 g 40 ph",
  ]);
  const statuses = screen.getByRole("region", { name: "Theo trạng thái" });
  expect(
    within(statuses)
      .getAllByRole("listitem")
      .map((row) => row.textContent),
  ).toEqual(["Chờ xác minh20", "Đã xác minh13", "Hoàn thành65", "Bị từ chối10", "Đã huỷ5"]);
  const needs = screen.getByRole("region", { name: "Theo loại nhu cầu" });
  expect(
    within(needs)
      .getAllByRole("listitem")
      .map((row) => row.textContent),
  ).toEqual(["Sơ tán61", "Lương thực40", "Y tế12"]);
  expect(screen.queryByTestId("status-columns")).not.toBeInTheDocument();
});

test("the counts over time can be read as a table", async () => {
  renderWith(STATS);
  const overTime = await screen.findByRole("region", { name: "Yêu cầu mỗi ngày" });
  const table = within(overTime).getByRole("table");
  const cells = within(table)
    .getAllByRole("row")
    .map((row) =>
      within(row)
        .queryAllByRole("cell")
        .map((cell) => cell.textContent),
    );
  expect(cells.filter((row) => row.length > 0)).toEqual([
    ["30", "9", "0"],
    ["35", "6", "33"],
  ]);
  expect(
    within(table)
      .getAllByRole("rowheader")
      .map((th) => th.textContent),
  ).toEqual(["T5 3/12", "T6 4/12"]);
});

test("an empty range says so instead of drawing", async () => {
  renderWith({
    ...STATS,
    total: 0,
    previousTotal: 0,
    byStatus: { pending: 0, verified: 0, completed: 0, rejected: 0, cancelled: 0 },
    byCategory: { food: 0, evacuation: 0, medical: 0 },
    rejectedByReason: {
      duplicate: 0,
      unreachable: 0,
      incorrect: 0,
      out_of_area: 0,
      helped_elsewhere: 0,
    },
    medians: { toVerifiedMs: null, toCompletedMs: null },
    series: [day("2026-12-02T17:00:00.000Z", 0, 0, 0)],
  });
  expect(await screen.findByText("Chưa có yêu cầu nào trong khoảng này")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Yêu cầu mỗi ngày" })).not.toBeInTheDocument();
  expect(screen.queryByTestId("status-columns")).not.toBeInTheDocument();
});

test("a failed load can be tried again", async () => {
  screenIsWide(true);
  vi.spyOn(api, "get").mockRejectedValue(new Error("down"));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "/admin/stats", element: <AdminStatsPage /> }], {
    initialEntries: ["/admin/stats"],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("Không tải được số liệu thống kê.");
  expect(within(alert).getByRole("button", { name: "Thử lại" })).toBeInTheDocument();
});
