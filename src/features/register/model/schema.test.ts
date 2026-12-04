import { expect, test } from "vitest";
import { registerSchema } from "./schema";

const valid = {
  name: "Lan",
  email: "lan@example.com",
  password: "Strong@Pass1",
  confirmPassword: "Strong@Pass1",
  phone: "",
};

test("the same password twice passes", () => {
  expect(registerSchema.safeParse(valid).success).toBe(true);
});

test("a repeated password that differs is flagged on the second field", () => {
  const result = registerSchema.safeParse({ ...valid, confirmPassword: "Strong@Pass2" });
  expect(result.success).toBe(false);
  expect(result.error?.issues).toEqual([
    expect.objectContaining({ path: ["confirmPassword"], message: "validation.passwordMismatch" }),
  ]);
});

test("the repeated password is required", () => {
  const result = registerSchema.safeParse({ ...valid, confirmPassword: "" });
  expect(result.error?.issues.map((i) => i.message)).toContain("validation.confirmRequired");
});

// 254 characters in all, as the backend allows (core/limits.ts).
const emailOf = (length: number) => `${"a".repeat(length - "@example.com".length)}@example.com`;

test("an email longer than 254 characters is refused with its own message", () => {
  expect(registerSchema.safeParse({ ...valid, email: emailOf(254) }).success).toBe(true);
  const result = registerSchema.safeParse({ ...valid, email: emailOf(255) });
  expect(result.error?.issues.map((i) => i.message)).toContain("validation.emailTooLong");
});
