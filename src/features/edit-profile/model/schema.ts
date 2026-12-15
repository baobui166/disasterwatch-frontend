import { z } from "zod";
import { LIMITS } from "@/shared/config";
import { passwordIssue, vnPhoneField } from "@/shared/lib";

// The account page's form: the same rules as the backend
// (validations/auth.validation.ts, updateMe) and as sign-up. The password is
// changed only when a new one is typed; the current one is then required
// (a password the browser filled in by itself, alone, changes nothing).
// Messages are i18n keys in the `auth` namespace.
export const profileSchema = (email: string) =>
  z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "validation.nameRequired")
        .max(LIMITS.PERSON_NAME, "validation.nameTooLong"),
      phone: vnPhoneField({
        required: "validation.phoneRequired",
        invalid: "validation.phoneInvalid",
      }),
      currentPassword: z.string().max(100, "validation.passwordTooLong"),
      newPassword: z.string().max(100, "validation.passwordTooLong"),
    })
    .superRefine(({ currentPassword, newPassword }, ctx) => {
      if (!newPassword) return;
      if (!currentPassword)
        ctx.addIssue({
          code: "custom",
          path: ["currentPassword"],
          message: "validation.currentRequired",
        });
      const issue =
        newPassword.length < 8
          ? "validation.passwordTooShort"
          : (passwordIssue(newPassword, email) ??
            (newPassword === currentPassword ? "validation.samePassword" : null));
      if (issue) ctx.addIssue({ code: "custom", path: ["newPassword"], message: issue });
    });

export type ProfileValues = z.output<ReturnType<typeof profileSchema>>;
