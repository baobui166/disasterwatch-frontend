// Every successful backend response: the data the caller wants is `metadata`.
export interface ApiResponse<T> {
  message: string;
  status: number;
  metadata: T;
}
