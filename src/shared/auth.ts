import { useQuery } from "@tanstack/react-query";
import { apiGet, ApiError } from "@/lib/api";

/** Mirrors routers/auth.py public(): the signed-in xesma account (session = HttpOnly cookie). */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  picture: string;
  email_verified: boolean;
  has_password: boolean;
  google: boolean;
}

export interface AuthConfig { google: boolean }

export const AUTH_KEY = ["auth-me"] as const;

export function useAuthMe() {
  const q = useQuery({
    queryKey: AUTH_KEY,
    queryFn: () => apiGet<AuthUser | null>("/auth/me"),
    staleTime: 60_000,
    retry: 1,
  });
  return { user: q.data ?? null, loading: q.isLoading, signedIn: !!q.data };
}

/** Reads a FastAPI error whose detail may be a string or {message, ...}. */
export function authError(e: unknown, fallback = "Não foi possível concluir"): { message: string; needsVerification: boolean } {
  if (e instanceof ApiError) {
    const d = (e.body as { detail?: unknown } | null)?.detail;
    if (typeof d === "string") return { message: d, needsVerification: false };
    if (d && typeof d === "object" && "message" in d) {
      const o = d as { message: string; needs_verification?: boolean };
      return { message: o.message, needsVerification: !!o.needs_verification };
    }
    if (Array.isArray(d)) return { message: "Verifique os campos preenchidos", needsVerification: false };
    if (e.status === 429) return { message: "Muitas tentativas. Aguarde alguns minutos.", needsVerification: false };
  }
  return { message: fallback, needsVerification: false };
}
