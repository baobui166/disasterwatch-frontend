import type { User } from "@/entities/user";
import { api } from "@/shared/api";
import type { RegisterValues } from "../model/schema";

// The phone number is optional: an empty one is simply not sent.
export const register = ({ phone, ...values }: RegisterValues) =>
  api.post<{ user: User }>("/auth/register", phone ? { ...values, phone } : values);
