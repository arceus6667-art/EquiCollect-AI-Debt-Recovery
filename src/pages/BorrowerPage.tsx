import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  HeartHandshake,
  HelpCircle,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import type { Account, PlanRequestResponse, RepaymentPlan } from '../types';
import { api } from '../lib/api';
import { buildScheduleRows, formatINR, formatINRPrecise } from '../lib/format';
import { EmptyState, StatusPill } from '../components/Brand';

const GUIDED_QA = [
  {
    q: 'I’m facing temporary hardship',
    a: 'You can explore the 3-, 6-, or 9-month illustrative schedules here and submit an assessment request. Your lender will review your circumstances before any change is approved. Exploring options carries no obligation.',
  },
  {
    q: 'Will requesting a plan change my loan terms?',
    a: 'No. Viewing a schedule or requesting an assessment never automatically changes your loan terms, interest rate, or credit status. Any new repayment arrangement requires explicit lender approval.',
  },
  {
    q: 'How is the monthly payment calculated?',
    a: 'Your outstanding balance is divided equally across the selected number of months and rounded down to the nearest paise. Any rounding remainder is included in the final instalment so the total matches your exact balance. No extra interest is added in these illustrations.',
  },
  {
    q: 'What if I disagree with the balance shown?',
    a: 'Please contact your lender using the official contact channels listed on your loan agreement to request an account statement and raise a dispute. Do not submit payment details here — this application does not collect payments.',
  },
  {
    q: 'Is my information safe?',
    a: 'This view is an internal preview inside the main workspace, not a live public customer portal. Do not share personal, loan, or payment details in any external support chat widget.',
  },
];

