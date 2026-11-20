import { z } from "zod";
import { passwordIssue } from "./password";

// Same limits as the backend (core/limits.ts, validations/auth.validation.ts).
// Messages are i18n keys in the `auth` namespace; the form translates them.
export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "validation.nameRequired").max(50, "validation.nameTooLong"),
    email: z.string().trim().pipe(z.email("validation.emailInvalid")),
    password: z
      .string()
      .min(8, "validation.passwordTooShort")
      .max(100, "validation.passwordTooLong"),
    phone: z.string().trim().max(20, "validation.phoneTooLong"),
  })
  .superRefine(({ password, email }, ctx) => {
    const issue = password.length >= 8 ? passwordIssue(password, email) : null;
    if (issue) ctx.addIssue({ code: "custom", path: ["password"], message: issue });
  });

export type RegisterValues = z.output<typeof registerSchema>;
