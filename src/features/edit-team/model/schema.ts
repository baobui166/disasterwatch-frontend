import { z } from "zod";
import { HELP_CATEGORIES } from "@/entities/help-request";
import { TEAM_CAPACITY, TEAM_RADIUS_KM } from "@/entities/team";
import { LIMITS } from "@/shared/config";
import { normalizeVnPhone } from "@/shared/lib";

// Same rules as the backend (validations/admin.validation.ts). Messages are
// i18n keys in the `admin` namespace.
export const teamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "teams.validation.nameRequired")
    .max(LIMITS.TEAM_NAME, "teams.validation.nameTooLong"),
  leaderPhone: z
    .string()
    .trim()
    .min(1, "teams.validation.phoneRequired")
    .refine((phone) => normalizeVnPhone(phone) !== null, "teams.validation.phoneInvalid")
    .transform((phone) => normalizeVnPhone(phone) as string),
  categories: z.array(z.enum(HELP_CATEGORIES)).min(1, "teams.validation.needsRequired"),
  base: z.object({ lat: z.number(), lng: z.number() }),
  radiusKm: z.number().min(TEAM_RADIUS_KM.min).max(TEAM_RADIUS_KM.max),
  capacity: z.number().int().min(TEAM_CAPACITY.min).max(TEAM_CAPACITY.max),
  active: z.boolean(),
});

export type TeamFormInput = z.input<typeof teamSchema>;
export type TeamFormValues = z.output<typeof teamSchema>;
