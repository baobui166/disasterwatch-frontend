// The same rule the backend enforces on sign-up and on a password change (backend
// src/validations/auth.validation.ts, passwordIssue): change both together.
// Returns an i18n key in the `auth` namespace, or null when the password is fine.
export function passwordIssue(
  password: string,
  email?: string,
): "password.rules" | "password.containsEmail" | null {
  if (
    !/\p{Ll}/u.test(password) ||
    !/\p{Lu}/u.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^\p{L}\p{N}\s]/u.test(password)
  ) {
    return "password.rules";
  }
  const lower = password.toLowerCase();
  const address = String(email ?? "")
    .trim()
    .toLowerCase();
  const local = address.split("@")[0] ?? "";
  if (address && (lower.includes(address) || (local.length >= 3 && lower.includes(local)))) {
    return "password.containsEmail";
  }
  return null;
}
