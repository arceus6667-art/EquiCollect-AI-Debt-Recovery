export type RecoveryPersona =
  | 'Self-cure'
  | 'Reminder friction'
  | 'Temporary hardship'
  | 'Human review'
  | 'Further assessment';

export type AccountFeatures = Record<string, number | string | null>;

export interface Account {
  id: string;
  name: string;
  email?: string;
  amount: number;
  dpd: number;
  probability: number;
  persona: RecoveryPersona | string;
  consent: boolean;
  disputed: boolean;
  hardship: boolean;
  reminderDelivered?: boolean;
  reminderEngaged?: boolean;
  contactsToday: number;
  channel: 'WhatsApp' | 'SMS' | 'Phone' | string;
  status: string;
  lastActivity: string;
  synthetic: boolean;
  features?: AccountFeatures;
}

export interface PolicyCheck {
  key: 'hours' | 'consent' | 'frequency' | 'dispute' | 'review' | string;
  label: string;
  passed: boolean;
}

export interface PolicyDecision {
  id?: string;
  allowed: boolean;
  checks: PolicyCheck[];
  timezone: string;
  evaluatedAt: string;
  policyVersion: string;
  note: string;
}

export interface PortfolioSummary {
  totalOutstanding: number;
  accounts: number;
  expectedRecovery: number;
  averageCure: number;
  hardship: number;
  review: number;
  personas: { name: string; count: number }[];
  aging: { label: string; amount: number }[];
}

export interface ModelMeta {
  source: string;
  target: string;
  trees: number;
  explanation: string;
}

export interface DashboardResponse {
  accounts: Account[];
  summary: PortfolioSummary;
  mode: 'demo' | 'private';
  model: ModelMeta;
  policies: PolicyDecision[];
}

export interface HealthResponse {
  ok: boolean;
  model: string;
  target: string;
}

export interface SessionResponse {
  privateWorkspace: boolean;
  authenticated: boolean;
  mode: 'demo' | 'private';
}

export interface ShapFactor {
  feature: string;
  label: string;
  value: number | string;
  delta: number;
}

export interface ExplainResponse {
  probability: number;
  method: string;
  bias: number;
  description: string;
  factors: ShapFactor[];
  allFactors: ShapFactor[];
  inputSource: string;
}

export interface ActionPreviewResponse {
  sent: boolean;
  preview: boolean;
  message: string;
  note: string;
  policy: PolicyDecision;
}

export interface RepaymentPlan {
  id: string;
  months: number;
  installment: number;
  lastInstallment: number;
  total: number;
  interest: number;
  status: string;
}

export interface PlansResponse {
  plans: RepaymentPlan[];
  note: string;
}

export interface PlanRequestResponse {
  persisted: boolean;
  status: string;
  plan: RepaymentPlan;
  note?: string;
}

export interface AuditEvent {
  id: number;
  account_id: string | null;
  event_type: string;
  detail: Record<string, unknown>;
  created_at: string;
}

export interface AuditResponse {
  events: AuditEvent[];
  demo?: boolean;
}

export interface ModelSchema {
  numeric: string[];
  categorical: string[];
  medians: number[];
  indicators: number[];
  means: number[];
  scales: number[];
  categories: string[][];
  categorical_fill: string;
  sparse_output: boolean;
  feature_names: string[];
  source_commit: string;
  target: string;
  versions: Record<string, string>;
}

export interface ImportResponse {
  imported: number;
}

export type PageId =
  | 'overview'
  | 'accounts'
  | 'account-details'
  | 'ai-insights'
  | 'outreach'
  | 'repayment-plans'
  | 'borrower'
  | 'import-export'
  | 'audit-logs'
  | 'settings';
