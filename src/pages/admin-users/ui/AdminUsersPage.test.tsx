import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import type { AdminUser } from "@/entities/user";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { AdminUsersPage } from "./AdminUsersPage";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

const person = (over: Partial<AdminUser>): AdminUser => ({
  id: "u1",
  name: "Trần Quốc Việt",
  email: "viet.tq@example.com",
  phone: "0911204518",
  role: "citizen",
  isBanned: false,
  lastLoginAt: hoursAgo(1),
  createdAt: "2026-11-30T00:00:00Z",
  counts: { total: 7, open: 2, rejected: 5 },
  ...over,
});

const PEOPLE = [
  person({}),
  person({
    id: "u2",
    name: "Phạm Minh Đức",
    role: "admin",
    counts: { total: 0, open: 0, rejected: 0 },
  }),
  person({
    id: "u3",
    name: "Đỗ Văn Khánh",
    isBanned: true,
    lastLoginAt: null,
    counts: { total: 2, open: 0, rejected: 1 },
  }),
];

const renderAt = (path: string, total = PEOPLE.length) => {
  const get = vi
    .spyOn(api, "get")
    .mockImplementation(async (url: string, config?: { params?: object }) =>
      url === "/admin/users"
        ? {
            users: PEOPLE,
            total,
            page: (config?.params as { page: number }).page,
            accounts: { total: 1284, banned: 3 },
          }
        : {},
    );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "/admin/users", element: <AdminUsersPage /> }], {
    initialEntries: [path],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  const asked = () =>
    get.mock.calls.filter(([url]) => url === "/admin/users").map(([, config]) => config?.params);
  return { asked, user: userEvent.setup() };
};

test("lists users, the often refused one marked, with the right action each", async () => {
  renderAt("/admin/users");

  const viet = await screen.findByRole("row", { name: /Trần Quốc Việt/ });
  expect(within(viet).getByText("5 bị từ chối")).toHaveClass("text-destructive");
  expect(within(viet).getByText("2 đang mở")).toBeInTheDocument();
  expect(within(viet).getByRole("button", { name: "Khoá" })).toBeInTheDocument();
  const duc = screen.getByRole("row", { name: /Phạm Minh Đức/ });
  expect(within(duc).getByText("Admin")).toBeInTheDocument();
  expect(within(duc).queryByRole("button")).not.toBeInTheDocument();
  const khanh = screen.getByRole("row", { name: /Đỗ Văn Khánh/ });
  expect(within(khanh).getByText("Đã khoá")).toBeInTheDocument();
  expect(within(khanh).getByText("Chưa đăng nhập")).toBeInTheDocument();
  expect(within(khanh).getByRole("button", { name: "Mở khoá" })).toBeInTheDocument();
  expect(document.title).toBe("Người dùng · DisasterWatch");
});

test("the heading counts every account and the blocked ones; rows follow design A", async () => {
  renderAt("/admin/users");

  expect(await screen.findByText("1.284 tài khoản · 3 đã khoá")).toBeInTheDocument();
  const viet = await screen.findByRole("row", { name: /Trần Quốc Việt/ });
  expect(viet).toHaveClass("bg-warning");
  expect(within(viet).getByText(/\d\d:\d\d hôm nay/)).toBeInTheDocument();
  // Blocked already: the refusals stay red, the row is not marked.
  const khanh = screen.getByRole("row", { name: /Đỗ Văn Khánh/ });
  expect(within(khanh).getByText("1 bị từ chối")).not.toHaveClass("text-destructive");
  expect(khanh).not.toHaveClass("bg-warning");
  // Nothing sent yet.
  expect(
    within(screen.getByRole("row", { name: /Phạm Minh Đức/ })).getByText("Chưa gửi"),
  ).toBeInTheDocument();
  // The phone's card: the counts and the last sign-in on one line.
  expect(screen.getByText(/^7 yêu cầu · 5 bị từ chối · \d\d:\d\d hôm nay$/)).toBeInTheDocument();
});

test("blocking from a row opens the dialog for that person", async () => {
  const { user } = renderAt("/admin/users");

  await user.click(
    within(await screen.findByRole("row", { name: /Trần Quốc Việt/ })).getByRole("button", {
      name: "Khoá",
    }),
  );

  expect(
    await screen.findByRole("dialog", { name: "Khoá tài khoản Trần Quốc Việt?" }),
  ).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Từ chối luôn 2 yêu cầu/ })).toBeChecked();
});

test("searching waits for the typing to stop, then asks the server", async () => {
  const { asked, user } = renderAt("/admin/users");
  await screen.findByRole("row", { name: /Trần Quốc Việt/ });

  await user.type(screen.getByRole("searchbox", { name: /Tìm/ }), "binh");

  await waitFor(() => expect(asked()).toContainEqual({ q: "binh", page: 1 }));
  expect(asked().filter((params) => params && "q" in params)).toEqual([{ q: "binh", page: 1 }]);
});

test("the blocked filter and the pages ask the server", async () => {
  const { asked, user } = renderAt("/admin/users", 120);
  await screen.findByRole("row", { name: /Trần Quốc Việt/ });

  expect(screen.getByText("Trang 1/3")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Trang trước" })).toBeDisabled();
  await user.click(screen.getByRole("button", { name: "Trang sau" }));
  await waitFor(() => expect(asked()).toContainEqual({ page: 2 }));

  await user.click(screen.getByRole("radio", { name: "Đã khoá" }));
  await waitFor(() => expect(asked()).toContainEqual({ banned: true, page: 1 }));
});

test("a page left empty (its last person unblocked under the filter) goes back to the last page", async () => {
  let total = 120;
  vi.spyOn(api, "get").mockImplementation(async (url: string, config?: { params?: object }) => {
    const { page } = config?.params as { page: number };
    if (url !== "/admin/users") return {};
    const accounts = { total, banned: 1 };
    return page === 1
      ? { users: PEOPLE, total, page, accounts }
      : { users: [], total, page, accounts };
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ path: "/admin/users", element: <AdminUsersPage /> }], {
    initialEntries: ["/admin/users"],
  });
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  await screen.findByRole("row", { name: /Trần Quốc Việt/ });

  total = 50; // the rest went while the admin paged on
  await user.click(screen.getByRole("button", { name: "Trang sau" }));

  expect(await screen.findByRole("row", { name: /Trần Quốc Việt/ })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText(/Trang 2/)).not.toBeInTheDocument());
  expect(screen.queryByText("Không có người dùng nào khớp")).not.toBeInTheDocument();
});
