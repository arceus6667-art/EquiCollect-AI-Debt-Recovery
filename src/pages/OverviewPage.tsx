import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileText,
  HeartHandshake,
  Scale,
  ShieldAlert,
  Sparkles,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import type { Account, AuditEvent, DashboardResponse, PageId } from '../types';
import { exportAccountsCsv, formatINR, formatIST, formatPct } from '../lib/format';
import { PersonaBadge, StatusPill } from '../components/Brand';
import { AgingBarChart, PersonaDonutChart, ProbabilityHistogram } from '../components/Charts';

export function OverviewPage({
  data,
  auditEvents,
  privateMode,
  onNavigate,
  onOpenAccount,
  onFilterAccounts,
  onNotify,
}: {
  data: DashboardResponse;
  auditEvents: AuditEvent[];
  privateMode: boolean;
  onNavigate: (page: PageId) => void;
  onOpenAccount: (account: Account) => void;
  onFilterAccounts: (opts: { persona?: string; probability?: string; status?: string }) => void;
  onNotify: (msg: string) => void;
}) {
  const { accounts, summary, policies, model } = data;
  const policyMap = new Map(policies.map((p) => [p.id, p]));

  const selfCureAccounts = accounts.filter((a) => a.persona === 'Self-cure');
  const humanReviewAccounts = accounts.filter((a) => a.persona === 'Human review');
  const disputedAccounts = accounts.filter((a) => a.disputed);
  const attentionAccounts = accounts.filter((a) => {
    const policy = policyMap.get(a.id);
    return a.disputed || a.persona === 'Human review' || (policy && !policy.allowed);
  });
  const eligibleCount = policies.filter((p) => p.allowed).length;

  const highProb = accounts.filter((a) => a.probability >= 0.7);
  const midProb = accounts.filter((a) => a.probability >= 0.35 && a.probability < 0.7);
  const lowProb = accounts.filter((a) => a.probability < 0.35);

  const priorityQueue = [...accounts]
    .sort((a, b) => {
      const score = (x: Account) => (x.disputed ? 3 : 0) + (x.persona === 'Human review' ? 2 : 0) + (x.hardship ? 1 : 0) + x.dpd / 100;
      return score(b) - score(a);
    })
    .slice(0, 6);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">PORTFOLIO OVERVIEW</span>
          <h1>Recovery Intelligence Dashboard</h1>
          <p>
            Portfolio-level predictions from the original XGBoost model ({model.trees} trees, target:{' '}
            <code>{model.target}</code>) with server-side IST policy checks.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              exportAccountsCsv(accounts, policies);
              onNotify(`Exported ${accounts.length} accounts to CSV.`);
            }}
          >
            <Download size={15} />
            Export CSV
          </button>
          <button type="button" className="btn btn--primary" onClick={() => onNavigate('import-export')}>
            <Upload size={15} />
            Import / Export
          </button>
        </div>
      </div>

      {!privateMode && (
        <div className="notice-bar">
          <Sparkles size={15} />
          <span>
            Viewing <strong>{accounts.length} deterministic synthetic accounts</strong>. Predictions are
            illustrative model outputs using training baseline defaults — not measured real-world recovery outcomes.
          </span>
        </div>
      )}

      {/* KPI Row — 5 required cards */}
      <section className="kpi-grid kpi-grid--five" aria-label="Portfolio KPIs">
        <article className="kpi-card">
          <div className="kpi-card__top">
            <span>Total Accounts</span>
            <span className="kpi-icon">
              <Users size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{summary.accounts}</strong>
          <span className="kpi-card__meta">
            {eligibleCount} eligible for outreach preview
          </span>
        </article>

        <article className="kpi-card">
          <div className="kpi-card__top">
            <span>Total Outstanding</span>
            <span className="kpi-icon">
              <Wallet size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{formatINR(summary.totalOutstanding, true)}</strong>
          <span className="kpi-card__meta">
            {formatINR(summary.totalOutstanding)} exact total
          </span>
        </article>

        <article className="kpi-card kpi-card--blue">
          <div className="kpi-card__top">
            <span>Avg 15-Day Cure Prob.</span>
            <span className="kpi-icon kpi-icon--blue">
              <Activity size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{formatPct(summary.averageCure, 1)}</strong>
          <span className="kpi-card__meta">
            Weighted balance: {formatINR(summary.expectedRecovery, true)}
          </span>
        </article>

        <article className="kpi-card kpi-card--emerald">
          <div className="kpi-card__top">
            <span>Likely to Self-Cure</span>
            <span className="kpi-icon kpi-icon--emerald">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{selfCureAccounts.length}</strong>
          <span className="kpi-card__meta">
            {formatPct(selfCureAccounts.length / Math.max(accounts.length, 1))} of portfolio · Self-cure persona
          </span>
        </article>

        <article className="kpi-card kpi-card--amber">
          <div className="kpi-card__top">
            <span>Requiring Attention</span>
            <span className="kpi-icon kpi-icon--amber">
              <AlertTriangle size={16} />
            </span>
          </div>
          <strong className="kpi-card__value">{attentionAccounts.length}</strong>
          <span className="kpi-card__meta">
            {disputedAccounts.length} disputed · {humanReviewAccounts.length} human review
          </span>
        </article>
      </section>

      {/* Section A: Portfolio Overview */}
      <section className="grid-2" aria-label="Portfolio overview">
        <article className="card">
          <div className="card__header">
            <div>
              <h2>Portfolio Aging Distribution</h2>
              <p>Total outstanding balance segmented by days past due (INR)</p>
            </div>
            <span className="chip">{formatINR(summary.totalOutstanding, true)} total</span>
          </div>
          <div className="card__body">
            <AgingBarChart aging={summary.aging} />
          </div>
          <div className="card__footer-note">
            Calculated directly from current API records. No historical trend is implied.
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2>Recovery Persona Distribution</h2>
              <p>Click any persona segment to inspect matching accounts</p>
            </div>
            <span className="chip">{summary.personas.length} personas</span>
          </div>
          <div className="card__body">
            <PersonaDonutChart
              personas={summary.personas}
              total={summary.accounts}
              onSelect={(persona) => {
                onFilterAccounts({ persona });
              }}
            />
          </div>
          <div className="card__footer-note">
            Routing combines model cure probability with hardship, dispute, and engagement flags.
          </div>
        </article>
      </section>

      {/* Section B: AI Performance Visualization */}
      <section className="grid-2 grid-2--wide-left" aria-label="AI prediction distribution">
        <article className="card">
          <div className="card__header">
            <div>
              <h2>15-Day Cure Probability Distribution</h2>
              <p>Histogram of predicted cure probabilities across loaded accounts</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('ai-insights')}>
              Open AI Insights <ArrowRight size={14} />
            </button>
          </div>
          <div className="card__body">
            <ProbabilityHistogram accounts={accounts} />
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2>Probability Segments</h2>
              <p>Account count and outstanding exposure by tier</p>
            </div>
          </div>
          <div className="card__body segment-list">
            {[
              {
                label: 'High probability (≥70%)',
                items: highProb,
                tone: 'emerald',
                filter: 'high',
                desc: 'Strong predicted 15-day cure likelihood',
              },
              {
                label: 'Moderate probability (35–69%)',
                items: midProb,
                tone: 'blue',
                filter: 'medium',
                desc: 'Balanced signals; evaluate persona context',
              },
              {
                label: 'Low probability (<35%)',
                items: lowProb,
                tone: 'amber',
                filter: 'low',
                desc: 'Elevated risk; review hardship or support',
              },
            ].map((seg) => {
              const balance = seg.items.reduce((s, a) => s + a.amount, 0);
              const share = (seg.items.length / Math.max(accounts.length, 1)) * 100;
              return (
                <button
                  type="button"
                  key={seg.label}
                  className="segment-item"
                  onClick={() => onFilterAccounts({ probability: seg.filter })}
                >
                  <div className="segment-item__top">
                    <strong>{seg.label}</strong>
                    <span className={`text-${seg.tone}`}>
                      {seg.items.length} accts · {formatINR(balance, true)}
                    </span>
                  </div>
                  <div className="progress-track">
                    <span
                      className={`progress-fill progress-fill--${seg.tone}`}
                      style={{ width: `${share}%` }}
                    />
                  </div>
                  <small>{seg.desc}</small>
                </button>
              );
            })}
          </div>
        </article>
      </section>

      {/* Section C: Recovery Intelligence */}
      <section aria-label="Recovery intelligence">
        <div className="section-heading">
          <div>
            <h2>Recovery Intelligence</h2>
            <p>Actionable cohorts derived from live policy checks and account flags</p>
          </div>
        </div>
        <div className="intel-grid">
          <button
            type="button"
            className="intel-card"
            onClick={() => onFilterAccounts({ persona: 'Self-cure' })}
          >
            <div className="intel-card__head">
              <span className="kpi-icon kpi-icon--emerald">
                <CheckCircle2 size={16} />
              </span>
              <ArrowUpRight size={15} className="intel-card__arrow" />
            </div>
            <strong>{selfCureAccounts.length}</strong>
            <h3>Self-cure opportunities</h3>
            <p>
              {formatINR(selfCureAccounts.reduce((s, a) => s + a.amount, 0), true)} outstanding — avoid unnecessary calling pressure.
            </p>
          </button>

          <button
            type="button"
            className="intel-card"
            onClick={() => onFilterAccounts({ persona: 'Human review' })}
          >
            <div className="intel-card__head">
              <span className="kpi-icon kpi-icon--violet">
                <Scale size={16} />
              </span>
              <ArrowUpRight size={15} className="intel-card__arrow" />
            </div>
            <strong>{humanReviewAccounts.length}</strong>
            <h3>Requiring human review</h3>
            <p>Disputed records and high-DPD low-probability accounts paused for analyst review.</p>
          </button>

          <button
            type="button"
            className="intel-card"
            onClick={() => onFilterAccounts({ status: 'disputed' })}
          >
            <div className="intel-card__head">
              <span className="kpi-icon kpi-icon--rose">
                <ShieldAlert size={16} />
              </span>
              <ArrowUpRight size={15} className="intel-card__arrow" />
            </div>
            <strong>{disputedAccounts.length}</strong>
            <h3>Unresolved disputes</h3>
            <p>All automated recovery outreach previews are blocked until disputes clear.</p>
          </button>

          <button
            type="button"
            className="intel-card"
            onClick={() => onFilterAccounts({ status: 'hold' })}
          >
            <div className="intel-card__head">
              <span className="kpi-icon kpi-icon--amber">
                <HeartHandshake size={16} />
              </span>
              <ArrowUpRight size={15} className="intel-card__arrow" />
            </div>
            <strong>{policies.filter((p) => !p.allowed).length}</strong>
            <h3>Accounts on policy hold</h3>
            <p>Blocked right now by contact hours, consent, frequency, dispute, or review checks.</p>
          </button>
        </div>
      </section>

      {/* Section D: Priority Accounts + Recent Activity */}
      <section className="grid-2 grid-2--wide-left" aria-label="Accounts in focus and recent activity">
        <article className="card">
          <div className="card__header">
            <div>
              <h2>Accounts in Focus</h2>
              <p>Highest-priority records surfaced for immediate inspection</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('accounts')}>
              View all {accounts.length} <ArrowRight size={14} />
            </button>
          </div>
          <div className="table-wrap">
            <table className="data-table data-table--compact">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Outstanding</th>
                  <th>DPD</th>
                  <th>Cure Prob.</th>
                  <th>Persona</th>
                  <th>Policy</th>
                </tr>
              </thead>
              <tbody>
                {priorityQueue.map((account) => {
                  const policy = policyMap.get(account.id);
                  return (
                    <tr key={account.id} className="clickable-row" onClick={() => onOpenAccount(account)}>
                      <td>
                        <div className="acct-cell">
                          <strong>{account.id}</strong>
                          <span>{account.name}</span>
                        </div>
                      </td>
                      <td className="num-cell">{formatINR(account.amount)}</td>
                      <td className="num-cell">
                        <span className={account.dpd > 60 ? 'text-rose font-semibold' : ''}>
                          {account.dpd}d
                        </span>
                      </td>
                      <td className="num-cell">
                        <div className="prob-inline">
                          <span>{formatPct(account.probability)}</span>
                          <div className="mini-bar">
                            <span style={{ width: formatPct(account.probability) }} />
                          </div>
                        </div>
                      </td>
                      <td>
                        <PersonaBadge persona={account.persona} />
                      </td>
                      <td>
                        <StatusPill
                          label={policy?.allowed ? 'Eligible' : 'On hold'}
                          tone={policy?.allowed ? 'emerald' : 'amber'}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2>Recent Activity</h2>
              <p>{privateMode ? 'Persisted events from PostgreSQL' : 'Audit history status'}</p>
            </div>
            <button type="button" className="text-link" onClick={() => onNavigate('audit-logs')}>
              Audit logs <ArrowRight size={14} />
            </button>
          </div>
          <div className="card__body">
            {privateMode && auditEvents.length > 0 ? (
              <ul className="activity-list">
                {auditEvents.slice(0, 6).map((evt) => (
                  <li key={evt.id} className="activity-item">
                    <span className="activity-item__icon">
                      <FileText size={14} />
                    </span>
                    <div className="activity-item__copy">
                      <strong>{evt.event_type.replaceAll('_', ' ')}</strong>
                      <span>{evt.account_id ?? 'Workspace batch'}</span>
                    </div>
                    <time>{formatIST(evt.created_at)}</time>
                  </li>
                ))}
              </ul>
            ) : privateMode ? (
              <div className="inline-empty">
                <FileText size={24} />
                <p>No workspace events recorded yet. Imports, outreach previews, and repayment assessment requests will appear here.</p>
              </div>
            ) : (
              <div className="demo-activity-box">
                <div className="inline-empty">
                  <FileText size={24} />
                  <strong>Public demo activity is not persisted</strong>
                  <p>
                    Connect PostgreSQL and administrator credentials to enable persistent audit logs for
                    imports, outreach previews, and repayment plan requests.
                  </p>
                </div>
                <div className="demo-activity-summary">
                  <div>
                    <span>Plan requested status</span>
                    <strong>{accounts.filter((a) => a.status === 'Plan requested').length} accounts</strong>
                  </div>
                  <div>
                    <span>Hardship flagged</span>
                    <strong>{summary.hardship} accounts</strong>
                  </div>
                  <div>
                    <span>Preview-eligible now</span>
                    <strong>{eligibleCount} accounts</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}
