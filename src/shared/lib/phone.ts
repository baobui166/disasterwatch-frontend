// A Vietnamese phone number in one form: "0912 345 678" and "+84 912 345 678"
// both become "0912345678"; null for anything else. The same rule as the
// backend's helper/phone.ts: change them together.
export function normalizeVnPhone(raw: string): string | null {
  const compact = raw.replace(/[\s.()-]/g, "");
  const local = compact.startsWith("+84") ? `0${compact.slice(3)}` : compact;
  return /^0\d{9}$/.test(local) ? local : null;
}

// "0912345678" as people read it out: "0912 345 678". Anything else as it is.
export const formatVnPhone = (phone: string) =>
  /^0\d{9}$/.test(phone) ? `${phone.slice(0, 4)} ${phone.slice(4, 7)} ${phone.slice(7)}` : phone;
