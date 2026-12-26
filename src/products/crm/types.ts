/** Mirrors backend/models/crm.py and the dicts returned by backend/routers/crm.py. */
export type StageKind = "open" | "won" | "lost";
export type ActivityType = "note" | "email" | "call" | "task" | "meeting";

export interface Stage { id: string; name: string; kind: StageKind; probability: number }
export interface Pipeline { id: string; name: string; stages: Stage[] }
export interface PipelineIn { name: string; stages: Stage[] }

export interface Company { id: string; name: string; domain: string; industry: string; size: string; notes: string }
export type CompanyIn = Omit<Company, "id">;

export interface Contact {
  id: string; name: string; email: string; phone: string; company_id: string | null; role: string;
  tags: string[]; source: string; owner_id: string | null; created_at: string;
}
export type ContactIn = Omit<Contact, "id" | "created_at">;

export interface Deal {
  id: string; title: string; pipeline_id: string; stage_id: string; value_cents: number;
  contact_id: string | null; company_id: string | null; owner_id: string | null; expected_close: string | null;
  tags: string[]; source: string; status: StageKind; lost_reason: string;
  created_at: string; stage_changed_at: string; last_activity_at: string;
}
export interface DealIn {
  title: string; pipeline_id: string; stage_id: string; value_cents: number; contact_id: string | null;
  company_id: string | null; owner_id: string | null; expected_close: string | null; tags: string[]; source: string;
}
export type WithAutomations<T> = T & { automations: string[] };

export interface Activity {
  id: string; type: ActivityType; text: string; deal_id: string | null; contact_id: string | null;
  due_at: string | null; done: boolean; author: string; created_at: string;
}
export interface ActivityIn { type: ActivityType; text: string; deal_id: string | null; contact_id: string | null; due_at: string | null }

export interface Seller { id: string; name: string; email: string; active: boolean }
export type SellerIn = Omit<Seller, "id">;

export type AutoTrigger = "stage_entered" | "deal_created" | "contact_created";
export type AutoAction = "create_task" | "add_tag" | "assign_round_robin";
export interface Automation {
  id: string; name: string; trigger: AutoTrigger; stage_id: string | null; action: AutoAction;
  task_text: string; due_in_days: number; tag: string; active: boolean; runs: number; last_run_at: string | null;
}
export type AutomationIn = Omit<Automation, "id" | "runs" | "last_run_at">;

export interface Alerts { stale_days: number; stale_deals: Deal[]; overdue_tasks: Activity[] }
export interface Dashboard {
  pipeline_value_cents: number; forecast_cents: number; won_value_cents: number; avg_ticket_cents: number;
  conversion_rate: number; counts: { open: number; won: number; lost: number }; stale_count: number;
  loss_reasons: { reason: string; count: number }[];
  ranking: { seller: string; won: number; value_cents: number }[];
  by_stage: { stage_id: string; name: string; count: number; value_cents: number }[];
}
