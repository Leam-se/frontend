import type { CvData } from "./store";

export type DocStageApi = "rascunho" | "aguardando" | "assinado" | "expirado";
export interface Placement { page: number; x: number; y: number; w: number; h: number }
export type InviteStatus = "enviado" | "falhou";
export interface ApiSigner {
  id: string; name: string; email: string; doc_id: string; signed_at: string | null; placement: Placement | null; signed: boolean;
  invited_at?: string | null; invite_status?: InviteStatus; invite_error?: string;
}
export interface InviteResult { signer_id: string; status: InviteStatus | "voce"; error: string }
export type SendResult = ApiDoc & { invites: InviteResult[] };
/** Personal signing link (no login): GET/POST /api/public/sign/{token} */
export interface PublicSignView {
  title: string; protocol: string; stage: DocStageApi; expires_at: string | null;
  me: { id: string; name: string; email: string; signed: boolean };
  signers: { name: string; signed: boolean }[];
  completed?: boolean;
}
/** GET /api/public/verify/{protocol} */
export interface VerifyResult {
  protocol: string; title: string; status: DocStageApi; completed_at: string | null; hash: string; base_hash: string;
  signers: { name: string; signed_at: string | null }[];
}
export interface ApiDoc {
  id: string; title: string; content: string; signers: ApiSigner[]; file_id: string | null; file_name: string;
  stage: DocStageApi; folder: string; protocol: string; hash: string; base_hash: string;
  expires_at: string; created_at: string; updated_at: string; signed_at: string | null; final_file_id: string | null;
}
export interface DocsUsage {
  plan: string | null; docs_used: number; docs_limit: number; cvs_used: number; cvs_limit: number; signers_limit: number; resets_at: string | null;
}
export interface SignerIn { id: string; name: string; email: string; doc_id: string }
export interface DocIn { title: string; content: string; signers: SignerIn[]; expires_days: number }
export interface ApiCv { id: string; label: string; data: CvData; created_at: string; updated_at: string }

export const UNLIMITED = 1e8;
export const fmtLimit = (n: number) => (n >= UNLIMITED ? "ilimitado" : String(n));
