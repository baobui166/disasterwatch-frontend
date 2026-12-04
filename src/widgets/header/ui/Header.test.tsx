import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { beforeAll, expect, test } from "vitest";
import { i18n } from "@/shared/i18n";
import { Header } from "./Header";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

const renderHeader = (floating?: boolean) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <Header floating={floating} />
      </MemoryRouter>
    </QueryClientProvider>,
  );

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
