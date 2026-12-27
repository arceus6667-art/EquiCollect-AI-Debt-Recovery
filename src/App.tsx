import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import type {
  Account,
  AuditEvent,
  DashboardResponse,
  HealthResponse,
  PageId,
} from './types';
import { api, setUnauthorizedHandler } from './lib/api';
import { Layout } from './components/Layout';
import { ErrorState, LoadingState } from './components/Brand';
import { LoginPage } from './components/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { AccountsPage, type AccountFilters } from './pages/AccountsPage';
import { AccountDetailsPage } from './pages/AccountDetailsPage';
import { AiInsightsPage } from './pages/AiInsightsPage';
import { OutreachPage } from './pages/OutreachPage';
import { RepaymentPlansPage } from './pages/RepaymentPlansPage';
import { BorrowerPage } from './pages/BorrowerPage';
import { ImportExportPage } from './pages/ImportExportPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { SettingsPage } from './pages/SettingsPage';
import SupportChatbot from './SupportChatbot';

export function App() {
  const [page, setPage] = useState<PageId>('overview');
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [planAccountId, setPlanAccountId] = useState<string | undefined>(undefined);
  const [borrowerAccountId, setBorrowerAccountId] = useState<string | undefined>(undefined);
  const [pendingFilters, setPendingFilters] = useState<Partial<AccountFilters> | undefined>(undefined);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState('');
  const [toast, setToast] = useState('');

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 6000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const checkHealth = useCallback(async () => {
    try {
      const res = await api.health();
      setHealth(res);
      setHealthError(false);
    } catch {
      setHealth(null);
      setHealthError(true);
    }
  }, []);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    setAuditError('');
    try {
      const res = await api.audit();
      setAuditEvents(res.events ?? []);
    } catch (err) {
      setAuditError((err as Error).message || 'Could not load audit logs.');
    } finally {
      setAuditLoading(false);
    }
  }, []);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [session] = await Promise.all([api.session(), checkHealth()]);
      setPrivateMode(session.privateWorkspace);
      if (session.privateWorkspace && !session.authenticated) {
        setNeedsLogin(true);
        setData(null);
        setAuditEvents([]);
        return;
      }
      setNeedsLogin(false);
      const dashboard = await api.dashboard();
      setData(dashboard);
      if (session.privateWorkspace && session.authenticated) {
        void loadAudit();
      } else {
        setAuditEvents([]);
      }
    } catch (err) {
      setError((err as Error).message || 'Unable to connect to the EquiCollect API.');
    } finally {
      setLoading(false);
    }
  }, [checkHealth, loadAudit]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setPrivateMode(true);
      setNeedsLogin(true);
      setData(null);
      setAuditEvents([]);
      notify('Your session has expired. Please sign in again.');
    });
    return () => setUnauthorizedHandler(null);
  }, [notify]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (page === 'audit-logs' && data && privateMode) {
      void loadAudit();
    }
  }, [page, data, privateMode, loadAudit]);

  function navigate(next: PageId) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function openAccount(account: Account) {
    setSelectedAccountId(account.id);
    navigate('account-details');
  }

  function applyAccountFilters(opts: Partial<AccountFilters>) {
    setPendingFilters(opts);
    navigate('accounts');
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Clear local state regardless of network hiccup
    }
    setData(null);
    setAuditEvents([]);
    setNeedsLogin(true);
    notify('You have signed out safely.');
  }

  if (needsLogin) {
    return (
      <>
        <LoginPage
          onSuccess={() => {
            notify('Signed in to private workspace.');
            void loadWorkspace();
          }}
        />
        {toast && (
          <div className="toast" role="status">
            <CheckCircle2 size={16} />
            <span>{toast}</span>
            <button type="button" aria-label="Dismiss notification" onClick={() => setToast('')}>
              <X size={15} />
            </button>
          </div>
        )}
      </>
    );
  }

  const selectedAccount =
    data?.accounts.find((a) => a.id === selectedAccountId) ?? null;

  return (
    <Layout
      page={page}
      onNavigate={navigate}
      data={data}
      health={health}
      healthError={healthError}
      privateMode={privateMode}
      onLogout={() => void handleLogout()}
    >
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState
          title="Workspace unavailable"
          message={error}
          onRetry={() => void loadWorkspace()}
        />
      ) : data ? (
        <>
          {page === 'overview' && (
            <OverviewPage
              data={data}
              auditEvents={auditEvents}
              privateMode={privateMode}
              onNavigate={navigate}
              onOpenAccount={openAccount}
              onFilterAccounts={applyAccountFilters}
              onNotify={notify}
            />
          )}

          {page === 'accounts' && (
            <AccountsPage
              data={data}
              initialFilters={pendingFilters}
              onClearInitialFilters={() => setPendingFilters(undefined)}
              onOpenAccount={openAccount}
              onNotify={notify}
            />
          )}

          {page === 'account-details' &&
            (selectedAccount ? (
              <AccountDetailsPage
                account={selectedAccount}
                onBack={() => navigate('accounts')}
                onOpenPlans={(id) => {
                  setPlanAccountId(id);
                  navigate('repayment-plans');
                }}
                onOpenBorrower={(id) => {
                  setBorrowerAccountId(id);
                  navigate('borrower');
                }}
                onNotify={notify}
              />
            ) : (
              <ErrorState
                title="No account selected"
                message="Select an account from the Accounts directory to view its TreeSHAP explanation and policy checks."
                onRetry={() => navigate('accounts')}
              />
            ))}

          {page === 'ai-insights' && (
            <AiInsightsPage
              data={data}
              onOpenAccount={openAccount}
              onFilterAccounts={applyAccountFilters}
            />
          )}

          {page === 'outreach' && (
            <OutreachPage data={data} onOpenAccount={openAccount} onNotify={notify} />
          )}

          {page === 'repayment-plans' && (
            <RepaymentPlansPage
              accounts={data.accounts}
              initialAccountId={planAccountId}
              privateMode={privateMode}
              onNotify={notify}
            />
          )}

          {page === 'borrower' && (
            <BorrowerPage
              accounts={data.accounts}
              initialAccountId={borrowerAccountId}
              privateMode={privateMode}
              onBackToWorkspace={() => navigate('overview')}
              onNotify={notify}
            />
          )}

          {page === 'import-export' && (
            <ImportExportPage
              data={data}
              privateMode={privateMode}
              onImported={() => void loadWorkspace()}
              onNotify={notify}
            />
          )}

          {page === 'audit-logs' && (
            <AuditLogsPage
              events={auditEvents}
              privateMode={privateMode}
              loading={auditLoading}
              error={auditError}
              onRefresh={() => void loadAudit()}
            />
          )}

          {page === 'settings' && (
            <SettingsPage
              data={data}
              health={health}
              healthError={healthError}
              privateMode={privateMode}
              onLogout={() => void handleLogout()}
            />
          )}
        </>
      ) : null}

      {/* Preserve hosted Noupe chatbot ONLY in public synthetic demo mode */}
      {data?.mode === 'demo' && <SupportChatbot />}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setToast('')}>
            <X size={15} />
          </button>
        </div>
      )}
    </Layout>
  );
}
