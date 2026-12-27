import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { Account, DashboardResponse } from '../types';
import {
  PERSONA_ORDER,
  exportAccountsCsv,
  formatINR,
  formatPct,
  recommendedAction,
} from '../lib/format';
import { EmptyState, PersonaBadge, StatusPill } from '../components/Brand';

type SortKey = 'id' | 'amount' | 'dpd' | 'probability' | 'persona' | 'status';

export interface AccountFilters {
  persona: string;
  probability: string;
  status: string;
}

export function AccountsPage({
  data,
  initialFilters,
  onClearInitialFilters,
  onOpenAccount,
  onNotify,
}: {
  data: DashboardResponse;
  initialFilters?: Partial<AccountFilters>;
  onClearInitialFilters?: () => void;
  onOpenAccount: (account: Account) => void;
  onNotify: (msg: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [personaFilter, setPersonaFilter] = useState(initialFilters?.persona ?? 'all');
  const [probFilter, setProbFilter] = useState(initialFilters?.probability ?? 'all');
  const [statusFilter, setStatusFilter] = useState(initialFilters?.status ?? 'all');
  const [sortKey, setSortKey] = useState<SortKey>('dpd');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (initialFilters?.persona || initialFilters?.probability || initialFilters?.status) {
      if (initialFilters.persona) setPersonaFilter(initialFilters.persona);
      if (initialFilters.probability) setProbFilter(initialFilters.probability);
      if (initialFilters.status) setStatusFilter(initialFilters.status);
      setPage(1);
      onClearInitialFilters?.();
    }
  }, [initialFilters, onClearInitialFilters]);

  const policyMap = useMemo(
    () => new Map(data.policies.map((p) => [p.id, p])),
    [data.policies],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return data.accounts.filter((a) => {
      if (personaFilter !== 'all' && a.persona !== personaFilter) return false;
      if (probFilter === 'high' && a.probability < 0.7) return false;
      if (probFilter === 'medium' && (a.probability < 0.35 || a.probability >= 0.7)) return false;
      if (probFilter === 'low' && a.probability >= 0.35) return false;

      const policy = policyMap.get(a.id);
      if (statusFilter === 'eligible' && !policy?.allowed) return false;
      if (statusFilter === 'hold' && policy?.allowed !== false) return false;
      if (statusFilter === 'disputed' && !a.disputed) return false;
      if (statusFilter === 'hardship' && !a.hardship) return false;
      if (statusFilter === 'plan' && a.status !== 'Plan requested') return false;

      if (query) {
        return [a.id, a.name, a.persona, a.channel, a.status].some((v) =>
          String(v).toLowerCase().includes(query),
        );
      }
      return true;
    });
  }, [data.accounts, personaFilter, probFilter, statusFilter, search, policyMap]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') cmp = a.amount - b.amount;
      else if (sortKey === 'dpd') cmp = a.dpd - b.dpd;
      else if (sortKey === 'probability') cmp = a.probability - b.probability;
      else cmp = String(a[sortKey]).localeCompare(String(b[sortKey]));
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'id' || key === 'persona' ? 'asc' : 'desc');
    }
    setPage(1);
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown size={13} className="sort-icon-idle" />;
    return sortDir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />;
  }

  function resetFilters() {
    setSearch('');
    setPersonaFilter('all');
    setProbFilter('all');
    setStatusFilter('all');
    setPage(1);
  }

  const hasFilters = Boolean(search || personaFilter !== 'all' || probFilter !== 'all' || statusFilter !== 'all');
  const filteredTotalAmount = filtered.reduce((s, a) => s + a.amount, 0);

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <span className="eyebrow">PORTFOLIO MANAGEMENT</span>
          <h1>Accounts</h1>
          <p>
            Search, filter, sort and inspect individual borrower accounts. Click any row to open its
            full TreeSHAP explanation and outreach policy review.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              exportAccountsCsv(sorted, data.policies, 'equicollect-accounts-filtered.csv');
              onNotify(`Exported ${sorted.length} account${sorted.length === 1 ? '' : 's'} to CSV.`);
            }}
          >
            <Download size={15} />
            Export CSV ({sorted.length})
          </button>
        </div>
      </div>

      <div className="card">
        <div className="table-toolbar">
          <label className="search-box">
            <Search size={15} />
            <input
              type="search"
              aria-label="Search accounts"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search account ID, name, persona, channel…"
            />
          </label>

          <div className="filter-group">
            <select
              aria-label="Filter by persona"
              className="select-control"
              value={personaFilter}
              onChange={(e) => {
                setPersonaFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All personas</option>
              {PERSONA_ORDER.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by cure probability"
              className="select-control"
              value={probFilter}
              onChange={(e) => {
                setProbFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All probabilities</option>
              <option value="high">High (≥70%)</option>
              <option value="medium">Moderate (35–69%)</option>
              <option value="low">Low (&lt;35%)</option>
            </select>

            <select
              aria-label="Filter by status or policy"
              className="select-control"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              <option value="eligible">Policy eligible</option>
              <option value="hold">Policy on hold</option>
              <option value="disputed">Disputed</option>
              <option value="hardship">Hardship flagged</option>
              <option value="plan">Plan requested</option>
            </select>

            {hasFilters && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={resetFilters}>
                <RotateCcw size={13} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="table-summary-bar">
          <span>
            Showing <strong>{sorted.length}</strong> of {data.accounts.length} accounts
          </span>
          <span>
            Filtered exposure: <strong>{formatINR(filteredTotalAmount)}</strong>
          </span>
        </div>

        {pageRows.length > 0 ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('id')}>
                      Account ID <SortIcon col="id" />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('amount')}>
                      Outstanding <SortIcon col="amount" />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('dpd')}>
                      Days Past Due <SortIcon col="dpd" />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('probability')}>
                      15-Day Cure Prob. <SortIcon col="probability" />
                    </button>
                  </th>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('persona')}>
                      Recovery Persona <SortIcon col="persona" />
                    </button>
                  </th>
                  <th>Recommended Action</th>
                  <th>
                    <button type="button" className="th-sort" onClick={() => toggleSort('status')}>
                      Status <SortIcon col="status" />
                    </button>
                  </th>
                  <th className="col-action">Details</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.map((account) => {
                  const policy = policyMap.get(account.id);
                  const probTone =
                    account.probability >= 0.7 ? 'emerald' : account.probability >= 0.35 ? 'blue' : 'amber';
                  return (
                    <tr
                      key={account.id}
                      className="clickable-row"
                      onClick={() => onOpenAccount(account)}
                    >
                      <td>
                        <div className="acct-cell">
                          <strong>{account.id}</strong>
                          <span>{account.name}</span>
                        </div>
                      </td>
                      <td className="num-cell font-semibold">{formatINR(account.amount)}</td>
                      <td className="num-cell">
                        <span className={account.dpd > 60 ? 'text-rose font-semibold' : ''}>
                          {account.dpd} days
                        </span>
                      </td>
                      <td>
                        <div className="prob-inline">
                          <span className={`font-semibold text-${probTone}`}>
                            {formatPct(account.probability)}
                          </span>
                          <div className="mini-bar">
                            <span
                              className={`mini-bar__fill--${probTone}`}
                              style={{ width: formatPct(account.probability) }}
                            />
                          </div>
                        </div>
                      </td>
                      <td>
                        <PersonaBadge persona={account.persona} />
                      </td>
                      <td className="action-cell">{recommendedAction(account, policy)}</td>
                      <td>
                        <div className="status-stack">
                          <StatusPill
                            label={account.status}
                            tone={account.status === 'Plan requested' ? 'blue' : 'slate'}
                          />
                          {account.disputed && <StatusPill label="Disputed" tone="rose" />}
                          {!account.disputed && policy && !policy.allowed && (
                            <span className="micro-hold">Policy hold</span>
                          )}
                        </div>
                      </td>
                      <td className="col-action">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`View details for ${account.id} ${account.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAccount(account);
                          }}
                        >
                          <ArrowUpRight size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Search size={26} />}
            title="No matching accounts"
            description="Adjust your search query or clear filters to view more portfolio accounts."
            action={
              <button type="button" className="btn btn--secondary" onClick={resetFilters}>
                Reset filters
              </button>
            }
          />
        )}

        <div className="table-footer">
          <div className="table-footer__left">
            <span>
              {sorted.length === 0
                ? '0 results'
                : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, sorted.length)} of ${sorted.length}`}
            </span>
            <select
              aria-label="Rows per page"
              className="select-control select-control--xs"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 / page</option>
              <option value={20}>20 / page</option>
              <option value={50}>50 / page</option>
            </select>
          </div>
          <div className="pagination">
            <button
              type="button"
              className="icon-btn pagination__btn"
              disabled={safePage <= 1}
              aria-label="Previous page"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={15} />
            </button>
            <span className="pagination__label">
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              className="icon-btn pagination__btn"
              disabled={safePage >= totalPages}
              aria-label="Next page"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
