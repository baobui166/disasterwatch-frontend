// Who may do what (project-spec section 2): everyone who signs up is a citizen.
export type Role = "citizen" | "volunteer" | "admin";

// A user as the backend sends it (auth responses and GET /auth/me).
export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
}
