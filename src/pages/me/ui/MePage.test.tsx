import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { HelpRequest } from "@/entities/help-request";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { setUserId } from "@/shared/session";
import { MePage } from "./MePage";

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

const USER = {
  _id: "u1",
  name: "Trần Thị Mai",
  email: "mai@example.com",
  phone: "0912345678",
  role: "citizen",
};

const request = (over: Partial<HelpRequest>): HelpRequest => ({
  id: "r1",
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Trần Thị Mai",
  contactPhone: "0912345678",
  location: { lat: 16.0544, lng: 108.2022 },
  status: "completed",
  rejectReason: null,
  clientRequestId: null,
  team: null,
  statusHistory: [],
  createdAt: "2026-12-02T09:30:00Z",
  updatedAt: "2026-12-02T09:30:00Z",
  ...over,
});

const renderPage = (requests: HelpRequest[]) => {
  vi.spyOn(api, "get").mockImplementation(async (url: string) =>
    url === "/auth/me" ? { user: USER } : { requests, openLimit: 5 },
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "/me", element: <MePage /> }], {
    initialEntries: ["/me"],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

test("the profile, the password, the dispatcher's card and the latest requests", async () => {
  renderPage([
    request({ id: "old" }),
    request({
      id: "new",
      category: "evacuation",
      urgency: "high",
      status: "verified",
      team: { name: "Đội Cứu hộ Hòa Vang", leaderPhone: "0905112233" },
      createdAt: "2026-12-14T06:05:00Z",
    }),
  ]);

  expect(await screen.findByRole("heading", { level: 1, name: "Hồ sơ" })).toBeInTheDocument();
  expect(await screen.findByLabelText("Họ tên")).toHaveValue("Trần Thị Mai");
  expect(screen.getByRole("region", { name: "Mật khẩu" })).toBeInTheDocument();

  // The card shows the newest request with the account's name and number.
  const preview = screen.getByRole("region", { name: "Đội cứu hộ thấy bạn thế này" });
  expect(within(preview).getByText("Sơ tán · Khẩn cấp cao")).toBeInTheDocument();
  expect(within(preview).getByText("0912 345 678")).toBeInTheDocument();
  expect(within(preview).getByRole("img", { name: /16\.0544, 108\.2022/ })).toBeInTheDocument();

  // Newest first; each opens the request in "My requests".
  const table = within(screen.getByRole("region", { name: "Yêu cầu gần đây" })).getByRole("table");
  const rows = within(table).getAllByRole("row").slice(1);
  expect(within(rows[0]).getByRole("link", { name: "Sơ tán" })).toHaveAttribute(
    "href",
    "/requests/new",
  );
  expect(rows[0]).toHaveTextContent("0905 112 233");
  expect(rows[1]).toHaveTextContent("Chưa có đội");

  // One request is still open: its count is in both menus.
  const navs = screen.getAllByRole("navigation", { name: "Tài khoản" });
  expect(navs).toHaveLength(2);
  for (const nav of navs)
    expect(within(nav).getByRole("link", { name: /Yêu cầu/ })).toHaveTextContent("1");
});

test("without a request yet, the card says what will go there and the list offers to send one", async () => {
  renderPage([]);
  const preview = await screen.findByRole("region", { name: "Đội cứu hộ thấy bạn thế này" });
  expect(within(preview).getByText("Nhu cầu · Mức khẩn cấp")).toBeInTheDocument();
  expect(within(preview).getByText("Vị trí bạn chọn khi gửi")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Gửi yêu cầu hỗ trợ" })).toHaveAttribute(
    "href",
    "/requests/new",
  );
});

test("offline, the page says so under its bar", async () => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  renderPage([]);
  expect(await screen.findByText(/^Đang mất mạng ·/)).toBeInTheDocument();
});
