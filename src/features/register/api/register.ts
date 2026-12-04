import type { User } from "@/entities/user";
import { api } from "@/shared/api";
import type { RegisterValues } from "../model/schema";

// The phone number is optional: an empty one is simply not sent. The repeated
// password only checks the typing, here: the backend gets the password once.
export const register = ({ name, email, password, phone }: RegisterValues) =>
  api.post<{ user: User }>(
    "/auth/register",
    phone ? { name, email, password, phone } : { name, email, password },
  );
