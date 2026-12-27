import type {
  ActionPreviewResponse,
  AuditResponse,
  DashboardResponse,
  ExplainResponse,
  HealthResponse,
  ImportResponse,
  ModelSchema,
  PlanRequestResponse,
  PlansResponse,
  PolicyDecision,
  SessionResponse,
} from '../types';

export class ApiError extends Error {
  status: number;
  policy?: PolicyDecision;

  constructor(message: string, status: number, policy?: PolicyDecision) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.policy = policy;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, body?: unknown, skipUnauthorizedCallback = false): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: body === undefined ? { Accept: 'application/json' } : { 'Content-Type': 'application/json', Accept: 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  let payload: Record<string, unknown> = {};
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = {};
  }

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
      unauthorizedHandler();
    }
    const message = typeof payload.error === 'string' ? payload.error : `Request failed (${response.status})`;
    const policy = payload.policy as PolicyDecision | undefined;
    throw new ApiError(message, response.status, policy);
  }

  return payload as T;
}

export const api = {
  health: () => request<HealthResponse>('health', undefined, true),
  session: () => request<SessionResponse>('session', undefined, true),
  login: (email: string, password: string) => request<{ ok: boolean }>('login', { email, password }, true),
  logout: () => request<{ ok: boolean }>('logout', {}, true),
  dashboard: () => request<DashboardResponse>('dashboard'),
  schema: () => request<ModelSchema>('schema'),
  importAccounts: (accounts: unknown[]) => request<ImportResponse>('import', { accounts }),
  explainAccount: (id: string) => request<ExplainResponse>(`accounts/${encodeURIComponent(id)}/explain`),
  policyAccount: (id: string) => request<PolicyDecision>(`accounts/${encodeURIComponent(id)}/policy`),
  previewAction: (id: string) => request<ActionPreviewResponse>(`accounts/${encodeURIComponent(id)}/action`, {}),
  plansAccount: (id: string) => request<PlansResponse>(`accounts/${encodeURIComponent(id)}/plans`),
  requestPlan: (id: string, planId: string) =>
    request<PlanRequestResponse>(`accounts/${encodeURIComponent(id)}/plan-request`, { planId }),
  audit: () => request<AuditResponse>('audit'),
};
