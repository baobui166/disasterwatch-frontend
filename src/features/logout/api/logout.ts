import { api } from "@/shared/api";

export const logout = () => api.post<Record<string, never>>("/auth/logout");
