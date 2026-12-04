import { expect, test } from "vitest";
import { loginSchema } from "./schema";

const emailOf = (length: number) => `${"a".repeat(length - "@example.com".length)}@example.com`;

test("sign-in takes an email of up to 254 characters, trimmed", () => {
  const ok = loginSchema.safeParse({
    email: `  ${emailOf(254)}  `,
    password: "x",
    remember: false,
  });
  expect(ok.success).toBe(true);
  expect(ok.data?.email).toHaveLength(254);

  const long = loginSchema.safeParse({ email: emailOf(255), password: "x", remember: false });
  expect(long.error?.issues.map((i) => i.message)).toEqual(["validation.emailTooLong"]);
});
