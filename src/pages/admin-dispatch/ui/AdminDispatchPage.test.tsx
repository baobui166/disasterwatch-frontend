import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { AdminHelpRequest, AdminRequestDetail } from "@/entities/help-request";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { setUserId } from "@/shared/session";
import { AdminDispatchPage } from "./AdminDispatchPage";

// Leaflet needs a real browser.
vi.mock("./DispatchMap", () => ({ DispatchMap: () => <div /> }));

beforeAll(async () => {
  await i18n.changeLanguage("vi");
  setUserId("a1");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

const request = (over: Partial<AdminHelpRequest>): AdminHelpRequest => ({
  id: "r1",
  category: "food",
  urgency: "medium",
  description: "Hết gạo",
  contactName: "Nguyễn Văn Bình",
  contactPhone: "0912345678",
  location: { lat: 16.46, lng: 107.59 },
  status: "pending",
  rejectReason: null,
  senderId: "u1",
  teamId: null,
  assignedAt: null,
  duplicateOf: null,
  queuedAt: null,
  statusHistory: [{ status: "pending", reason: null, note: null, by: "u1", at: minutesAgo(5) }],
  createdAt: minutesAgo(5),
  updatedAt: minutesAgo(5),
  ...over,
});

const OPEN = [
  request({
    id: "flood",
    category: "evacuation",
    urgency: "high",
    contactName: "Lê Thị Hoa",
    createdAt: minutesAgo(40),
    // Send was pressed with no network; the request arrived later.
    queuedAt: minutesAgo(70),
  }),
  request({ id: "rice" }),
  request({ id: "checked", status: "verified", category: "medical" }),
];

const detailOf = (
  req: AdminHelpRequest,
  role: "citizen" | "admin" = "citizen",
): AdminRequestDetail => ({
  request: req,
  sender: {
    id: "u1",
    name: req.contactName,
    email: "b@example.com",
    phone: "",
    role,
    isBanned: false,
    counts: { total: 3, open: 1, rejected: 1 },
  },
  actors: { u1: req.contactName },
  nearby: [],
  teams: { suggestedId: null, options: [], none: "none_in_range" },
});

const renderAt = (path: string, senderRole: "citizen" | "admin" = "citizen") => {
  vi.spyOn(api, "get").mockImplementation(async (url: string) => {
    if (url === "/admin/help-requests") return { requests: OPEN, truncated: false };
    if (url === "/admin/teams") return { teams: [] };
    const id = url.split("/").at(-1);
    return detailOf(
      OPEN.find((r) => r.id === id)!,
      senderRole,
    );
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [{ path: "/admin/requests/:requestId?", element: <AdminDispatchPage /> }],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
};

test("the queue shows what waits, most urgent first, late waits in red", async () => {
  renderAt("/admin/requests");

  const queue = await screen.findByRole("region", { name: "Hàng chờ" });
  const high = await within(queue).findByRole("region", { name: "Khẩn cấp cao" });
  expect(within(high).getByText("Sơ tán")).toBeInTheDocument();
  expect(within(high).getByText("chờ 40 phút").parentElement).toHaveClass("text-destructive");
  expect(within(queue).getByRole("region", { name: "Trung bình" })).toBeInTheDocument();
  // The verified one waits in its own tab.
  expect(within(queue).queryByRole("button", { name: /Y tế/ })).not.toBeInTheDocument();
  expect(within(queue).getByRole("tab", { name: /Đã xác minh 1/ })).toBeInTheDocument();
  expect(document.title).toBe("(2) Yêu cầu · DisasterWatch");
});

test("opening a request shows its facts, sender and the decision", async () => {
  renderAt("/admin/requests");
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: /Sơ tán/ }));

  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });
  expect(await within(panel).findByText("Khẩn cấp cao")).toBeInTheDocument();
  expect(within(panel).getByRole("link", { name: /0912 345 678/ })).toHaveAttribute(
    "href",
    "tel:0912345678",
  );
  expect(within(panel).getByText("3 yêu cầu · 1 bị từ chối")).toBeInTheDocument();
  expect(within(panel).getByText("Chưa có đội phù hợp")).toBeInTheDocument();
  expect(
    within(panel).getByRole("button", { name: /Xác minh, chưa giao đội/ }),
  ).toBeInTheDocument();
});

