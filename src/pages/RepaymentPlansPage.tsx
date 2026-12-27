import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Info,
  ReceiptIndianRupee,
} from 'lucide-react';
import type { Account, PlanRequestResponse, RepaymentPlan } from '../types';
import { api } from '../lib/api';
import { buildScheduleRows, formatINR, formatINRPrecise } from '../lib/format';
import { EmptyState, ErrorState, LoadingState, PersonaBadge, StatusPill } from '../components/Brand';

export function RepaymentPlansPage({
  accounts,
  initialAccountId,
  privateMode,
  onNotify,
}: {
  accounts: Account[];
  initialAccountId?: string;
  privateMode: boolean;
  onNotify: (msg: string) => void;
}) {
  const [accountId, setAccountId] = useState(
    initialAccountId || accounts.find((a) => a.hardship)?.id || accounts[0]?.id || '',
  );
  const [plans, setPlans] = useState<RepaymentPlan[]>([]);
  const [note, setNote] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('plan-6');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PlanRequestResponse | null>(null);

  useEffect(() => {
    if (initialAccountId && accounts.some((a) => a.id === initialAccountId)) {
      setAccountId(initialAccountId);
    }
  }, [initialAccountId, accounts]);

  useEffect(() => {
    if (!accountId) return;
    let active = true;
    setLoading(true);
    setError('');
    setResult(null);
    api
      .plansAccount(accountId)
      .then((res) => {
        if (!active) return;
        setPlans(res.plans);
        setNote(res.note);
        if (!res.plans.some((p) => p.id === selectedPlanId) && res.plans[0]) {
          setSelectedPlanId(res.plans[0].id);
        }
      })
      .catch((err) => {
        if (active) setError((err as Error).message || 'Could not load repayment schedules.');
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
  const scheduleRows = selectedPlan ? buildScheduleRows(selectedPlan) : [];
  const reconciledPaise = selectedPlan
    ? Math.round((selectedPlan.installment * (selectedPlan.months - 1) + selectedPlan.lastInstallment) * 100)
    : 0;
  const expectedPaise = account ? Math.round(account.amount * 100) : 0;
  const isReconciled = selectedPlan ? reconciledPaise === expectedPaise : false;

  async function handleRequestAssessment() {
    if (!account || !selectedPlan) return;
    setBusy(true);
    setError('');
    try {
      const res = await api.requestPlan(account.id, selectedPlan.id);
      setResult(res);
      onNotify(res.note ?? `${res.status} (${selectedPlan.months}-month plan for ${account.id}).`);
    } catch (err) {
      setError((err as Error).message || 'Unable to submit repayment assessment request.');
    } finally {
      setBusy(false);
    }
  }

  if (!accounts.length) {
    return (
      <div className="card">
        <EmptyState
          icon={<ReceiptIndianRupee size={28} />}
          title="No accounts available"
          description="Import accounts in your private workspace to inspect illustrative repayment schedules."
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">ILLUSTRATIVE RESTRUCTURING CALCULATOR</span>
          <h1>Repayment Plans</h1>
          <p>
            Review 3-, 6-, and 9-month interest-free schedules with exact paise-level rounding
            reconciliation via <code>GET /api/accounts/:id/plans</code>.
          </p>
        </div>
        <select
          aria-label="Select account for repayment plans"
          className="select-control"
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.id} · {a.name} ({formatINR(a.amount)})
            </option>
          ))}
        </select>
      </div>

      <div className="notice-bar">
        <Info size={15} />
        <span>
          <strong>Assessment required:</strong>{' '}
          {note || 'Schedules are illustrative only and require lender assessment. No automatic restructuring or payment collection occurs.'}
        </span>
      </div>

      {account && (
        <section className="card plan-account-strip">
          <div>
            <span className="micro-label">SELECTED ACCOUNT</span>
            <div className="plan-account-strip__title">
              <strong>{account.name}</strong>
              <span className="chip chip--mono">{account.id}</span>
              <PersonaBadge persona={account.persona} />
            </div>
          </div>
          <div className="plan-account-strip__stats">
            <div>
              <span className="micro-label">OUTSTANDING</span>
              <strong>{formatINRPrecise(account.amount)}</strong>
            </div>
            <div>
              <span className="micro-label">DAYS OVERDUE</span>
              <strong>{account.dpd} days</strong>
            </div>
            <div>
              <span className="micro-label">ASSESSMENT STATUS</span>
              <StatusPill
                label={result?.status ?? account.status}
                tone={result ? (result.persisted ? 'blue' : 'amber') : 'slate'}
              />
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <LoadingState title="Calculating reconciled schedules…" description="Fetching exact paise-level plans from the backend API." />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <>
          <section className="plan-cards-grid" role="radiogroup" aria-label="Repayment term options">
            {plans.map((plan) => {
              const selected = plan.id === selectedPlan?.id;
              return (
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  key={plan.id}
                  className={`plan-option ${selected ? 'plan-option--selected' : ''}`}
                  onClick={() => {
                    setSelectedPlanId(plan.id);
                    setResult(null);
                  }}
                >
                  <div className="plan-option__top">
                    <span className="plan-option__term">{plan.months}-Month Schedule</span>
                    <span className={`radio-dot ${selected ? 'radio-dot--checked' : ''}`}>
                      {selected && <Check size={12} />}
                    </span>
                  </div>
                  <strong className="plan-option__amount">{formatINRPrecise(plan.installment)}</strong>
                  <span className="plan-option__per">per month (0% illustrative interest)</span>
                  <div className="plan-option__details">
                    <div>
                      <span>Final instalment</span>
                      <strong>{formatINRPrecise(plan.lastInstallment)}</strong>
                    </div>
                    <div>
                      <span>Total repayment</span>
                      <strong>{formatINRPrecise(plan.total)}</strong>
                    </div>
                    <div>
                      <span>Status</span>
                      <span>{plan.status}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </section>

          {selectedPlan && (
            <section className="grid-2 grid-2--wide-left">
              <article className="card">
                <div className="card__header">
                  <div>
                    <h2>Detailed {selectedPlan.months}-Month Instalment Schedule</h2>
                    <p>
                      Equal instalments rounded down to the nearest paise; remainder reconciled on the final instalment.
                    </p>
                  </div>
                  <StatusPill
                    label={isReconciled ? 'Paise-reconciled' : 'Check rounding'}
                    tone={isReconciled ? 'emerald' : 'amber'}
                  />
                </div>
                <div className="table-wrap">
                  <table className="data-table data-table--compact">
                    <thead>
                      <tr>
                        <th>Instalment</th>
                        <th>Scheduled Amount</th>
                        <th>Remaining Balance</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleRows.map((row) => (
                        <tr key={row.month}>
                          <td className="font-semibold">Month {row.month} of {selectedPlan.months}</td>
                          <td className="num-cell font-semibold">{formatINRPrecise(row.amount)}</td>
                          <td className="num-cell">{formatINRPrecise(row.remainingBalance)}</td>
                          <td>
                            {row.isFinal ? (
                              <span className="chip">Final · includes rounding remainder</span>
                            ) : (
                              <span className="muted-text">Standard equal instalment</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>

              <article className="card">
                <div className="card__header">
                  <div>
                    <h2>Assessment Request</h2>
                    <p>{privateMode ? 'Saved to private PostgreSQL audit log' : 'Demo preview mode'}</p>
                  </div>
                </div>
                <div className="card__body request-summary">
                  <div className="kv-list">
                    <div>
                      <span>Account</span>
                      <strong>{account?.id}</strong>
                    </div>
                    <div>
                      <span>Selected term</span>
                      <strong>{selectedPlan.months} months</strong>
                    </div>
                    <div>
                      <span>Regular instalment</span>
                      <strong>{formatINRPrecise(selectedPlan.installment)}</strong>
                    </div>
                    <div>
                      <span>Final instalment</span>
                      <strong>{formatINRPrecise(selectedPlan.lastInstallment)}</strong>
                    </div>
                    <div>
                      <span>Total repayment</span>
                      <strong>{formatINRPrecise(selectedPlan.total)}</strong>
                    </div>
                    <div>
                      <span>Reconciliation check</span>
                      <strong className="text-emerald">
                        {formatINRPrecise(reconciledPaise / 100)} exact
                      </strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn--primary btn--full"
                    disabled={busy || Boolean(result)}
                    onClick={() => void handleRequestAssessment()}
                  >
                    {result ? (
                      <>
                        <CheckCircle2 size={16} />
                        {result.persisted ? 'Request Saved for Assessment' : 'Demo Preview Complete'}
                      </>
                    ) : busy ? (
                      'Submitting…'
                    ) : (
                      <>
                        Request Plan Assessment <ArrowRight size={15} />
                      </>
                    )}
                  </button>

                  {result && (
                    <div className={`alert ${result.persisted ? 'alert--emerald' : 'alert--amber'}`}>
                      <CheckCircle2 size={16} />
                      <div>
                        <strong>{result.status}</strong>
                        <p>
                          {result.note ??
                            'Recorded for administrator assessment. No loan terms have changed automatically.'}
                        </p>
                      </div>
                    </div>
                  )}

                  <p className="micro-disclaimer">
                    No automatic restructuring or payment collection is performed. Every plan change requires formal lender approval.
                  </p>
                </div>
              </article>
            </section>
          )}
        </>
      )}
    </div>
  );
}
