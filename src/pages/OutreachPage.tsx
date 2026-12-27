import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Info,
  LockKeyhole,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { Account, ActionPreviewResponse, DashboardResponse } from '../types';
import { api, ApiError } from '../lib/api';
import { formatINR, formatIST, formatPct, recommendedAction } from '../lib/format';
import { EmptyState, PersonaBadge, StatusPill } from '../components/Brand';

export function OutreachPage({
  data,
  onOpenAccount,
  onNotify,
}: {
  data: DashboardResponse;
  onOpenAccount: (account: Account) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'eligible' | 'hold'>('all');
  const [channelFilter, setChannelFilter] = useState('all');
  const [previews, setPreviews] = useState<Record<string, ActionPreviewResponse>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const policyMap = useMemo(
    () => new Map(data.policies.map((p) => [p.id, p])),
    [data.policies],
  );

  const eligibleCount = data.policies.filter((p) => p.allowed).length;
  const heldCount = data.policies.length - eligibleCount;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.accounts.filter((a) => {
      const policy = policyMap.get(a.id);
      if (statusFilter === 'eligible' && !policy?.allowed) return false;
      if (statusFilter === 'hold' && policy?.allowed !== false) return false;
      if (channelFilter !== 'all' && a.channel !== channelFilter) return false;
      if (q) {
        return [a.id, a.name, a.persona, a.channel].some((v) =>
          String(v).toLowerCase().includes(q),
        );
      }
      return true;
    });
  }, [data.accounts, policyMap, statusFilter, channelFilter, search]);

  async function generatePreview(accountId: string) {
    setBusyId(accountId);
    setErrors((prev) => ({ ...prev, [accountId]: '' }));
    try {
      const result = await api.previewAction(accountId);
      setPreviews((prev) => ({ ...prev, [accountId]: result }));
      onNotify(`Generated preview for ${accountId}. Preview only — no message sent.`);
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : (err as Error).message || 'Unable to generate outreach preview.';
      setErrors((prev) => ({ ...prev, [accountId]: message }));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">POLICY-GATED PREVIEW QUEUE</span>
          <h1>Outreach Management</h1>
          <p>
            Inspect recommended channels, policy validations, hold reasons and proposed message
            previews. Outreach is strictly preview-only.
          </p>
        </div>
        <div className="page-header__actions">
          <span className="chip">
            <Clock size={13} /> Asia/Kolkata (08:00–19:00 IST)
          </span>
        </div>
      </div>

      <div className="notice-bar notice-bar--amber">
        <Info size={15} />
        <span>
          <strong>Preview-only workspace:</strong> EquiCollect does not connect to any SMS, WhatsApp,
          email or calling provider. No messages are sent or delivered, and server policy checks
          cannot be bypassed.
        </span>
      </div>

      {/* Policy Summary Strip */}
      <section className="kpi-grid kpi-grid--four">
        <article className="kpi-card kpi-card--emerald">
          <div className="kpi-card__top">
            <span>Eligible for Preview</span>
            <span className="kpi-icon kpi-icon--emerald">
              <ShieldCheck size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{eligibleCount}</strong>
          <span className="kpi-card__meta">Passed all 5 server-side policy checks</span>
        </article>

        <article className="kpi-card kpi-card--amber">
          <div className="kpi-card__top">
            <span>On Hold / Blocked</span>
            <span className="kpi-icon kpi-icon--amber">
              <ShieldAlert size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{heldCount}</strong>
          <span className="kpi-card__meta">At least 1 guardrail check failed</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__top">
            <span>Consent Missing</span>
            <span className="kpi-icon">
              <LockKeyhole size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">
            {data.accounts.filter((a) => !a.consent).length}
          </strong>
          <span className="kpi-card__meta">Blocked until consent is recorded</span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__top">
            <span>Active Disputes</span>
            <span className="kpi-icon">
              <XCircle size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">
            {data.accounts.filter((a) => a.disputed).length}
          </strong>
          <span className="kpi-card__meta">Paused for human resolution</span>
        </article>
      </section>

      {/* Filters */}
      <div className="card">
        <div className="table-toolbar">
          <label className="search-box">
            <Search size={15} />
            <input
              type="search"
              aria-label="Search outreach queue"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search account ID, name, persona, channel…"
            />
          </label>
          <div className="filter-group">
            <div className="segmented-toggle" role="group" aria-label="Filter by eligibility">
              <button
                type="button"
                className={statusFilter === 'all' ? 'active' : ''}
                onClick={() => setStatusFilter('all')}
              >
                All ({data.accounts.length})
              </button>
              <button
                type="button"
                className={statusFilter === 'eligible' ? 'active' : ''}
                onClick={() => setStatusFilter('eligible')}
              >
                Eligible ({eligibleCount})
              </button>
              <button
                type="button"
                className={statusFilter === 'hold' ? 'active' : ''}
                onClick={() => setStatusFilter('hold')}
              >
                On Hold ({heldCount})
              </button>
            </div>
            <select
              aria-label="Filter by channel"
              className="select-control"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <option value="all">All channels</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="SMS">SMS</option>
              <option value="Phone">Phone</option>
            </select>
          </div>
        </div>
      </div>

      {/* Outreach Cards */}
      {filtered.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<MessageSquare size={26} />}
            title="No accounts match these filters"
            description="Try switching between Eligible and On Hold or clearing your search."
          />
        </div>
      ) : (
        <div className="outreach-cards-grid">
          {filtered.slice(0, 18).map((account) => {
            const policy = policyMap.get(account.id);
            const failed = policy?.checks.filter((c) => !c.passed) ?? [];
            const preview = previews[account.id];
            const errMsg = errors[account.id];
            const isBusy = busyId === account.id;

            return (
              <article className="card outreach-card" key={account.id}>
                <div className="outreach-card__top">
                  <div>
                    <div className="outreach-card__id-row">
                      <strong>{account.name}</strong>
                      <span className="chip chip--mono">{account.id}</span>
                    </div>
                    <p className="outreach-card__meta">
                      {formatINR(account.amount)} · {account.dpd}d overdue · {formatPct(account.probability)} cure prob.
                    </p>
                  </div>
                  <StatusPill
                    label={policy?.allowed ? 'Eligible' : 'On Hold'}
                    tone={policy?.allowed ? 'emerald' : 'rose'}
                  />
                </div>

                <div className="outreach-card__tags">
                  <PersonaBadge persona={account.persona} />
                  <span className="chip">Channel: {account.channel}</span>
                  <span className="chip">{recommendedAction(account, policy)}</span>
                </div>

                <div className="policy-pills">
                  {policy?.checks.map((chk) => (
                    <span
                      key={chk.key}
                      className={`policy-pill ${chk.passed ? 'policy-pill--pass' : 'policy-pill--fail'}`}
                      title={chk.label}
                    >
                      {chk.passed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {chk.key}
                    </span>
                  ))}
                </div>

                {!policy?.allowed && failed.length > 0 && (
                  <div className="hold-reasons">
                    <strong>Blocked reasons:</strong>{' '}
                    {failed.map((c) => c.label).join(' · ')}
                  </div>
                )}

                {preview ? (
                  <div className="message-bubble message-bubble--compact">
                    <span className="micro-label text-emerald">PREVIEW ONLY · NOT SENT</span>
                    <p>“{preview.message}”</p>
                    <small>Checked at {formatIST(preview.policy.evaluatedAt)} IST</small>
                  </div>
                ) : errMsg ? (
                  <div className="alert alert--rose">{errMsg}</div>
                ) : (
                  <div className="outreach-preview-box">
                    {policy?.allowed
                      ? 'Empathetic repayment support message ready for server-side preview.'
                      : 'Preview restricted until all 5 policy guardrails pass.'}
                  </div>
                )}

                <div className="outreach-card__actions">
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => onOpenAccount(account)}
                  >
                    Inspect Account <ArrowUpRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    disabled={!policy?.allowed || isBusy}
                    onClick={() => void generatePreview(account.id)}
                  >
                    <MessageSquare size={13} />
                    {isBusy ? 'Checking…' : preview ? 'Refresh Preview' : 'Preview Message'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {filtered.length > 18 && (
        <p className="muted-footnote">
          Showing first 18 of {filtered.length} matching accounts. Narrow your search or filter to inspect specific records.
        </p>
      )}
    </div>
  );
}
