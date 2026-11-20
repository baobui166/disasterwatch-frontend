import { createBrowserRouter } from "react-router";
import { MainLayout } from "../layouts/MainLayout";
import { GuestOnly } from "./GuestOnly";
import { RequireAuth } from "./RequireAuth";

// Each page is its own file to download (`lazy`), so the first visit, often
// on a weak mobile connection, only loads what that page needs.
export const router = createBrowserRouter([
  // The map takes the whole screen, with its own floating bar and the
  // disclaimer in its sheet, so it does not use MainLayout.
  {
    index: true,
    hydrateFallbackElement: <div className="min-h-dvh bg-background" />,
    lazy: () => import("@/pages/home").then((m) => ({ Component: m.HomePage })),
  },
  {
    element: <MainLayout />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
      {
        element: <GuestOnly />,
        children: [
          {
            path: "login",
            lazy: () => import("@/pages/login").then((m) => ({ Component: m.LoginPage })),
          },
          {
            path: "register",
            lazy: () => import("@/pages/register").then((m) => ({ Component: m.RegisterPage })),
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: "me",
            lazy: () => import("@/pages/me").then((m) => ({ Component: m.MePage })),
          },
        ],
      },
      {
        path: "*",
        lazy: () => import("@/pages/not-found").then((m) => ({ Component: m.NotFoundPage })),
      },
    ],
  },
]);
