import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, setUserId } from "@/shared/session";
import { Header } from "./Header";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
  clearUserId("sign-out");
});

const renderHeader = (floating?: boolean) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Header floating={floating} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

const signedInAs = (name: string) => {
  vi.spyOn(api, "get").mockResolvedValue({
    user: { _id: "u1", name, email: "mai@example.com", phone: "0987654321", role: "citizen" },
  });
  setUserId("u1");
};

test("floating over the map: a clear glass bar on a phone, with sign-in and language", () => {
  renderHeader(true);
  expect(screen.getByRole("banner")).toHaveClass("max-md:glass-clear");
  expect(screen.getByRole("link", { name: "Đăng nhập" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Ngôn ngữ: VI" })).toBeInTheDocument();
});

test("on other pages: the usual sticky bar", () => {
  renderHeader();
  expect(screen.getByRole("banner")).not.toHaveClass("max-md:glass-clear");
  expect(screen.getByRole("link", { name: "Đăng nhập" })).toBeInTheDocument();
});

test.each([true, false])(
  "signed in (floating: %s): one round picture with the initial, no name and no sign-out button in the bar",
  async (floating) => {
    signedInAs("Trần Thị Mai");
    renderHeader(floating);

    const account = await screen.findByRole("button", { name: "Tài khoản: Trần Thị Mai" });
    // The given name's initial: Vietnamese names put it last.
    expect(account).toHaveTextContent(/^M$/);
    expect(screen.getByRole("banner")).not.toHaveTextContent("Trần Thị Mai");
    expect(screen.queryByRole("button", { name: "Đăng xuất" })).not.toBeInTheDocument();
  },
);

test("the picture opens a menu with the profile and sign-out", async () => {
  signedInAs("Trần Thị Mai");
  renderHeader(true);
  const user = userEvent.setup();

  await user.click(await screen.findByRole("button", { name: "Tài khoản: Trần Thị Mai" }));

  const menu = await screen.findByRole("menu");
  expect(menu).toHaveTextContent("Trần Thị Mai");
  expect(menu).toHaveTextContent("mai@example.com");
  expect(within(menu).getByRole("menuitem", { name: "Hồ sơ" })).toHaveAttribute("href", "/me");
  expect(within(menu).getByRole("menuitem", { name: "Đăng xuất" })).toBeInTheDocument();
});

test("before the account has loaded, the picture still has a name", () => {
  vi.spyOn(api, "get").mockReturnValue(new Promise(() => {}));
  setUserId("u1");
  renderHeader(true);
  expect(screen.getByRole("button", { name: "Tài khoản" })).toBeInTheDocument();
});
