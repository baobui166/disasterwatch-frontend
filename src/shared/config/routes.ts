// Every page's path, in one place, so links and redirects never drift apart.
export const ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  me: "/me",
  myRequests: "/requests",
  newRequest: "/requests/new",
  // The coordinators' dashboard (admins only).
  admin: "/admin",
  adminRequests: "/admin/requests",
  adminTeams: "/admin/teams",
  adminStats: "/admin/stats",
  adminUsers: "/admin/users",
} as const;
