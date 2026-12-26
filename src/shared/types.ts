// Hand-written mirrors of backend/models/account.py — keep in sync.
export type Interval = "day" | "week" | "month" | "year";

export interface Profile {
  user_id: string;
  full_name: string;
  company_name: string;
  segment: string;
  country: string;
  currency: string;
  doc_type: string;
  doc_masked: string;
  created_at: string;
}

export interface OnboardRequest {
  full_name: string;
  company_name: string;
  segment: string;
  country: string;
  passport_country?: string | null;
  doc_type: string;
  doc_number: string;
  accepted_terms: boolean;
}

export interface GeoOut { country: string | null; currency: string }
export interface OkOut { ok: boolean; message: string }

export interface Subscription {
  product: string;
  plan_id: string;
  interval: Interval;
  status: "active" | "expired" | "canceled";
  source: "stripe" | "teste";
  started_at: string;
  expires_at: string | null;
}

export interface SubscriptionEvent {
  id: string;
  product: string;
  action: string;
  plan_id: string;
  interval: string;
  amount_cents: number;
  currency: string;
  at: string;
}

export interface SubscriptionsOut { items: Subscription[]; history: SubscriptionEvent[] }

export interface PriceOut { interval: Interval; currency: string; amount_cents: number; lookup_key: string }

export interface PlanOut {
  product: string;
  plan_id: string;
  name: string;
  tagline: string;
  features: string[];
  highlight: boolean;
  prices: PriceOut[];
}

export interface CheckoutOut { checkout_url: string; session_id: string }
export interface PaymentStatusOut { session_id: string; status: string; payment_status: string; product: string }
