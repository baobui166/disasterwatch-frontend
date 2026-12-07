import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider, useLocation } from "react-router";
import { afterEach, beforeAll, expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { i18n } from "@/shared/i18n";
import { clearUserId, getUserId, setUserId } from "@/shared/session";
import { Header } from "@/widgets/header";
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

// Like the app: a layout with the real header (sign-out sits in its account
// menu while signed in), and pages that load lazily.
function Layout() {
  return (
    <>
      <Header />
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

// Opens the account menu in the header and chooses "Đăng xuất".
const signOut = async () => {
  const user = userEvent.setup();
  await user.click(await screen.findByRole("button", { name: /^Tài khoản/ }));
  await user.click(await screen.findByRole("menuitem", { name: "Đăng xuất" }));
};

test("signing out on a protected page lands on the home page, not on sign-in", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  vi.spyOn(api, "get").mockResolvedValue({
    user: { _id: "u1", name: "An", email: "an@example.com", phone: "", role: "citizen" },
  });
  setUserId("u1");
  start("/me");

  await signOut();

  expect(await screen.findByTestId("where")).toHaveTextContent(/^\/$/);
  expect(getUserId()).toBeNull();
});

test("signing out on a public page stays on that page", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  vi.spyOn(api, "get").mockResolvedValue({
    user: { _id: "u1", name: "An", email: "an@example.com", phone: "", role: "citizen" },
  });
  setUserId("u1");
  start("/about");

  await signOut();

  await vi.waitFor(() => expect(getUserId()).toBeNull());
  expect(screen.getByTestId("where")).toHaveTextContent(/^\/about$/);
});

test("after signing out, opening a protected page still asks to sign in", async () => {
  vi.spyOn(api, "post").mockResolvedValue({});
  vi.spyOn(api, "get").mockResolvedValue({
    user: { _id: "u1", name: "An", email: "an@example.com", phone: "", role: "citizen" },
  });
  setUserId("u1");
  const router = start("/about");
  await signOut();
  await vi.waitFor(() => expect(getUserId()).toBeNull());

  await act(() => router.navigate("/me"));

  expect(await screen.findByTestId("where")).toHaveTextContent("/login?returnTo=%2Fme");
});
