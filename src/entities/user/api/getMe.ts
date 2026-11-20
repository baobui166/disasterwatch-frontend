import { api } from "@/shared/api";
import type { User } from "../model/types";

export const getMe = () => api.get<{ user: User }>("/auth/me");