test("the sender can be blocked from the request", async () => {
  renderAt("/admin/requests/flood");
  const user = userEvent.setup();
  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });

  await user.click(await within(panel).findByRole("button", { name: "Khoá" }));

  expect(
    await screen.findByRole("dialog", { name: "Khoá tài khoản Lê Thị Hoa?" }),
  ).toBeInTheDocument();
});

test("an admin who sent a request cannot be blocked from it", async () => {
  renderAt("/admin/requests/flood", "admin");
  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });

  expect(await within(panel).findByText("3 yêu cầu · 1 bị từ chối")).toBeInTheDocument();
  expect(within(panel).queryByRole("button", { name: "Khoá" })).not.toBeInTheDocument();
});

test("filters the queue by need", async () => {
  renderAt("/admin/requests");
  const user = userEvent.setup();
  const queue = await screen.findByRole("region", { name: "Hàng chờ" });
  await within(queue).findByRole("button", { name: /Lương thực/ });

  await user.click(within(queue).getByRole("combobox", { name: "Loại" }));
  await user.click(await screen.findByRole("option", { name: "Sơ tán" }));

  expect(within(queue).queryByRole("button", { name: /Lương thực/ })).not.toBeInTheDocument();
  expect(within(queue).getByRole("button", { name: /Sơ tán/ })).toBeInTheDocument();
});

test("Esc in the refusal leaves the refusal only, after a reason was picked", async () => {
  renderAt("/admin/requests/flood");
  const user = userEvent.setup();
  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });
  await within(panel).findByText("Khẩn cấp cao");

  await user.click(within(panel).getByRole("button", { name: "Từ chối" }));
  // Picking a reason re-renders the decision, not the page.
  await user.click(within(panel).getByRole("radio", { name: "Trùng yêu cầu khác" }));
  await user.keyboard("{Escape}");

  expect(within(panel).queryByRole("button", { name: "Từ chối yêu cầu" })).not.toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Yêu cầu đang xử lý" })).toBeInTheDocument();
  expect(within(panel).getByText("Khẩn cấp cao")).toBeInTheDocument();
});

test("a request sent while offline is marked in the queue and says when Send was pressed", async () => {
  renderAt("/admin/requests");
  const user = userEvent.setup();
  const queue = await screen.findByRole("region", { name: "Hàng chờ" });
  const high = await within(queue).findByRole("region", { name: "Khẩn cấp cao" });
  expect(within(high).getByRole("img", { name: "Gửi lúc mất mạng" })).toBeInTheDocument();

  await user.click(within(high).getByRole("button", { name: /Sơ tán/ }));
  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });
  expect(await within(panel).findByText(/^Bấm gửi lúc .+, khi đang mất mạng$/)).toBeInTheDocument();
});

test("a request sent online has no offline mark", async () => {
  renderAt("/admin/requests");
  const user = userEvent.setup();
  const queue = await screen.findByRole("region", { name: "Hàng chờ" });
  const medium = await within(queue).findByRole("region", { name: "Trung bình" });
  expect(within(medium).queryByRole("img", { name: "Gửi lúc mất mạng" })).not.toBeInTheDocument();

  await user.click(within(medium).getByRole("button", { name: /Lương thực/ }));
  const panel = await screen.findByRole("region", { name: "Yêu cầu đang xử lý" });
  await within(panel).findByText("3 yêu cầu · 1 bị từ chối");
  expect(within(panel).queryByText(/khi đang mất mạng/)).not.toBeInTheDocument();
});