export function BorrowerPage({
  accounts,
  initialAccountId,
  privateMode,
  onBackToWorkspace,
  onNotify,
}: {
  accounts: Account[];
  initialAccountId?: string;
  privateMode: boolean;
  onBackToWorkspace: () => void;
  onNotify: (msg: string) => void;
}) {
  const [accountId, setAccountId] = useState(
    initialAccountId || accounts.find((a) => a.hardship)?.id || accounts[0]?.id || '',
  );
  const [plans, setPlans] = useState<RepaymentPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('plan-6');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PlanRequestResponse | null>(null);
  const [activeQaIndex, setActiveQaIndex] = useState<number>(0);

  useEffect(() => {
    if (initialAccountId && accounts.some((a) => a.id === initialAccountId)) {
      setAccountId(initialAccountId);
    }
  }, [initialAccountId, accounts]);

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    setLoading(true);
    setResult(null);
    api
      .plansAccount(accountId)
      .then((res) => {
        if (!active) return;
        setPlans(res.plans);
      })
      .catch((err) => {
        if (active) onNotify((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accountId]);

  const account = accounts.find((a) => a.id === accountId);
  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];
  const rows = selectedPlan ? buildScheduleRows(selectedPlan) : [];

  async function submitRequest() {
    if (!account || !selectedPlan) return;
    setBusy(true);
    try {
      const res = await api.requestPlan(account.id, selectedPlan.id);
      setResult(res);
      onNotify(res.note ?? res.status);
    } catch (err) {
      onNotify((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!account) {
    return (
      <div className="card">
        <EmptyState
          icon={<HeartHandshake size={28} />}
          title="No account available for preview"
          description="Import an account in your private workspace to preview the borrower experience."
        />
      </div>
    );
  }

  const firstName = account.name.split(' ')[0];

  return (
    <div className="page-stack borrower-page">
      <div className="borrower-banner">
        <div className="borrower-banner__left">
          <LockKeyhole size={14} />
          <span>
            <strong>{privateMode ? 'Admin Preview' : 'Demo Preview'}:</strong> Viewing the borrower
            experience inside the main EquiCollect workspace — not an independently authenticated customer portal.
          </span>
        </div>
        <div className="borrower-banner__right">
          <select
            aria-label="Choose borrower account to preview"
            className="select-control select-control--sm"
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
          >
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.id}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn--secondary btn--sm" onClick={onBackToWorkspace}>
            <ArrowLeft size={14} />
            Back to Workspace
          </button>
        </div>
      </div>

      <div className="borrower-grid">
        <div className="borrower-main">
          {/* Calm Greeting & Balance Summary */}
          <section className="card borrower-welcome">
            <div className="borrower-welcome__eyebrow">
              <HeartHandshake size={16} />
              <span>Repayment Support Preview</span>
            </div>
            <h1>Hello, {firstName}. Let’s take this one step at a time.</h1>
            <p>
              Unexpected situations happen. Below is a clear summary of your balance and
              illustrative repayment options you can ask your lender to review — with no pressure
              and no automatic changes.
            </p>

            <div className="borrower-summary-card">
              <div>
                <span className="micro-label">CURRENT OUTSTANDING BALANCE</span>
                <strong>{formatINRPrecise(account.amount)}</strong>
                <small>
                  Account {account.id} · {account.synthetic ? 'Synthetic demo record' : 'Private record'}
                </small>
              </div>
              <div className="borrower-summary-card__meta">
                <StatusPill label={`${account.dpd} days past due`} tone={account.dpd > 60 ? 'amber' : 'slate'} />
                <StatusPill
                  label={result?.status ?? (account.disputed ? 'Dispute open' : account.status)}
                  tone={result ? 'emerald' : account.disputed ? 'rose' : 'blue'}
                />
              </div>
            </div>
          </section>

          {/* Schedule Options */}
          <section className="card borrower-plans-section">
            <div className="card__header">
              <div>
                <h2>Explore flexible monthly options</h2>
                <p>Illustrative interest-free schedules requiring lender assessment and approval.</p>
              </div>
            </div>
            <div className="card__body">
              {loading ? (
                <div className="inline-loading">Preparing your repayment options…</div>
              ) : (
                <>
                  <div className="borrower-plan-options" role="radiogroup" aria-label="Choose repayment duration">
                    {plans.map((p) => {
                      const active = selectedPlan?.id === p.id;
                      return (
                        <button
                          type="button"
                          key={p.id}
                          role="radio"
                          aria-checked={active}
                          className={`borrower-plan-tile ${active ? 'borrower-plan-tile--active' : ''}`}
                          onClick={() => {
                            setSelectedPlanId(p.id);
                            setResult(null);
                          }}
                        >
                          <div className="borrower-plan-tile__head">
                            <strong>{p.months} months</strong>
                            <span className={`radio-dot ${active ? 'radio-dot--checked' : ''}`}>
                              {active && <Check size={12} />}
                            </span>
                          </div>
                          <span className="borrower-plan-tile__amt">{formatINRPrecise(p.installment)}</span>
                          <small>estimated per month</small>
                          <span className="borrower-plan-tile__final">
                            Final payment: {formatINRPrecise(p.lastInstallment)}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {selectedPlan && (
                    <div className="borrower-breakdown">
                      <h3>Monthly payment breakdown ({selectedPlan.months} months)</h3>
                      <div className="table-wrap">
                        <table className="data-table data-table--compact">
                          <thead>
                            <tr>
                              <th>Payment</th>
                              <th>Amount</th>
                              <th>Remaining balance</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rows.map((row) => (
                              <tr key={row.month}>
                                <td>
                                  Month {row.month} {row.isFinal && <span className="muted-text">(final)</span>}
                                </td>
                                <td className="font-semibold">{formatINRPrecise(row.amount)}</td>
                                <td>{formatINRPrecise(row.remainingBalance)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <p className="borrower-breakdown__total">
                        Total repayable: <strong>{formatINR(account.amount, false, 2)}</strong> · Interest in illustration: <strong>₹0.00</strong>
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    className="btn btn--primary btn--lg btn--full"
                    disabled={busy || Boolean(result) || !plans.length}
                    onClick={() => void submitRequest()}
                  >
                    {result ? (
                      <>
                        <CheckCircle2 size={17} />
                        {result.persisted ? 'Assessment request submitted' : 'Demo preview complete'}
                      </>
                    ) : busy ? (
                      'Submitting request…'
                    ) : (
                      <>
                        Request assessment for this schedule <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  {result && (
                    <div className={`alert ${result.persisted ? 'alert--emerald' : 'alert--blue'}`} role="status">
                      <CheckCircle2 size={16} />
                      <div>
                        <strong>{result.status}</strong>
                        <p>
                          {result.note ??
                            (account.synthetic
                              ? 'This is a demo preview — no request was sent to a lender.'
                              : 'Saved for administrator review. Your loan terms remain unchanged until approved.')}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </div>

        {/* Guided Answers Sidebar (separate from external Noupe chatbot) */}
        <aside className="card guided-panel" aria-label="Guided answers">
          <div className="guided-panel__header">
            <span className="kpi-icon kpi-icon--blue">
              <HelpCircle size={18} />
            </span>
            <div>
              <h2>Guided Answers</h2>
              <p>Approved information only</p>
            </div>
          </div>

          <div className="guided-answer-box" role="region" aria-live="polite">
            <strong>{GUIDED_QA[activeQaIndex].q}</strong>
            <p>{GUIDED_QA[activeQaIndex].a}</p>
            <small>Pre-approved static guidance · separate from external support chat</small>
          </div>

          <div className="guided-questions">
            {GUIDED_QA.map((item, idx) => (
              <button
                type="button"
                key={item.q}
                className={`guided-q-btn ${activeQaIndex === idx ? 'guided-q-btn--active' : ''}`}
                onClick={() => setActiveQaIndex(idx)}
              >
                <span>{item.q}</span>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>

          <div className="guided-panel__footer">
            <ShieldCheck size={16} className="text-emerald" />
            <p>
              {privateMode
                ? 'External support chat is disabled in the authenticated private workspace.'
                : 'Any external Noupe chat bubble in this public demo is separate, has no access to account records, and cannot approve plans. Never enter personal or payment details into chat.'}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
