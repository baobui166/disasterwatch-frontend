import axios from "axios";

// The one error shape every API call rejects with, whether the backend
// answered with an error, the network failed, or something else went wrong.
export class ApiError extends Error {
  /** HTTP status; 0 = no response (offline, timeout); -1 = not an HTTP failure. */
  status: number;
  /** Names the error for the UI to translate, when the backend sends one. */
  code?: string;
  /** Facts to show with the translated message. */
  details?: Record<string, unknown>;

  constructor({
    status,
    message,
    code,
    details,
  }: {
    status: number;
    /** English text for developers and logs. Never shown to a user. */
    message: string;
    code?: string;
    details?: Record<string, unknown>;
  }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (axios.isAxiosError(error)) {
    const body = error.response?.data as
      { message?: string; code?: string; details?: Record<string, unknown> } | undefined;
    return new ApiError({
      status: error.response?.status ?? 0,
      message: body?.message || error.message,
      code: body?.code,
      details: body?.details,
    });
  }
  return new ApiError({
    status: -1,
    message: error instanceof Error ? error.message : String(error),
  });
}
