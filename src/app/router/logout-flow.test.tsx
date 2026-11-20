import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { LogoutButton } from "@/features/logout";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, getUserId, setUserId, useUserId } from "@/shared/session";
import { RequireAuth } from "./RequireAuth";

beforeAll(async () => {
  await i18n.changeLanguage("vi");
});

afterEach(() => {
  vi.restoreAllMocks();
  clearUserId();
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

// Like the app: a layout whose header shows the sign-out button only while
// signed in, and pages that load lazily.
function Layout() {
  return (
    <>
      {useUserId() && <LogoutButton />}
      <Outlet />
    </>
  );
}

const slowly = <T,>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), 30));

const start = (path: string) => {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { index: true, lazy: () => slowly({ Component: Where }) },
          { path: "login", element: <Where /> },
          { path: "about", element: <Where /> },
          {
            element: <RequireAuth />,
            children: [{ path: "me", element: <p>private page</p> }],
          },
        ],
      },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
};

const signOut = () => userEvent.setup().click(screen.getByRole("button", { name: "Đăng xuất" }));

test("signing out on a protected page lands on the home page, not on sign-in", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  setUserId("u1");
  start("/me");

  await signOut();

  expect(await screen.findByTestId("where")).toHaveTextContent(/^\/$/);
  expect(getUserId()).toBeNull();
});

test("signing out on a public page stays on that page", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  setUserId("u1");
  start("/about");

  await signOut();

  await vi.waitFor(() => expect(getUserId()).toBeNull());
  expect(screen.getByTestId("where")).toHaveTextContent(/^\/about$/);
});

test("after signing out, opening a protected page still asks to sign in", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  setUserId("u1");
  const router = start("/about");
  await signOut();
  await vi.waitFor(() => expect(getUserId()).toBeNull());

  await act(() => router.navigate("/me"));

  expect(await screen.findByTestId("where")).toHaveTextContent("/login?returnTo=%2Fme");
});
