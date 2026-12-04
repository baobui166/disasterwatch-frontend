import { expect, test, vi } from "vitest";
import { api } from "@/shared/api";
import { register } from "./register";

vi.mock("@/shared/api", () => ({ api: { post: vi.fn().mockResolvedValue({ user: {} }) } }));

test("the backend gets the password once, and no empty phone", async () => {
  await register({
    name: "Lan",
    email: "lan@example.com",
    password: "Strong@Pass1",
    confirmPassword: "Strong@Pass1",
    phone: "",
  });
  expect(api.post).toHaveBeenCalledWith("/auth/register", {
    name: "Lan",
    email: "lan@example.com",
    password: "Strong@Pass1",
  });
});
