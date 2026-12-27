import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  HeartHandshake,
  Info,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { Account, DashboardResponse, ExplainResponse } from '../types';
import { api } from '../lib/api';
import { PERSONA_COLORS, formatINR, formatPct } from '../lib/format';
import { ErrorState, PersonaBadge } from '../components/Brand';
import { PersonaDonutChart, ProbabilityHistogram, ShapDivergingChart } from '../components/Charts';

export function AiInsightsPage({
  data,
  onOpenAccount,
  onFilterAccounts,
}: {
  data: DashboardResponse;
  onOpenAccount: (account: Account) => void;
  onFilterAccounts: (opts: { persona?: string; probability?: string; status?: string }) => void;
}) {
  const { accounts, summary, model } = data;
  const [selectedId, setSelectedId] = useState(
    accounts.find((a) => a.hardship)?.id ?? accounts[0]?.id ?? '',
  );
  const [explain, setExplain] = useState<ExplainResponse | null>(null);
  const [loadingExplain, setLoadingExplain] = useState(false);
  const [explainError, setExplainError] = useState('');

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    setLoadingExplain(true);
    setExplainError('');
    api
      .explainAccount(selectedId)
      .then((res) => {
        if (active) setExplain(res);
      })
      .catch((err) => {
        if (active) setExplainError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoadingExplain(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const personaBreakdown = useMemo(() => {
    return summary.personas.map((p) => {
      const items = accounts.filter((a) => a.persona === p.name);
      const balance = items.reduce((s, a) => s + a.amount, 0);
      const avgProb = items.length ? items.reduce((s, a) => s + a.probability, 0) / items.length : 0;
      const avgDpd = items.length ? items.reduce((s, a) => s + a.dpd, 0) / items.length : 0;
      return { ...p, balance, avgProb, avgDpd };
    });
  }, [accounts, summary.personas]);

  const selfCure = accounts.filter((a) => a.persona === 'Self-cure');
  const humanReview = accounts.filter((a) => a.persona === 'Human review');
  const hardship = accounts.filter((a) => a.hardship);
  const selectedAccount = accounts.find((a) => a.id === selectedId);

  const high = accounts.filter((a) => a.probability >= 0.7);
  const medium = accounts.filter((a) => a.probability >= 0.35 && a.probability < 0.7);
  const low = accounts.filter((a) => a.probability < 0.35);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">MODEL ANALYTICS & EXPLAINABILITY</span>
          <h1>AI Insights</h1>
          <p>
            Inspect portfolio-level cure probability segmentation, persona economics, hardship
            indicators, and exact path-dependent TreeSHAP explanations from the live XGBoost model.
          </p>
        </div>
        <span className="chip chip--mono">
          <Cpu size={13} /> {model.trees} trees · {model.explanation}
        </span>
      </div>

      <div className="disclaimer-box disclaimer-box--subtle">
        <Info size={16} />
        <div>
          <strong>Interpretive boundary:</strong> Model outputs estimate{' '}
          <code>{model.target}</code> probability from historical patterns. They are{' '}
          <strong>not guaranteed recovery outcomes</strong>. The upstream model includes sensitive
          demographic features — assess fairness, lawful purpose, calibration and suitability before
          any real-world deployment.
        </div>
      </div>

      {/* Model Pipeline Overview */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Scoring & Explanation Pipeline</h2>
            <p>Preserved original trained artifacts — zero retraining or frontend scoring substitutes</p>
          </div>
          <span className="chip chip--mono">Commit {model.source.slice(0, 10)}</span>
        </div>
        <div className="card__body">
          <div className="pipeline-strip">
            <div className="pipeline-step">
              <span className="pipeline-step__num">01</span>
              <strong>33 Input Features</strong>
              <small>25 numeric + 8 categorical</small>
            </div>
            <ArrowRight size={16} className="pipeline-arrow" />
            <div className="pipeline-step">
              <span className="pipeline-step__num">02</span>
              <strong>Saved Preprocessor</strong>
              <small>Imputation, scaling & OHE</small>
            </div>
            <ArrowRight size={16} className="pipeline-arrow" />
            <div className="pipeline-step">
              <span className="pipeline-step__num">03</span>
              <strong>XGBoost Ensemble</strong>
              <small>{model.trees} learned decision trees</small>
            </div>
            <ArrowRight size={16} className="pipeline-arrow" />
            <div className="pipeline-step pipeline-step--accent">
              <span className="pipeline-step__num">04</span>
              <strong>Exact TreeSHAP</strong>
              <small>Log-odds feature attributions</small>
            </div>
          </div>
        </div>
      </section>

      {/* Segmentation Charts */}
      <section className="grid-2">
        <article className="card">
          <div className="card__header">
            <div>
              <h2>Recovery Persona Distribution</h2>
              <p>Click a segment to filter Accounts by persona</p>
            </div>
          </div>
          <div className="card__body">
            <PersonaDonutChart
              personas={summary.personas}
              total={summary.accounts}
              onSelect={(p) => onFilterAccounts({ persona: p })}
            />
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2>Cure Probability Segmentation</h2>
              <p>Account distribution across 10% prediction deciles</p>
            </div>
          </div>
          <div className="card__body">
            <ProbabilityHistogram accounts={accounts} />
            <div className="tier-mini-grid">
              {[
                { label: 'High (≥70%)', items: high, tone: 'emerald', key: 'high' },
                { label: 'Moderate (35–69%)', items: medium, tone: 'blue', key: 'medium' },
                { label: 'Low (<35%)', items: low, tone: 'amber', key: 'low' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.key}
                  className="tier-mini-card"
                  onClick={() => onFilterAccounts({ probability: t.key })}
                >
                  <span className={`text-${t.tone}`}>{t.label}</span>
                  <strong>{t.items.length} accts</strong>
                  <small>{formatINR(t.items.reduce((s, a) => s + a.amount, 0), true)}</small>
                </button>
              ))}
            </div>
          </div>
        </article>
      </section>

      {/* Persona Economics Table */}
      <section className="card">
        <div className="card__header">
          <div>
            <h2>Persona-Level Prediction Insights</h2>
            <p>Aggregate balance, average cure probability, and average days past due per cohort</p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Persona</th>
                <th>Accounts</th>
                <th>Portfolio Share</th>
                <th>Total Outstanding</th>
                <th>Avg. Cure Prob.</th>
                <th>Avg. DPD</th>
                <th className="col-action">Explore</th>
              </tr>
            </thead>
            <tbody>
              {personaBreakdown.map((row) => (
                <tr
                  key={row.name}
                  className="clickable-row"
                  onClick={() => onFilterAccounts({ persona: row.name })}
                >
                  <td>
                    <div className="persona-row-name">
                      <span
                        className="color-dot"
                        style={{ backgroundColor: PERSONA_COLORS[row.name] ?? '#64748b' }}
                      />
                      <strong>{row.name}</strong>
                    </div>
                  </td>
                  <td className="num-cell font-semibold">{row.count}</td>
                  <td className="num-cell">
                    {formatPct(row.count / Math.max(summary.accounts, 1), 1)}
                  </td>
                  <td className="num-cell font-semibold">{formatINR(row.balance)}</td>
                  <td className="num-cell">{formatPct(row.avgProb, 1)}</td>
                  <td className="num-cell">{Math.round(row.avgDpd)} days</td>
                  <td className="col-action">
                    <ArrowUpRight size={15} className="muted-icon" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Opportunity & Risk Lists */}
      <section className="grid-3">
        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <CheckCircle2 size={16} className="text-emerald" /> Self-Cure Opportunities
              </h2>
              <p>{selfCure.length} accounts predicted ≥70% likely to cure</p>
            </div>
          </div>
          <div className="card__body compact-list">
            {selfCure.slice(0, 5).map((a) => (
              <button type="button" key={a.id} className="compact-list__item" onClick={() => onOpenAccount(a)}>
                <div>
                  <strong>{a.name}</strong>
                  <span>{a.id} · {formatINR(a.amount)}</span>
                </div>
                <span className="text-emerald font-semibold">{formatPct(a.probability)}</span>
              </button>
            ))}
            {selfCure.length === 0 && <p className="muted-text">No accounts currently in Self-cure.</p>}
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <Scale size={16} className="text-violet" /> Human Review Queue
              </h2>
              <p>{humanReview.length} accounts requiring manual review</p>
            </div>
          </div>
          <div className="card__body compact-list">
            {humanReview.slice(0, 5).map((a) => (
              <button type="button" key={a.id} className="compact-list__item" onClick={() => onOpenAccount(a)}>
                <div>
                  <strong>{a.name}</strong>
                  <span>{a.id} · {a.disputed ? 'Disputed' : `${a.dpd}d overdue`}</span>
                </div>
                <span className="text-violet font-semibold">{formatPct(a.probability)}</span>
              </button>
            ))}
            {humanReview.length === 0 && <p className="muted-text">No accounts require human review.</p>}
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <HeartHandshake size={16} className="text-amber" /> Hardship Indicators
              </h2>
              <p>{hardship.length} accounts flagged for support assessment</p>
            </div>
          </div>
          <div className="card__body compact-list">
            {hardship.slice(0, 5).map((a) => (
              <button type="button" key={a.id} className="compact-list__item" onClick={() => onOpenAccount(a)}>
                <div>
                  <strong>{a.name}</strong>
                  <span>{a.id} · {formatINR(a.amount)}</span>
                </div>
                <span className="text-amber font-semibold">{a.dpd}d</span>
              </button>
            ))}
            {hardship.length === 0 && <p className="muted-text">No hardship indicators flagged.</p>}
          </div>
        </article>
      </section>

      {/* Interactive Explainability Explorer */}
      <section className="card">
        <div className="card__header">
          <div>
            <div className="eyebrow eyebrow--emerald">
              <Sparkles size={12} /> INTERACTIVE TREESHAP EXPLORER
            </div>
            <h2>Inspect Feature Contributions by Account</h2>
            <p>Select any account to pull its exact server-side TreeSHAP attribution chart.</p>
          </div>
          <div className="card__header-actions">
            <select
              aria-label="Select account for TreeSHAP explanation"
              className="select-control"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} · {a.name} ({formatPct(a.probability)})
                </option>
              ))}
            </select>
            {selectedAccount && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => onOpenAccount(selectedAccount)}
              >
                Full Details <ArrowUpRight size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="card__body">
          {selectedAccount && (
            <div className="explorer-meta">
              <PersonaBadge persona={selectedAccount.persona} />
              <span>Balance: <strong>{formatINR(selectedAccount.amount)}</strong></span>
              <span>DPD: <strong>{selectedAccount.dpd} days</strong></span>
              {selectedAccount.disputed && (
                <span className="text-rose font-semibold">
                  <AlertTriangle size={13} /> Disputed
                </span>
              )}
            </div>
          )}
          {loadingExplain ? (
            <div className="inline-loading">Loading exact TreeSHAP contributions from API…</div>
          ) : explainError ? (
            <ErrorState message={explainError} />
          ) : explain ? (
            <ShapDivergingChart
              factors={explain.factors}
              bias={explain.bias}
              probability={explain.probability}
            />
          ) : null}
        </div>
      </section>
    </div>
  );
}
