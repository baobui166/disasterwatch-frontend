import type { RejectReason } from "@/entities/help-request/@x/user";
import { api } from "@/shared/api";
import type { Role } from "../model/types";

// The admins' view of accounts (/admin/users, admins only).

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  isBanned: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  counts: { total: number; open: number; rejected: number };
}

export interface UserListParams {
  q?: string;
  banned?: boolean;
  page: number;
}

export interface UserList {
  users: AdminUser[];
  // How many match the search and filter.
  total: number;
  page: number;
  // Every account and the blocked ones, whatever the search and filter.
  accounts: { total: number; banned: number };
}

// Most refused requests first, 50 a page.
export const getUsers = (params: UserListParams) =>
  api.get<UserList>("/admin/users", { params });

export interface BanBody {
  banned: boolean;
  // Also refuse every request the account still has open.
  rejectOpen?: { reason: RejectReason; note?: string };
}

export const setUserBan = (id: string, body: BanBody) =>
  api.patch<{ user: AdminUser; rejected: number }>(`/admin/users/${id}/ban`, body);
