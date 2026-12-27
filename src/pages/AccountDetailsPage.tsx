import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  HeartHandshake,
  Info,
  LockKeyhole,
  MessageSquare,
  ReceiptIndianRupee,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  Account,
  ActionPreviewResponse,
  ExplainResponse,
  PolicyDecision,
} from '../types';
import { api, ApiError } from '../lib/api';
import {
  formatFeatureLabel,
  formatFeatureValue,
  formatINR,
  formatIST,
  formatPct,
  recommendedAction,
} from '../lib/format';
import { ErrorState, LoadingState, PersonaBadge, StatusPill } from '../components/Brand';
import { ShapDivergingChart } from '../components/Charts';

export function AccountDetailsPage({
  account,
  onBack,
  onOpenPlans,
  onOpenBorrower,
  onNotify,
}: {
  account: Account;
  onBack: () => void;
  onOpenPlans: (accountId: string) => void;
  onOpenBorrower: (accountId: string) => void;
  onNotify: (msg: string) => void;
}) {
  const [explain, setExplain] = useState<ExplainResponse | null>(null);
  const [policy, setPolicy] = useState<PolicyDecision | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAllFactors, setShowAllFactors] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewResult, setPreviewResult] = useState<ActionPreviewResponse | null>(null);
  const [previewError, setPreviewError] = useState('');

  async function loadDetails() {
    setLoading(true);
    setError('');
    setPreviewResult(null);
    setPreviewError('');
    try {
      const [exp, pol] = await Promise.all([
        api.explainAccount(account.id),
        api.policyAccount(account.id),
      ]);
      setExplain(exp);
      setPolicy(pol);
    } catch (err) {
      setError((err as Error).message || 'Could not load account explanation and policy checks.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDetails();
  }, [account.id]);

  async function handlePreviewOutreach() {
    setPreviewBusy(true);
    setPreviewError('');
    setPreviewResult(null);
    try {
      const result = await api.previewAction(account.id);
      setPreviewResult(result);
      setPolicy(result.policy);
      onNotify(result.note || 'Outreach preview generated. No message was sent.');
    } catch (err) {
      if (err instanceof ApiError && err.policy) {
        setPolicy(err.policy);
      }
      setPreviewError((err as Error).message || 'Outreach preview blocked by policy.');
    } finally {
      setPreviewBusy(false);
    }
  }

  const displayedFactors = explain
    ? showAllFactors
      ? explain.allFactors.filter((f) => Math.abs(f.delta) > 0.0001)
      : explain.factors
    : [];

  const positiveFactors = explain
    ? explain.allFactors.filter((f) => f.delta > 0.0001).sort((a, b) => b.delta - a.delta).slice(0, 4)
    : [];
  const negativeFactors = explain
    ? explain.allFactors.filter((f) => f.delta < -0.0001).sort((a, b) => a.delta - b.delta).slice(0, 4)
    : [];

  const failedChecks = policy?.checks.filter((c) => !c.passed) ?? [];
  const probTone = account.probability >= 0.7 ? 'emerald' : account.probability >= 0.35 ? 'blue' : 'amber';

  const featureEntries = Object.entries(account.features ?? {});
  const coreKeys = [
    'AMT_INSTALMENT',
    'OUTSTANDING_AT_DUE_DATE',
    'PAID_BY_DUE_DATE',
    'PAYMENT_RATIO_AT_DUE_DATE',
    'AVG_HISTORICAL_PAYMENT_RATIO',
    'AVG_HISTORICAL_OUTSTANDING',
    'MAX_HISTORICAL_OUTSTANDING',
    'PREVIOUS_INSTALMENT_COUNT',
    'PAYMENT_RATIO_VOLATILITY',
    'AMT_INCOME_TOTAL',
    'AMT_CREDIT',
    'DAYS_INSTALMENT',
    'DAYS_EMPLOYED',
    'EXT_SOURCE_1',
    'EXT_SOURCE_2',
    'EXT_SOURCE_3',
  ];
  const coreFeatures = coreKeys
    .filter((k) => account.features && k in account.features)
    .map((k) => [k, account.features![k]] as const);

  return (
    <div className="page-stack">
      <div className="detail-nav-bar">
        <button type="button" className="btn btn--secondary btn--sm" onClick={onBack}>
          <ArrowLeft size={14} />
          Back to Accounts
        </button>
        <div className="detail-nav-bar__actions">
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => onOpenPlans(account.id)}>
            <ReceiptIndianRupee size={14} />
            Repayment Plans
          </button>
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => onOpenBorrower(account.id)}>
            <HeartHandshake size={14} />
            Borrower Preview
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => void loadDetails()} aria-label="Refresh account details">
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* Account Header Card */}
      <section className="card account-hero">
        <div className="account-hero__identity">
          <div className="account-hero__title-row">
            <h1>{account.name}</h1>
            <span className="chip chip--mono">{account.id}</span>
            <PersonaBadge persona={account.persona} />
            <StatusPill
              label={account.synthetic ? 'Synthetic Demo' : 'Private Record'}
              tone={account.synthetic ? 'slate' : 'blue'}
            />
          </div>
          <p className="account-hero__sub">
            Preferred channel: <strong>{account.channel}</strong> · Status: <strong>{account.status}</strong> ·
            Last activity: <strong>{account.lastActivity}</strong> · Contacts today:{' '}
            <strong>{account.contactsToday}</strong>
          </p>
        </div>

        <div className="account-hero__metrics">
          <div>
            <span className="micro-label">OUTSTANDING BALANCE</span>
            <strong>{formatINR(account.amount)}</strong>
          </div>
          <div>
            <span className="micro-label">DAYS PAST DUE</span>
            <strong className={account.dpd > 60 ? 'text-rose' : ''}>{account.dpd} days</strong>
          </div>
          <div>
            <span className="micro-label">15-DAY CURE PROBABILITY</span>
            <strong className={`text-${probTone}`}>{formatPct(account.probability, 1)}</strong>
          </div>
          <div>
            <span className="micro-label">RECOMMENDED ACTION</span>
            <strong className="metric-text">{recommendedAction(account, policy ?? undefined)}</strong>
          </div>
        </div>

        <div className="account-flags">
          <StatusPill
            label={account.consent ? 'Channel consent recorded' : 'No consent recorded'}
            tone={account.consent ? 'emerald' : 'rose'}
          />
          <StatusPill
            label={account.disputed ? 'Unresolved dispute' : 'No active dispute'}
            tone={account.disputed ? 'rose' : 'slate'}
          />
          <StatusPill
            label={account.hardship ? 'Hardship indicator' : 'No hardship flag'}
            tone={account.hardship ? 'amber' : 'slate'}
          />
          {account.reminderDelivered !== undefined && (
            <StatusPill
              label={
                account.reminderDelivered
                  ? account.reminderEngaged
                    ? 'Reminder engaged'
                    : 'Reminder delivered · unengaged'
                  : 'No reminder delivered'
              }
              tone={account.reminderEngaged ? 'emerald' : account.reminderDelivered ? 'amber' : 'slate'}
            />
          )}
        </div>
      </section>

      {loading ? (
        <LoadingState
          title="Computing exact TreeSHAP explanations…"
          description="Calling /api/accounts/:id/explain and /api/accounts/:id/policy on the server."
        />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadDetails()} />
      ) : (
        <>
          {/* AI EXPLAINABILITY — MAJOR HIGHLIGHT */}
          {explain && (
            <section className="card shap-panel" aria-label="TreeSHAP model explanation">
              <div className="card__header">
                <div>
                  <div className="eyebrow eyebrow--emerald">
                    <Sparkles size={12} /> EXACT PATH-DEPENDENT TREESHAP
                  </div>
                  <h2>Why the model predicts {formatPct(explain.probability, 1)} cure probability</h2>
                  <p>{explain.description}</p>
                </div>
                <div className="card__header-actions">
                  <div className="segmented-toggle" role="group" aria-label="Contribution view toggle">
                    <button
                      type="button"
                      className={!showAllFactors ? 'active' : ''}
                      onClick={() => setShowAllFactors(false)}
                    >
                      Top {explain.factors.length}
                    </button>
                    <button
                      type="button"
                      className={showAllFactors ? 'active' : ''}
                      onClick={() => setShowAllFactors(true)}
                    >
                      All non-zero ({explain.allFactors.filter((f) => Math.abs(f.delta) > 0.0001).length})
                    </button>
                  </div>
                </div>
              </div>

              <div className="card__body">
                <ShapDivergingChart
                  factors={displayedFactors}
                  bias={explain.bias}
                  probability={explain.probability}
                />

                <div className="shap-split-summary">
                  <div className="shap-mini-card shap-mini-card--pos">
                    <h3>
                      <CheckCircle2 size={15} /> Top positive contributions
                    </h3>
                    <ul>
                      {positiveFactors.length ? (
                        positiveFactors.map((f) => (
                          <li key={f.feature}>
                            <span>{formatFeatureLabel(f.feature)}</span>
                            <strong className="text-emerald">+{f.delta.toFixed(4)}</strong>
                          </li>
                        ))
                      ) : (
                        <li className="muted-text">No notable positive log-odds contributors.</li>
                      )}
                    </ul>
                  </div>

                  <div className="shap-mini-card shap-mini-card--neg">
                    <h3>
                      <AlertTriangle size={15} /> Top negative contributions
                    </h3>
                    <ul>
                      {negativeFactors.length ? (
                        negativeFactors.map((f) => (
                          <li key={f.feature}>
                            <span>{formatFeatureLabel(f.feature)}</span>
                            <strong className="text-rose">{f.delta.toFixed(4)}</strong>
                          </li>
                        ))
                      ) : (
                        <li className="muted-text">No notable negative log-odds contributors.</li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="disclaimer-box">
                  <Info size={16} />
                  <div>
                    <strong>Non-causal association notice:</strong> {explain.inputSource}. TreeSHAP values are
                    computed server-side directly from the original trained XGBoost model in{' '}
                    <strong>log-odds space</strong> and aggregated by original feature. They describe how the
                    model arrived at its estimate — <em>they are not causal effects</em>, and predictions are
                    not judgments of borrower willingness or creditworthiness.
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* OUTREACH POLICY + PREVIEW */}
          <section className="grid-2 grid-2--wide-left">
            <article className="card">
              <div className="card__header">
                <div>
                  <h2>Outreach Policy Validation</h2>
                  <p>
                    Five server-side checks evaluated in <strong>{policy?.timezone ?? 'Asia/Kolkata'}</strong>{' '}
                    (Policy v{policy?.policyVersion ?? '1.0'})
                  </p>
                </div>
                {policy && (
                  <StatusPill
                    label={policy.allowed ? 'Permitted (Preview Only)' : 'Blocked / On Hold'}
                    tone={policy.allowed ? 'emerald' : 'rose'}
                  />
                )}
              </div>

              <div className="card__body">
                {policy && (
                  <>
                    <div className={`policy-verdict ${policy.allowed ? 'policy-verdict--pass' : 'policy-verdict--hold'}`}>
                      {policy.allowed ? <ShieldCheck size={20} /> : <ShieldAlert size={20} />}
                      <div>
                        <strong>
                          {policy.allowed
                            ? 'All 5 policy checks passed — communication preview is permitted.'
                            : `Outreach blocked: ${failedChecks.length} policy check${failedChecks.length === 1 ? '' : 's'} failed.`}
                        </strong>
                        <p>
                          {policy.allowed
                            ? `Proposed channel: ${account.channel}. Generating a preview does not send any real call, SMS, or WhatsApp message.`
                            : `Reasons: ${failedChecks.map((c) => c.label).join(' · ')}. Server policy checks cannot be bypassed.`}
                        </p>
                      </div>
                    </div>

                    <ul className="check-list">
                      {policy.checks.map((check) => (
                        <li key={check.key} className={`check-item ${check.passed ? 'check-item--pass' : 'check-item--fail'}`}>
                          <span className="check-item__icon">
                            {check.passed ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
                          </span>
                          <div className="check-item__copy">
                            <strong>{check.label}</strong>
                            <span>
                              {check.key === 'hours' && 'Permitted window: 08:00 inclusive to 19:00 exclusive IST.'}
                              {check.key === 'consent' && (account.consent ? 'Consent flag recorded on account.' : 'Missing recorded consent for outreach channel.')}
                              {check.key === 'frequency' && `Recorded contacts today: ${account.contactsToday} (limit < 2).`}
                              {check.key === 'dispute' && (account.disputed ? 'Unresolved dispute pauses outreach.' : 'No unresolved disputes recorded.')}
                              {check.key === 'review' && (account.persona === 'Human review' ? 'Assigned to Human review persona — analyst action required.' : `Persona "${account.persona}" does not require mandatory hold.`)}
                            </span>
                          </div>
                          <StatusPill label={check.passed ? 'Pass' : 'Hold'} tone={check.passed ? 'emerald' : 'rose'} />
                        </li>
                      ))}
                    </ul>

                    <div className="policy-meta-row">
                      <span>Evaluated: {formatIST(policy.evaluatedAt)} IST</span>
                      <span>{policy.note}</span>
                    </div>
                  </>
                )}
              </div>
            </article>

            <article className="card">
              <div className="card__header">
                <div>
                  <h2>Communication Preview</h2>
                  <p>Preview-only message check · No provider connected</p>
                </div>
                <span className="chip">Channel: {account.channel}</span>
              </div>
              <div className="card__body preview-panel">
                <div className="preview-summary">
                  <div>
                    <span className="micro-label">RECOMMENDED ACTION</span>
                    <strong>{recommendedAction(account, policy ?? undefined)}</strong>
                  </div>
                  <div>
                    <span className="micro-label">PROPOSED CHANNEL</span>
                    <strong>{account.channel}</strong>
                  </div>
                </div>

                {previewResult ? (
                  <div className="message-bubble">
                    <span className="micro-label text-emerald">SERVER-GENERATED PREVIEW · NOT SENT</span>
                    <p>“{previewResult.message}”</p>
                    <small>{previewResult.note}</small>
                  </div>
                ) : previewError ? (
                  <div className="alert alert--rose" role="alert">
                    <LockKeyhole size={15} />
                    <span>{previewError}</span>
                  </div>
                ) : policy?.allowed ? (
                  <div className="preview-placeholder">
                    <MessageSquare size={20} />
                    <p>
                      Click below to request a policy-verified communication preview from{' '}
                      <code>POST /api/accounts/{account.id}/action</code>. No message or call will be dispatched.
                    </p>
                  </div>
                ) : (
                  <div className="preview-blocked-box">
                    <LockKeyhole size={20} />
                    <strong>Preview disabled by server policy</strong>
                    <p>
                      Resolve the failed policy checks before an outreach preview can be generated for this account.
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn--primary btn--full"
                  disabled={!policy?.allowed || previewBusy}
                  onClick={() => void handlePreviewOutreach()}
                >
                  <MessageSquare size={15} />
                  {previewBusy
                    ? 'Generating preview…'
                    : policy?.allowed
                      ? 'Generate Outreach Preview (No Send)'
                      : 'Outreach Blocked by Policy'}
                </button>

                <p className="micro-disclaimer">
                  Preview only — EquiCollect has no live SMS, WhatsApp, email, or calling integration.
                </p>
              </div>
            </article>
          </section>

          {/* FINANCIAL FEATURES TABLE */}
          {featureEntries.length > 0 && (
            <section className="card">
              <div className="card__header">
                <div>
                  <h2>Key Financial Features</h2>
                  <p>
                    {account.synthetic
                      ? 'Synthetic account inputs combined with original training baseline defaults.'
                      : 'Imported model input features stored with this private account.'}
                  </p>
                </div>
                <span className="chip">{coreFeatures.length} key inputs shown</span>
              </div>
              <div className="feature-grid">
                {coreFeatures.map(([key, value]) => (
                  <div className="feature-cell" key={key}>
                    <span className="feature-cell__label">{formatFeatureLabel(key)}</span>
                    <strong className="feature-cell__value">{formatFeatureValue(key, value)}</strong>
                    <code className="feature-cell__key">{key}</code>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
