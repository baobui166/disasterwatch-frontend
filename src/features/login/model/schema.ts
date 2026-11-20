import { z } from "zod";

// Messages are i18n keys in the `auth` namespace; the form translates them.
// Sign-in only checks that a password is there: an account made before a
// stricter rule must still be able to sign in.
export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("validation.emailInvalid")),
  password: z.string().min(1, "validation.passwordRequired"),
  remember: z.boolean(),
});

export type LoginValues = z.output<typeof loginSchema>;
