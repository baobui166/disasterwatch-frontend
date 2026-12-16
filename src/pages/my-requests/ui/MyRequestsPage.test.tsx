import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { HelpRequest } from "@/entities/help-request";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { setUserId } from "@/shared/session";
import { MyRequestsPage } from "./MyRequestsPage";

// Leaflet needs a real browser; the page test only needs to know it is there.
vi.mock("@/widgets/disaster-map", () => ({
  StaticMap: ({ label }: { label: string }) => <div role="img" aria-label={label} />,
}));

beforeAll(async () => {
  await i18n.changeLanguage("vi");
  setUserId("u1");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const request = (over: Partial<HelpRequest>): HelpRequest => ({
  id: "r1",
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Nguyễn Văn Bình",
  contactPhone: "0912345678",
  location: { lat: 16.4637, lng: 107.5909 },
  status: "pending",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [{ status: "pending", reason: null, at: "2026-12-08T00:12:00Z" }],
  createdAt: "2026-12-08T00:12:00Z",
  updatedAt: "2026-12-08T00:12:00Z",
  ...over,
});

const REQUESTS = [
  request({
    id: "checked",
    category: "medical",
    urgency: "high",
    description: "Bà ngoại bị ngã",
    status: "verified",
    team: { name: "Đội y tế Phú Xuân", leaderPhone: "0905214377" },
    statusHistory: [
      { status: "pending", reason: null, at: "2026-12-08T00:12:00Z" },
      { status: "verified", reason: null, at: "2026-12-08T00:30:00Z" },
    ],
  }),
  request({ id: "done", category: "food", status: "completed" }),
  request({
    id: "refused",
    category: "evacuation",
    status: "rejected",
    rejectReason: "duplicate",
    statusHistory: [
      { status: "pending", reason: null, at: "2026-12-07T00:12:00Z" },
      { status: "rejected", reason: "duplicate", at: "2026-12-07T01:00:00Z" },
    ],
  }),
];

// `before`: pages opened earlier in the app, in order.
const renderAt = (path: string, requests = REQUESTS, before: string[] = []) => {
  vi.spyOn(api, "get").mockResolvedValue({ requests, openLimit: 5 });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path: "/requests/:requestId?", element: <MyRequestsPage /> },
      { path: "/requests/new", element: <p>trang gửi</p> },
      { path: "/", element: <p>bản đồ</p> },
      { path: "/me", element: <p>trang tài khoản</p> },
    ],
    { initialEntries: [...before, path], initialIndex: before.length },
  );
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

test("lists open requests first with their stage bar, then the closed ones", async () => {
  renderAt("/requests");

  const open = await screen.findByRole("region", { name: "Đang mở" });
  const closed = screen.getByRole("region", { name: "Đã đóng" });
  expect(within(open).getByRole("link", { name: /Y tế/ })).toHaveTextContent("Đã xác minh");
  expect(within(open).getByRole("list", { name: "Đã qua 2 trên 3 chặng" })).toBeInTheDocument();
  expect(within(closed).getAllByRole("link")).toHaveLength(2);
  // A refused request says why, in place of whom it was for.
  expect(within(closed).getByRole("link", { name: /Sơ tán/ })).toHaveTextContent(
    "Trùng với một yêu cầu khác đang được xử lý",
  );
});

test("a card opens the request in full, with the team that will call and the timeline", async () => {
  renderAt("/requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("link", { name: /Y tế/ }));

  const detail = await screen.findByRole("article", { name: "Y tế" });
  expect(within(detail).getByText("0912 345 678")).toHaveAttribute("href", "tel:0912345678");
  expect(within(detail).getByText("Cao")).toBeInTheDocument();
  expect(within(detail).getByText("Đội y tế Phú Xuân sẽ liên hệ")).toBeInTheDocument();
  expect(within(detail).getByRole("link", { name: "Gọi Đội y tế Phú Xuân" })).toHaveAttribute(
    "href",
    "tel:0905214377",
  );
  expect(within(detail).getByText("Hoàn thành")).toBeInTheDocument();
  expect(within(detail).getByRole("button", { name: "Huỷ yêu cầu" })).toBeInTheDocument();
  // On a phone the list makes way for the request.
  expect(screen.queryByRole("region", { name: "Đang mở" })).not.toBeInTheDocument();
});

test("a finished request cannot be cancelled", async () => {
  renderAt("/requests/done");
  const detail = await screen.findByRole("article", { name: "Lương thực" });
  expect(within(detail).queryByRole("button", { name: "Huỷ yêu cầu" })).not.toBeInTheDocument();
});

test("an id that is not among the account's requests says so", async () => {
  renderAt("/requests/someone-else");
  expect(await screen.findByRole("alert")).toHaveTextContent("Không tìm thấy yêu cầu này");
});

test("with no request yet, the page offers the first one", async () => {
  renderAt("/requests", []);
  expect(await screen.findByText("Bạn chưa gửi yêu cầu nào")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Gửi yêu cầu hỗ trợ" })).toHaveAttribute(
    "href",
    "/requests/new",
  );
});

test("back returns to the page before, such as the account page", async () => {
  renderAt("/requests", REQUESTS, ["/me"]);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("link", { name: "Quay lại" }));
  expect(await screen.findByText("trang tài khoản")).toBeInTheDocument();
});

test("opened straight from a link, back goes to the map", async () => {
  renderAt("/requests");
  expect(await screen.findByRole("link", { name: "Về bản đồ" })).toHaveAttribute("href", "/");
});
