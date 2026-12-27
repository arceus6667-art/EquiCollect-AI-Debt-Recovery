import React, { useMemo, useState } from 'react';
import {
  FileText,
  LockKeyhole,
  RefreshCw,
  Search,
} from 'lucide-react';
import type { AuditEvent } from '../types';
import { formatIST } from '../lib/format';
import { EmptyState, StatusPill } from '../components/Brand';

function eventTone(eventType: string): 'emerald' | 'blue' | 'amber' | 'slate' {
  if (eventType === 'accounts_imported') return 'emerald';
  if (eventType === 'plan_assessment_requested') return 'blue';
  if (eventType === 'outreach_preview') return 'amber';
  return 'slate';
}

function summarizeDetail(detail: Record<string, unknown>): string {
  if (!detail || typeof detail !== 'object') return '—';
  if (typeof detail.count === 'number') return `Imported ${detail.count} account(s)`;
  if (typeof detail.channel === 'string') {
    return `Channel: ${detail.channel}${detail.policyVersion ? ` · Policy v${String(detail.policyVersion)}` : ''}`;
  }
  if (detail.plan && typeof detail.plan === 'object') {
    const plan = detail.plan as Record<string, unknown>;
    return `${String(plan.months ?? '?')}-month schedule requested (${String(plan.status ?? 'Assessment required')})`;
  }
  return JSON.stringify(detail);
}

export function AuditLogsPage({
  events,
  privateMode,
  loading,
  error,
  onRefresh,
}: {
  events: AuditEvent[];
  privateMode: boolean;
  loading: boolean;
  error: string;
  onRefresh: () => void;
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const eventTypes = useMemo(
    () => Array.from(new Set(events.map((e) => e.event_type))),
    [events],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((evt) => {
      if (typeFilter !== 'all' && evt.event_type !== typeFilter) return false;
      if (q) {
        const hay = `${evt.event_type} ${evt.account_id ?? ''} ${JSON.stringify(evt.detail ?? {})}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [events, typeFilter, search]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">EVENT HISTORY</span>
          <h1>Audit Logs</h1>
          <p>
            Append-only application event trail from <code>GET /api/audit</code> covering imports,
            outreach previews, and repayment plan assessment requests.
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      {!privateMode && (
        <div className="notice-bar notice-bar--amber">
          <LockKeyhole size={15} />
          <span>
            <strong>Demo mode:</strong> Public demo actions are not persisted. Configure PostgreSQL
            and administrator credentials to record an auditable history of workspace events.
          </span>
        </div>
      )}

      {error && <div className="alert alert--rose">{error}</div>}

      <div className="card">
        <div className="table-toolbar">
          <label className="search-box">
            <Search size={15} />
            <input
              type="search"
              aria-label="Search audit logs"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search event type, account ID or details…"
            />
          </label>
          <select
            aria-label="Filter by event type"
            className="select-control"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All event types</option>
            {eventTypes.map((t) => (
              <option key={t} value={t}>
                {t.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="inline-loading">Loading audit events…</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<FileText size={28} />}
            title={privateMode ? 'No matching audit events' : 'No persistent logs in demo mode'}
            description={
              privateMode
                ? 'Imports, outreach previews, and repayment assessment requests will appear here as they happen.'
                : 'Enable the private workspace to store up to the latest 100 audit events in PostgreSQL.'
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Event Type</th>
                  <th>Account ID</th>
                  <th>Action & Details</th>
                  <th>Timestamp (IST)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((evt) => (
                  <tr key={evt.id}>
                    <td>
                      <StatusPill
                        label={evt.event_type.replaceAll('_', ' ')}
                        tone={eventTone(evt.event_type)}
                      />
                    </td>
                    <td>
                      {evt.account_id ? (
                        <span className="chip chip--mono">{evt.account_id}</span>
                      ) : (
                        <span className="muted-text">Workspace</span>
                      )}
                    </td>
                    <td>{summarizeDetail(evt.detail)}</td>
                    <td className="num-cell">{formatIST(evt.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
