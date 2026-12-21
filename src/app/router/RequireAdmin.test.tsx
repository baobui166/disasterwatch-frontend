import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, setUserId } from "@/shared/session";
import { RequireAdmin } from "./RequireAdmin";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
  clearUserId();
});

const renderAs = (role: "user" | "admin") => {
  setUserId("u1");
  vi.spyOn(api, "get").mockResolvedValue({
    user: { id: "u1", name: "Trang", email: "t@example.com", phone: "", role },
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={["/admin"]}>
        <Routes>
          <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<p>bảng điều phối</p>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

test("an admin sees the admin pages", async () => {
  renderAs("admin");
  expect(await screen.findByText("bảng điều phối")).toBeInTheDocument();
});

test("anyone else is told the page is not there", async () => {
  renderAs("user");
  expect(await screen.findByRole("heading", { name: "Không tìm thấy trang" })).toBeInTheDocument();
  expect(screen.queryByText("bảng điều phối")).not.toBeInTheDocument();
});
