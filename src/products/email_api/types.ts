export interface DnsRecord { record: string; name: string; type: string; value: string; ttl?: string; status?: string; priority?: number }
export interface EmailDomain {
  id: string; name: string; status: string; provider?: string; records: DnsRecord[]; region?: string; open_tracking: boolean; click_tracking: boolean;
  dmarc: string | null; created_at: string; verified_at: string | null; free: boolean; month_emails: number; month_cost_brl_cents: number;
}
export interface ApiKey { id: string; name: string; permission: "full" | "sending"; domain_id: string | null; prefix: string; revoked: boolean; created_at: string; last_used_at: string | null; key?: string }
export interface EmailEvent { type: string; at: string; detail: string }
export interface EmailLog {
  id: string; from: string; to: string[]; subject: string; domain: string; status: string; source: string; created_at: string;
  error: string | null; response_code: number | null; attempts: number; provider_id: string | null; opened: boolean; clicked: boolean;
  html?: string; text?: string; events?: EmailEvent[]; skipped?: string[];
}
export interface LogsPage { total: number; page: number; items: EmailLog[] }
export interface Usage { domain_id: string; domain: string; month: string; emails: number; billable: number; cost_brl_cents: number }
export interface Metrics {
  total: number; by_status: Record<string, number>; delivered: number; bounced: number; rejected: number; complained: number;
  delivery_rate: number; open_rate: number; click_rate: number; series: { day: string; total: number; delivered: number; bounced: number }[]; usage: Usage[];
}
export interface Webhook { id: string; url: string; events: string[]; active: boolean; secret?: string; secret_hint?: string; created_at: string }
export interface Delivery { id: string; event: string; status: string; attempts: number; response_code: number | null; error: string | null; created_at: string; payload: unknown }
export interface Step { delay_minutes: number; subject: string; html: string }
export interface Automation {
  id: string; name: string; from: string; status: "active" | "paused"; steps: Step[]; runs: number; created_at: string;
  trigger: { type: "event" | "schedule" | "manual"; event: string; at: string | null; recipients: string[] };
}
export interface Run { id: string; email: string; status: string; step: number; trigger: string; created_at: string; history: { step: number; at: string; ok: boolean; detail: string; email_id: string | null }[] }
export interface Inbox { id: string; address: string; label: string; forward_to: string; receiving: boolean; created_at: string }
export interface Invoice { id: string; month: string; amount_brl_cents: number; amount_cents: number; currency: string; status: "open" | "paid"; due_at: string }
export interface Billing { price_per_email_brl_cents: number; free_domain_id: string | null; current_month: string; current: Usage[]; current_total_brl_cents: number; invoices: Invoice[] }

export const EVENTS = ["email.queued", "email.sent", "email.delivered", "email.delivery_delayed", "email.bounced", "email.complained", "email.failed", "email.opened", "email.clicked", "domain.verified"];
export const STATUS_COLOR: Record<string, string> = {
  queued: "#9D9D9D", sending: "#38BDF8", sent: "#38BDF8", delayed: "#FBBF24", delivered: "#10B981", opened: "#10B981", clicked: "#10B981",
  bounced: "#F87171", complained: "#F87171", failed: "#F87171", rejected: "#F87171", suppressed: "#F59E0B",
};
export const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: 3 });

/** GET /api/email/provider-status */
export interface ProviderStatus { provider: string; configured: boolean; valid: boolean; message: string }
