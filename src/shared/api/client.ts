import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import { API_URL } from "@/shared/config";
import { clearUserId, getUserId } from "@/shared/session";
import { toApiError } from "./errors";
import type { ApiResponse } from "./types";

// The tokens are httpOnly cookies the browser sends by itself
// (`withCredentials`); the backend also wants the id they were issued for.
export const http = axios.create({ baseURL: API_URL, withCredentials: true, timeout: 15000 });

http.interceptors.request.use((config) => {
  const userId = getUserId();
  if (userId) config.headers.set("x-client-id", userId);
  return config;
});

// One refresh at a time: the backend rotates the refresh token on every use
// and treats a reused one as stolen, ending the session. Within a tab every
// caller waits for the same refresh; across tabs a Web Lock makes them take
// turns, and as the cookie jar is shared the next tab sends the new cookie.
let inFlight: Promise<void> | null = null;

// Plain axios, without the interceptors below, so a failing refresh cannot
// loop back into another refresh.
const postRefresh = () =>
  axios
    .post(`${API_URL}/auth/refresh-token`, null, {
      withCredentials: true,
      headers: { "x-client-id": getUserId() ?? "" },
    })
    .then(() => undefined);

export function refreshSession(): Promise<void> {
  if (!inFlight) {
    const run: Promise<void> =
      typeof navigator !== "undefined" && navigator.locks
        ? navigator.locks.request("dw-auth-refresh", postRefresh).then(() => undefined)
        : postRefresh();
    inFlight = run.finally(() => {
      inFlight = null;
    });
  }
  return inFlight;
}

// A 401 from these is the real answer (wrong password, dead refresh token),
// not an expired access token.
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh-token"];

type RetryableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

http.interceptors.response.use(undefined, async (error: unknown) => {
  const config = axios.isAxiosError(error)
    ? (error.config as RetryableConfig | undefined)
    : undefined;
  const status = axios.isAxiosError(error) ? error.response?.status : undefined;
  // The cookies are shared by every tab: if another account signed in since
  // this request went out, a replay would go out as that account.
  const sameAccount = () => getUserId() === (config?.headers.get("x-client-id") ?? null);

  if (
    status !== 401 ||
    !config ||
    config._retry ||
    !getUserId() ||
    !sameAccount() ||
    NO_REFRESH.some((path) => config.url?.endsWith(path))
  ) {
    throw toApiError(error);
  }

  config._retry = true;
  try {
    // The access token expired: get a new pair, then replay the request.
    await refreshSession();
  } catch {
    // The refresh token is gone too, so the session is over. Only forget it:
    // pages that need a session send the person to sign in (RequireAuth),
    // and a guest on a public page simply stays there.
    clearUserId("expiry");
    throw toApiError(error);
  }
  if (!sameAccount()) throw toApiError(error);
  return http(config);
});

// Calls the API and hands back just the `metadata`. Rejects with ApiError.
export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    http.get<ApiResponse<T>>(url, config).then((res) => res.data.metadata),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    http.post<ApiResponse<T>>(url, body, config).then((res) => res.data.metadata),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    http.patch<ApiResponse<T>>(url, body, config).then((res) => res.data.metadata),
};
