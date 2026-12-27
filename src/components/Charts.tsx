import React from 'react';
import type { Account, ShapFactor } from '../types';
import { PERSONA_COLORS, formatFeatureLabel, formatFeatureValue, formatINR, formatPct } from '../lib/format';

export function AgingBarChart({
  aging,
}: {
  aging: { label: string; amount: number }[];
}) {
  const max = Math.max(...aging.map((a) => a.amount), 1);
  const barColors = ['#059669', '#2563eb', '#d97706', '#dc2626'];

  return (
    <div className="chart-bars">
      <div className="chart-bars__yaxis" aria-hidden="true">
        {[1, 0.75, 0.5, 0.25, 0].map((tick) => (
          <span key={tick}>{formatINR(max * tick, true)}</span>
        ))}
      </div>
      <div className="chart-bars__plot" role="img" aria-label="Outstanding balance by days past due">
        <div className="chart-bars__grid" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} />
          ))}
        </div>
        {aging.map((bucket, idx) => {
          const heightPct = bucket.amount > 0 ? Math.max(4, (bucket.amount / max) * 100) : 0;
          return (
            <div className="chart-bars__col" key={bucket.label}>
              <div className="chart-bars__track">
                <div
                  className="chart-bars__bar"
                  style={{ height: `${heightPct}%`, backgroundColor: barColors[idx % barColors.length] }}
                  title={`${bucket.label}: ${formatINR(bucket.amount)}`}
                >
                  <span className="chart-bars__tooltip">{formatINR(bucket.amount, true)}</span>
                </div>
              </div>
              <span className="chart-bars__xlabel">{bucket.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PersonaDonutChart({
  personas,
  total,
  onSelect,
}: {
  personas: { name: string; count: number }[];
  total: number;
  onSelect?: (persona: string) => void;
}) {
  const safeTotal = Math.max(total, 1);
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-layout">
      <div className="donut-figure">
        <svg viewBox="0 0 168 168" role="img" aria-label="Account distribution by recovery persona">
          <circle cx="84" cy="84" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="20" />
          {personas.map((item) => {
            const segmentLen = (item.count / safeTotal) * circumference;
            const dash = Math.max(0, segmentLen - (item.count > 0 ? 2.5 : 0));
            const currentOffset = offset;
            offset += segmentLen;
            return (
              <circle
                key={item.name}
                cx="84"
                cy="84"
                r={radius}
                fill="none"
                stroke={PERSONA_COLORS[item.name] ?? '#64748b'}
                strokeWidth="20"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-currentOffset}
                transform="rotate(-90 84 84)"
                className={onSelect ? 'donut-segment--interactive' : undefined}
                onClick={() => onSelect?.(item.name)}
              >
                <title>{`${item.name}: ${item.count} (${Math.round((item.count / safeTotal) * 100)}%)`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="donut-center">
          <strong>{total}</strong>
          <span>accounts</span>
        </div>
      </div>

      <div className="donut-legend">
        {personas.map((item) => {
          const share = Math.round((item.count / safeTotal) * 100);
          return (
            <button
              type="button"
              key={item.name}
              className="donut-legend__item"
              onClick={() => onSelect?.(item.name)}
              disabled={!onSelect}
            >
              <span
                className="donut-legend__swatch"
                style={{ backgroundColor: PERSONA_COLORS[item.name] ?? '#64748b' }}
              />
              <span className="donut-legend__name">{item.name}</span>
              <strong className="donut-legend__count">{item.count}</strong>
              <span className="donut-legend__pct">{share}%</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ProbabilityHistogram({ accounts }: { accounts: Account[] }) {
  const bins = Array.from({ length: 10 }, (_, idx) => {
    const min = idx * 0.1;
    const max = idx === 9 ? 1.01 : (idx + 1) * 0.1;
    const count = accounts.filter((a) => a.probability >= min && a.probability < max).length;
    return {
      label: `${idx * 10}–${(idx + 1) * 10}%`,
      short: `${idx * 10}`,
      count,
      tier: min >= 0.7 ? 'high' : min >= 0.35 ? 'mid' : 'low',
    };
  });
  const maxCount = Math.max(...bins.map((b) => b.count), 1);

  return (
    <div className="hist">
      <div className="hist__plot" role="img" aria-label="Distribution of 15-day cure probabilities">
        {bins.map((bin) => {
          const heightPct = bin.count > 0 ? Math.max(8, (bin.count / maxCount) * 100) : 0;
          return (
            <div className="hist__col" key={bin.label}>
              <div className="hist__bar-wrap">
                {bin.count > 0 && <span className="hist__value">{bin.count}</span>}
                <div
                  className={`hist__bar hist__bar--${bin.tier}`}
                  style={{ height: `${heightPct}%` }}
                  title={`${bin.label}: ${bin.count} account${bin.count === 1 ? '' : 's'}`}
                />
              </div>
              <span className="hist__label">{bin.short}</span>
            </div>
          );
        })}
      </div>
      <div className="hist__axis-caption">
        <span>Predicted 15-day cure probability decile (%)</span>
        <div className="hist__legend">
          <span>
            <i className="swatch swatch--low" /> Low (&lt;35%)
          </span>
          <span>
            <i className="swatch swatch--mid" /> Moderate (35–69%)
          </span>
          <span>
            <i className="swatch swatch--high" /> High (≥70%)
          </span>
        </div>
      </div>
    </div>
  );
}

export function ShapDivergingChart({
  factors,
  bias,
  probability,
}: {
  factors: ShapFactor[];
  bias: number;
  probability: number;
}) {
  const maxAbs = Math.max(...factors.map((f) => Math.abs(f.delta)), 0.05);
  const totalDelta = factors.reduce((sum, f) => sum + f.delta, 0);
  const predictedLogOdds = Math.log(Math.min(0.999999, Math.max(0.000001, probability)) / (1 - Math.min(0.999999, Math.max(0.000001, probability))));

  return (
    <div className="shap-chart">
      <div className="shap-summary-strip">
        <div>
          <span className="micro-label">BASE MARGIN (E[f(x)])</span>
          <strong>{bias >= 0 ? '+' : ''}{bias.toFixed(4)}</strong>
          <small>log-odds</small>
        </div>
        <div className="shap-summary-op" aria-hidden="true">+</div>
        <div>
          <span className="micro-label">SHOWN CONTRIBUTIONS</span>
          <strong className={totalDelta >= 0 ? 'text-emerald' : 'text-amber'}>
            {totalDelta >= 0 ? '+' : ''}{totalDelta.toFixed(4)}
          </strong>
          <small>log-odds</small>
        </div>
        <div className="shap-summary-op" aria-hidden="true">→</div>
        <div>
          <span className="micro-label">MODEL OUTPUT</span>
          <strong className="text-navy">{formatPct(probability, 1)}</strong>
          <small>log-odds {predictedLogOdds >= 0 ? '+' : ''}{predictedLogOdds.toFixed(3)}</small>
        </div>
      </div>

      <div className="shap-axis-header">
        <span className="shap-axis-header__feature">Financial feature</span>
        <div className="shap-axis-header__scale">
          <span className="text-rose">← Reduces cure log-odds</span>
          <span className="shap-zero-label">0.00</span>
          <span className="text-emerald">Supports cure log-odds →</span>
        </div>
        <span className="shap-axis-header__delta">Contribution</span>
      </div>

      <div className="shap-rows">
        {factors.map((factor) => {
          const isPositive = factor.delta >= 0;
          const widthPct = Math.min(100, (Math.abs(factor.delta) / maxAbs) * 100);
          return (
            <div className="shap-row" key={factor.feature}>
              <div className="shap-row__meta">
                <strong>{formatFeatureLabel(factor.feature)}</strong>
                <span title={String(factor.value)}>
                  {formatFeatureValue(factor.feature, factor.value)}
                </span>
              </div>
              <div className="shap-row__track" aria-hidden="true">
                <div className="shap-row__half shap-row__half--neg">
                  {!isPositive && (
                    <div
                      className="shap-row__bar shap-row__bar--neg"
                      style={{ width: `${Math.max(widthPct, 2)}%` }}
                    />
                  )}
                </div>
                <div className="shap-row__centerline" />
                <div className="shap-row__half shap-row__half--pos">
                  {isPositive && (
                    <div
                      className="shap-row__bar shap-row__bar--pos"
                      style={{ width: `${Math.max(widthPct, 2)}%` }}
                    />
                  )}
                </div>
              </div>
              <div className={`shap-row__delta ${isPositive ? 'text-emerald' : 'text-rose'}`}>
                {isPositive ? '+' : ''}
                {factor.delta.toFixed(4)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
