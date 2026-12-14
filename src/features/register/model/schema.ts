import { z } from "zod";
import { LIMITS } from "@/shared/config";
import { vnPhoneField } from "@/shared/lib";
import { passwordIssue } from "./password";

// Same limits as the backend (core/limits.ts, validations/auth.validation.ts).
// Messages are i18n keys in the `auth` namespace; the form translates them.
export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "validation.nameRequired")
      .max(LIMITS.PERSON_NAME, "validation.nameTooLong"),
    email: z
      .string()
      .trim()
      .max(LIMITS.EMAIL, "validation.emailTooLong")
      .pipe(z.email("validation.emailInvalid")),
    password: z
      .string()
      .min(8, "validation.passwordTooShort")
      .max(100, "validation.passwordTooLong"),
    confirmPassword: z.string().min(1, "validation.confirmRequired"),
    // Required (decided 2026-12-14): the teams call it back.
    phone: vnPhoneField({ required: "validation.phoneRequired", invalid: "validation.phoneInvalid" }),
  })
  .superRefine(({ password, confirmPassword, email }, ctx) => {
    const issue = password.length >= 8 ? passwordIssue(password, email) : null;
    if (issue) ctx.addIssue({ code: "custom", path: ["password"], message: issue });
    if (confirmPassword !== password)
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "validation.passwordMismatch",
      });
  });

export type RegisterValues = z.output<typeof registerSchema>;
