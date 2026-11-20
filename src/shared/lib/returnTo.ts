// Where to go after signing in. Only a path inside this app is accepted:
// "//evil.com" and "/\evil.com" are other sites to a browser, and anything
// not starting with "/" (a full URL, "javascript:...") is never followed.
export function safeReturnTo(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return "/";
  return raw;
}
