// Vite proxies /api in development; production serves the API on its dedicated domain.
const BASE = import.meta.env.PROD ? "https://api.xesma.com/api" : "/api";

export const apiUrl = (path: string) => `${BASE}${path}`;

// Fields are declared, not constructor parameter properties: tsconfig sets
// erasableSyntaxOnly, which rejects `constructor(readonly status: number)`.
export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown) {
    super(`request failed with ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

type JsonBody = unknown;

// Cookie-session auth needs nothing here: the cookie rides same-origin fetches. Token sign-in
// (unused: xesma uses an HttpOnly cookie) registers getToken via configureAuthSession (lib/session) or setAuthTokenGetter.
export type TokenGetter = () => Promise<string | null | undefined>;
let getAuthToken: TokenGetter | null = null;
export function setAuthTokenGetter(getter: TokenGetter | null): void {
  getAuthToken = getter;
}

async function request<T>(
  method: string,
  path: string,
  body?: JsonBody,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  const headers: Record<string, string> = { ...extraHeaders };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = await getAuthToken?.();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(apiUrl(path), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "include",
  });

  // FastAPI reports request-validation failures as 422 with a {detail: [...]} body.
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new ApiError(res.status, errBody);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// The response type is yours to declare: nothing infers across the Python boundary, so a
// TS interface here mirrors the endpoint's Pydantic model by hand — keep the two in sync.
export const apiGet = <T>(path: string) => request<T>("GET", path);
export const apiPost = <T>(path: string, body?: JsonBody, headers?: Record<string, string>) =>
  request<T>("POST", path, body ?? null, headers);
export const apiPut = <T>(path: string, body?: JsonBody) => request<T>("PUT", path, body ?? null);
export const apiPatch = <T>(path: string, body?: JsonBody) =>
  request<T>("PATCH", path, body ?? null);
export const apiDelete = <T>(path: string) => request<T>("DELETE", path);

async function authHeaders(): Promise<Record<string, string>> {
  const token = await getAuthToken?.();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Binary GET (PDF/PNG) with the signed-in user's token. */
export async function apiBlob(path: string): Promise<Blob> {
  const res = await fetch(apiUrl(path), { headers: await authHeaders(), credentials: "include" });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  return res.blob();
}

/** multipart/form-data upload (files). */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method: "POST",
    headers: await authHeaders(),
    body: form,
    credentials: "include",
  });
  if (!res.ok) throw new ApiError(res.status, await res.json().catch(() => null));
  return (await res.json()) as T;
}

/** Save a Blob as a file download (works on desktop and mobile browsers). */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
