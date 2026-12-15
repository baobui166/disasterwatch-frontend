import type { User } from "@/entities/user";
import { api } from "@/shared/api";

export interface UpdateMeBody {
  name: string;
  phone: string;
  /** Both or neither: changing the password needs the current one. */
  currentPassword?: string;
  newPassword?: string;
}

// The whole account page in one request. With a new password the backend
// also answers with new cookies for this device and signs the others out.
export const updateMe = (body: UpdateMeBody) => api.patch<{ user: User }>("/auth/me", body);
