import React from 'react';
import {
  Cpu,
  ExternalLink,
  LockKeyhole,
  LogOut,
  MessageSquareWarning,
  ShieldCheck,
  Server,
} from 'lucide-react';
import type { DashboardResponse, HealthResponse } from '../types';
import { StatusPill } from '../components/Brand';

export function SettingsPage({
  data,
  health,
  healthError,
  privateMode,
  onLogout,
}: {
  data: DashboardResponse;
  health: HealthResponse | null;
  healthError: boolean;
  privateMode: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">CONFIGURATION & SYSTEM STATUS</span>
          <h1>Settings</h1>
          <p>
            Workspace mode, live API health, original XGBoost model provenance, policy engine
            summary and security boundaries.
          </p>
        </div>
        {privateMode && (
          <button type="button" className="btn btn--secondary" onClick={onLogout}>
            <LogOut size={15} />
            Sign Out
          </button>
        )}
      </div>

      <section className="grid-2">
        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <Server size={16} /> Workspace & API Health
              </h2>
              <p>Live status from <code>GET /api/health</code> and <code>GET /api/session</code></p>
            </div>
            <StatusPill
              label={healthError ? 'Offline' : health?.ok ? 'Connected' : 'Checking'}
              tone={healthError ? 'rose' : health?.ok ? 'emerald' : 'slate'}
            />
          </div>
          <div className="card__body kv-list">
            <div>
              <span>Workspace Mode</span>
              <strong>{privateMode ? 'Private · Authenticated' : 'Public · Synthetic Demo'}</strong>
            </div>
            <div>
              <span>Data Storage</span>
              <strong>{privateMode ? 'PostgreSQL (TLS required)' : 'Read-only synthetic records (48)'}</strong>
            </div>
            <div>
              <span>API Health</span>
              <strong className={healthError ? 'text-rose' : 'text-emerald'}>
                {healthError ? 'Unreachable' : health?.ok ? 'Healthy (200 OK)' : 'Pending'}
              </strong>
            </div>
            <div>
              <span>Session Mechanism</span>
              <strong>Signed, expiring HttpOnly cookie</strong>
            </div>
            <div>
              <span>Outreach Delivery</span>
              <strong>Preview only (no provider connected)</strong>
            </div>
            <div>
              <span>Payment Processing</span>
              <strong>Disabled (no gateway connected)</strong>
            </div>
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <Cpu size={16} /> Model Provenance
              </h2>
              <p>Preserved original trained artifacts — zero retraining</p>
            </div>
            <StatusPill label="Verified" tone="emerald" />
          </div>
          <div className="card__body kv-list">
            <div>
              <span>Architecture</span>
              <strong>XGBoost ({data.model.trees} decision trees)</strong>
            </div>
            <div>
              <span>Prediction Target</span>
              <code>{health?.target ?? data.model.target}</code>
            </div>
            <div>
              <span>Explainability</span>
              <strong>{data.model.explanation} (log-odds)</strong>
            </div>
            <div>
              <span>Source Commit</span>
              <code>{data.model.source.slice(0, 16)}</code>
            </div>
            <div>
              <span>Runtime Execution</span>
              <strong>Node.js serverless (portable bundle)</strong>
            </div>
          </div>
          <div className="card__footer-note">
            <a
              href="https://github.com/AaliyanShaikh/EquiCollect"
              target="_blank"
              rel="noreferrer"
              className="text-link"
            >
              Original model repository <ExternalLink size={13} />
            </a>
          </div>
        </article>
      </section>

      <section className="grid-2">
        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <ShieldCheck size={16} /> Policy Engine (v1.0)
              </h2>
              <p>Five mandatory checks enforced server-side before outreach preview</p>
            </div>
          </div>
          <div className="card__body kv-list">
            <div>
              <span>Contact Hours</span>
              <strong>08:00 inclusive – 19:00 exclusive IST</strong>
            </div>
            <div>
              <span>Channel Consent</span>
              <strong>Explicit consent flag required</strong>
            </div>
            <div>
              <span>Daily Contact Cap</span>
              <strong>Fewer than 2 recorded contacts/day</strong>
            </div>
            <div>
              <span>Dispute Protection</span>
              <strong>Active disputes pause outreach</strong>
            </div>
            <div>
              <span>Human Oversight</span>
              <strong>Human review persona held automatically</strong>
            </div>
          </div>
        </article>

        <article className="card">
          <div className="card__header">
            <div>
              <h2 className="title-with-icon">
                <MessageSquareWarning size={16} /> External Support Chatbot Boundary
              </h2>
              <p>Preserved Noupe widget security configuration</p>
            </div>
            <StatusPill
              label={data.mode === 'demo' ? 'Active (Demo Only)' : 'Disabled (Private)'}
              tone={data.mode === 'demo' ? 'blue' : 'emerald'}
            />
          </div>
          <div className="card__body stack-sm">
            <p className="body-text">
              The externally hosted Noupe support widget is mounted <strong>only in the public synthetic demo</strong>.
              It is never mounted in the authenticated private workspace.
            </p>
            <ul className="bullet-list">
              <li>No account API integration or private database access.</li>
              <li>Cannot approve repayment plans or modify loan terms.</li>
              <li>Messages are processed by the external provider; never enter personal, loan, or payment information.</li>
              <li>Kept strictly separate from the Borrower Experience guided answers.</li>
            </ul>
          </div>
        </article>
      </section>

      <section className="card">
        <div className="card__header">
          <div>
            <h2 className="title-with-icon">
              <LockKeyhole size={16} /> Private Workspace Deployment
            </h2>
            <p>Single-administrator PostgreSQL setup guide</p>
          </div>
        </div>
        <div className="card__body stack-sm">
          <p className="body-text">
            Apply <code>migrations/001_workspace.sql</code> to a TLS-enabled PostgreSQL database and configure all four
            environment variables in Vercel:
          </p>
          <div className="env-grid">
            <code>DATABASE_URL</code>
            <code>SESSION_SECRET (≥32 chars)</code>
            <code>ADMIN_EMAIL</code>
            <code>ADMIN_PASSWORD</code>
          </div>
          <p className="muted-footnote">
            If any variable is missing, the deployment safely stays in read-only synthetic demo mode.
            This release supports one administrator and one isolated workspace per deployment.
          </p>
          <div>
            <a
              href="https://github.com/arceus6667-art/EquiCollect-AI-Debt-Recovery#private-workspace"
              target="_blank"
              rel="noreferrer"
              className="btn btn--secondary btn--sm"
            >
              Read Full Setup Guide <ExternalLink size={14} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
