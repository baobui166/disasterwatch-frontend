import { z } from "zod";
import { HELP_CATEGORIES, URGENCIES } from "@/entities/help-request";
import { LIMITS } from "@/shared/config";
import { normalizeVnPhone } from "@/shared/lib";

// Same rules as the backend (validations/helpRequest.validation.ts). Every
// field is required. Messages are i18n keys in the `request` namespace.
export const helpRequestSchema = z.object({
  category: z.enum(HELP_CATEGORIES, { error: "validation.categoryRequired" }),
  urgency: z.enum(URGENCIES, { error: "validation.urgencyRequired" }),
  description: z
    .string()
    .trim()
    .min(1, "validation.descriptionRequired")
    .max(LIMITS.DESCRIPTION, "validation.descriptionTooLong"),
  contactName: z
    .string()
    .trim()
    .min(1, "validation.nameRequired")
    .max(LIMITS.PERSON_NAME, "validation.nameTooLong"),
  contactPhone: z
    .string()
    .trim()
    .min(1, "validation.phoneRequired")
    .refine((phone) => normalizeVnPhone(phone) !== null, "validation.phoneInvalid")
    // Sent as stored, so the "sent" screen shows the number the way it is kept.
    .transform((phone) => normalizeVnPhone(phone) as string),
});

export type HelpRequestInput = z.input<typeof helpRequestSchema>;
export type HelpRequestValues = z.output<typeof helpRequestSchema>;
