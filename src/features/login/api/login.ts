import type { User } from "@/entities/user";
import { api } from "@/shared/api";
import type { LoginValues } from "../model/schema";

export const login = (values: LoginValues) => api.post<{ user: User }>("/auth/login", values);
