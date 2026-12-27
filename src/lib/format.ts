import type { Account, PolicyDecision, RepaymentPlan } from '../types';

export function formatINR(amount: number, compact = false, decimals?: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: decimals ?? (compact ? 1 : 0),
    minimumFractionDigits: decimals ?? 0,
    ...(compact ? { notation: 'compact' as const } : {}),
  }).format(amount);
}

export function formatINRPrecise(amount: number): string {
  return formatINR(amount, false, 2);
}

export function formatPct(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0%';
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatIST(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatFeatureLabel(key: string): string {
  const acronyms = new Set(['AMT', 'AVG', 'MAX', 'CNT', 'EXT', 'NUM', 'DAYS', 'REGION']);
  return key
    .split('_')
    .map((part) => {
      if (part === 'AMT') return 'Amount';
      if (part === 'CNT') return 'Count';
      if (part === 'EXT') return 'External';
      if (part === 'AVG') return 'Avg';
      if (part === 'MAX') return 'Max';
      if (part === 'NUM') return 'Number';
      if (acronyms.has(part)) return part.charAt(0) + part.slice(1).toLowerCase();
      return part.charAt(0) + part.slice(1).toLowerCase();
    })
    .join(' ');
}

export function formatFeatureValue(key: string, value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return 'Unknown (median imputed)';
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return 'Unknown';
  if (key.includes('RATIO')) return `${(value * 100).toFixed(1)}%`;
  if (key.startsWith('AMT_') || key.includes('OUTSTANDING') || key.includes('PAID_BY_DUE')) {
    return formatINR(value);
  }
  if (key === 'DAYS_BIRTH') {
    const years = Math.abs(Math.round(value / 365.25));
    return `${years} yrs (${value}d)`;
  }
  if (key === 'DAYS_EMPLOYED') {
    if (value > 0) return `Retired / N/A (${value})`;
    return `${Math.abs(value)} days (${(Math.abs(value) / 365).toFixed(1)} yrs)`;
  }
  if (key === 'DAYS_INSTALMENT') {
    return `${Math.abs(value)} days ago`;
  }
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(3);
}

export const PERSONA_ORDER = [
  'Self-cure',
  'Reminder friction',
  'Temporary hardship',
  'Human review',
  'Further assessment',
] as const;

export const PERSONA_COLORS: Record<string, string> = {
  'Self-cure': '#059669',
  'Reminder friction': '#2563eb',
  'Temporary hardship': '#d97706',
  'Human review': '#7c3aed',
  'Further assessment': '#64748b',
};

export function personaTone(persona: string): 'emerald' | 'blue' | 'amber' | 'violet' | 'slate' {
  switch (persona) {
    case 'Self-cure':
      return 'emerald';
    case 'Reminder friction':
      return 'blue';
    case 'Temporary hardship':
      return 'amber';
    case 'Human review':
      return 'violet';
    default:
      return 'slate';
  }
}

export function recommendedAction(account: Account, policy?: PolicyDecision): string {
  if (account.disputed) return 'Hold — resolve dispute';
  if (account.persona === 'Human review') return 'Assign human reviewer';
  if (account.hardship) return 'Offer hardship assessment';
  if (policy && !policy.allowed) return 'Hold — policy check failed';
  if (account.persona === 'Self-cure') return 'Light-touch reminder';
  if (account.persona === 'Reminder friction') return 'Adjust channel / timing';
  return 'Manual outreach preview';
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const trimmed = str.trimStart();
  const neutralized = ['=', '+', '-', '@', '\t', '\r'].includes(trimmed[0] ?? '') ? `'${str}` : str;
  return `"${neutralized.replaceAll('"', '""')}"`;
}

export function exportAccountsCsv(accounts: Account[], policies: PolicyDecision[], filename = 'equicollect-portfolio.csv'): void {
  const policyMap = new Map(policies.map((p) => [p.id, p]));
  const headers = [
    'Account ID',
    'Borrower Name',
    'Outstanding INR',
    'Days Past Due',
    'Cure Probability',
    'Recovery Persona',
    'Recommended Action',
    'Channel',
    'Policy Status',
    'Consent',
    'Disputed',
    'Hardship',
    'Account Status',
  ];
  const rows = accounts.map((a) => {
    const policy = policyMap.get(a.id);
    return [
      a.id,
      a.name,
      a.amount,
      a.dpd,
      a.probability.toFixed(4),
      a.persona,
      recommendedAction(a, policy),
      a.channel,
      policy ? (policy.allowed ? 'Eligible' : 'On hold') : 'Unknown',
      a.consent ? 'Yes' : 'No',
      a.disputed ? 'Yes' : 'No',
      a.hardship ? 'Yes' : 'No',
      a.status,
    ];
  });
  const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
  downloadFile(csv, filename, 'text/csv;charset=utf-8');
}

export interface ScheduleRow {
  month: number;
  amount: number;
  remainingBalance: number;
  isFinal: boolean;
}

export function buildScheduleRows(plan: RepaymentPlan): ScheduleRow[] {
  const totalPaise = Math.round(plan.total * 100);
  const installmentPaise = Math.round(plan.installment * 100);
  const lastPaise = Math.round(plan.lastInstallment * 100);
  const rows: ScheduleRow[] = [];
  let remaining = totalPaise;

  for (let m = 1; m <= plan.months; m++) {
    const isFinal = m === plan.months;
    const payPaise = isFinal ? lastPaise : installmentPaise;
    remaining = Math.max(0, remaining - payPaise);
    rows.push({
      month: m,
      amount: payPaise / 100,
      remainingBalance: remaining / 100,
      isFinal,
    });
  }
  return rows;
}
