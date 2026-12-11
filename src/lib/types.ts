export type Locale = "en" | "fr";

export interface Admin {
  id: number;
  name: string;
  email: string;
  role: "super_admin" | "admin" | "support";
  status?: string;
  last_login_at?: string | null;
  created_at?: string;
}

export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface UserLite {
  id: number;
  first_name: string;
  last_name: string;
  phone: string;
}

export interface UserRow extends UserLite {
  uuid: string;
  email: string | null;
  birth_date: string | null;
  id_document_type: string | null;
  id_document_number?: string | null;
  status: "active" | "suspended" | "closed";
  suspension_reason?: string | null;
  last_login_at: string | null;
  created_at: string;
  savings_total?: string | number | null;
  sent_transfers_count?: number;
  sensitive_ops_locked_until?: string | null;
}

export interface SavingsRow {
  id: number;
  uuid: string;
  user_id: number;
  name: string;
  type: "libre" | "bloquee";
  balance: string;
  currency: string;
  goal_amount: string | null;
  unlock_date: string | null;
  auto_deposit_enabled: boolean;
  auto_deposit_amount: string | null;
  auto_deposit_day: number | null;
  status: "active" | "closed";
  created_at: string;
  user?: UserLite;
  transactions?: SavingsTxRow[];
}

export interface SavingsTxRow {
  id: number;
  reference: string;
  user_id: number;
  type: "deposit" | "withdrawal";
  amount: string;
  fee: string;
  currency: string;
  msisdn: string;
  status: string;
  is_auto: boolean;
  balance_after: string | null;
  failure_reason: string | null;
  created_at: string;
  completed_at: string | null;
  user?: UserLite;
  savings_account?: { id: number; name: string; type: string };
}

export interface MoMoLog {
  id: number;
  momo_operation_id: number;
  product: string;
  method: string;
  endpoint: string;
  request_body: unknown;
  response_status: number | null;
  response_body: unknown;
  duration_ms: number | null;
  direction: "outbound" | "callback";
  created_at: string;
  operation?: { id: number; reference_id: string; external_id: string; status: string; kind: string };
}

export interface MoMoOperation {
  id: number;
  reference_id: string;
  product: string;
  kind: string;
  msisdn: string;
  amount: string;
  currency: string;
  external_id: string;
  status: string;
  financial_transaction_id: string | null;
  reason: string | null;
  attempt: number;
  poll_count: number;
  created_at: string;
  completed_at: string | null;
  logs?: MoMoLog[];
}

export interface RefundRow {
  id: number;
  reference: string;
  transfer_id: number;
  user_id: number;
  msisdn: string;
  amount: string;
  currency: string;
  status: string;
  attempts: number;
  reason: string | null;
  created_at: string;
  completed_at: string | null;
  transfer?: { id: number; reference: string; recipient_msisdn: string; amount: string; status: string };
  user?: UserLite;
  momo_operations?: MoMoOperation[];
}

export interface TransferRow {
  id: number;
  reference: string;
  sender_id: number;
  recipient_id: number | null;
  sender_msisdn: string;
  recipient_msisdn: string;
  recipient_name?: string | null;
  amount: string;
  fee: string;
  currency: string;
  note: string | null;
  status: string;
  disbursement_attempts: number;
  failure_reason: string | null;
  created_at: string;
  collected_at: string | null;
  completed_at: string | null;
  sender?: UserLite | null;
  recipient?: UserLite | null;
  refunds?: RefundRow[];
  momo_operations?: MoMoOperation[];
}

export interface AuditRow {
  id: number;
  admin_id: number;
  action: string;
  target_type: string | null;
  target_id: number | null;
  data: unknown;
  ip_address: string | null;
  created_at: string;
  admin?: { id: number; name: string };
}

export interface Overview {
  currency: string;
  users: { total: number; active: number; suspended: number; new_30d: number };
  savings: { total_balance: number; accounts: number; libre: number; bloquee: number; deposits_30d: number; withdrawals_30d: number };
  transfers: {
    volume_30d: number;
    count_30d: number;
    success_rate_30d: number | null;
    fees_30d: number;
    daily: { day: string; count: number; volume: string | number }[];
  };
  alerts: { transfers_in_progress: number; refunds_pending: number; refunds_failed: number; momo_pending_over_10min: number };
  period?: "7d" | "30d" | "month";
  changes?: { volume: number | null; savings: number | null; fees: number | null };
  signups_7d?: { count: number; change: number | null };
  momo?: { success_rate: number | null; pending: number; target: number };
  savings_split?: { bloquee: number; libre: number; goal_reached: number; closed: number; bloquee_count?: number; libre_count?: number };
  feed?: {
    new_users_today: number;
    last_signup_at: string | null;
    pending_payments: number;
    refunds_done: number;
    last_admin_login: { name: string; last_login_at: string } | null;
  };
  activity?: { id: number; action: string; target_type: string | null; target_id: number | null; created_at: string; admin: { id: number; name: string } | null }[];
  admins_online?: { id: number; name: string; email: string; role: string; online: boolean }[];
}
