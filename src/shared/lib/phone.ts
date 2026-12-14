import { z } from "zod";

// A Vietnamese phone number in one form: "0912 345 678" and "+84 912 345 678"
// both become "0912345678"; null for anything else. The same rule as the
// backend's helper/phone.ts: change them together.
export function normalizeVnPhone(raw: string): string | null {
  const compact = raw.replace(/[\s.()-]/g, "");
  const local = compact.startsWith("+84") ? `0${compact.slice(3)}` : compact;
  return /^0\d{9}$/.test(local) ? local : null;
}

// A required phone field for a form: checked as the backend checks it, and
// sent in the form it is stored in. `messages` are the form's own i18n keys.
export const vnPhoneField = (messages: { required: string; invalid: string }) =>
  z
    .string()
    .trim()
    .min(1, messages.required)
    .refine((phone) => normalizeVnPhone(phone) !== null, messages.invalid)
    .transform((phone) => normalizeVnPhone(phone) as string);

// "0912345678" as people read it out: "0912 345 678". Anything else as it is.
export const formatVnPhone = (phone: string) =>
  /^0\d{9}$/.test(phone) ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone;
