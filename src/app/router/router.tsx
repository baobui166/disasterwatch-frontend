import { createBrowserRouter, Navigate } from "react-router";
import { ROUTES } from "@/shared/config";
import { AuthLayout } from "../layouts/AuthLayout";
import { MainLayout } from "../layouts/MainLayout";
import { GuestOnly } from "./GuestOnly";
import { RequireAdmin } from "./RequireAdmin";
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
  // Help requests, full screen with their own bars, so no MainLayout:
  // sending one on a map like the home page, and following the ones sent.
  // A guest is sent to sign in and brought back here.
  {
    element: <RequireAuth />,
    hydrateFallbackElement: <div className="min-h-dvh bg-background" />,
    children: [
      {
        path: "requests/new",
        lazy: () => import("@/pages/new-request").then((m) => ({ Component: m.NewRequestPage })),
      },
      {
        path: "requests/:requestId?",
        lazy: () => import("@/pages/my-requests").then((m) => ({ Component: m.MyRequestsPage })),
      },
      // The coordinators' dashboard, full screen with its own bar.
      {
        path: "admin",
        element: <RequireAdmin />,
        children: [
          { index: true, element: <Navigate to={ROUTES.adminRequests} replace /> },
          {
            path: "requests/:requestId?",
            lazy: () =>
              import("@/pages/admin-dispatch").then((m) => ({ Component: m.AdminDispatchPage })),
          },
          {
            path: "teams/:teamId?",
            lazy: () => import("@/pages/admin-teams").then((m) => ({ Component: m.AdminTeamsPage })),
          },
          {
            path: "stats",
            lazy: () => import("@/pages/admin-stats").then((m) => ({ Component: m.AdminStatsPage })),
          },
          {
            path: "users",
            lazy: () => import("@/pages/admin-users").then((m) => ({ Component: m.AdminUsersPage })),
          },
        ],
      },
    ],
  },
  // Sign-in and sign-up: the Viet Nam panel beside the form, full screen,
  // with the disclaimer at the foot of the form instead of the footer.
  {
    element: <AuthLayout />,
    hydrateFallbackElement: <div className="min-h-dvh bg-card" />,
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
    ],
  },
  {
    element: <MainLayout />,
    hydrateFallbackElement: <div className="min-h-dvh" />,
    children: [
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
