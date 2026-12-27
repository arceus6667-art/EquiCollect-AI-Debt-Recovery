import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  FileText,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptIndianRupee,
  Settings,
  ShieldCheck,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { DashboardResponse, HealthResponse, PageId } from '../types';
import { Logo } from './Brand';

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  badge?: string | number;
}

export const PAGE_TITLES: Record<PageId, string> = {
  overview: 'Overview',
  accounts: 'Accounts',
  'account-details': 'Account Details',
  'ai-insights': 'AI Insights',
  outreach: 'Outreach Management',
  'repayment-plans': 'Repayment Plans',
  'import-export': 'Import / Export',
  'audit-logs': 'Audit Logs',
  settings: 'Settings',
  borrower: 'Borrower Experience',
};

export function Layout({
  page,
  onNavigate,
  data,
  health,
  healthError,
  privateMode,
  onLogout,
  children,
}: {
  page: PageId;
  onNavigate: (page: PageId) => void;
  data: DashboardResponse | null;
  health: HealthResponse | null;
  healthError: boolean;
  privateMode: boolean;
  onLogout: () => void;
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'accounts', label: 'Accounts', icon: Users, badge: data?.accounts.length },
    { id: 'ai-insights', label: 'AI Insights', icon: Sparkles },
    { id: 'outreach', label: 'Outreach Management', icon: MessageSquare },
    { id: 'repayment-plans', label: 'Repayment Plans', icon: ReceiptIndianRupee },
    { id: 'import-export', label: 'Import / Export', icon: Upload },
    { id: 'audit-logs', label: 'Audit Logs', icon: FileText },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const eligibleCount = data?.policies.filter((p) => p.allowed).length ?? 0;
  const heldCount = data?.policies.filter((p) => !p.allowed).length ?? 0;
  const disputedCount = data?.accounts.filter((a) => a.disputed).length ?? 0;
  const reviewCount = data?.accounts.filter((a) => a.persona === 'Human review').length ?? 0;

  function go(next: PageId) {
    onNavigate(next);
    setMobileOpen(false);
    setNotifOpen(false);
    setUserOpen(false);
  }

  const activeNavId = page === 'account-details' ? 'accounts' : page;

  return (
    <div className={`app-shell ${collapsed ? 'app-shell--collapsed' : ''}`}>
      <aside className={`sidebar ${mobileOpen ? 'sidebar--open' : ''} ${collapsed ? 'sidebar--collapsed' : ''}`} aria-label="Primary navigation">
        <div className="sidebar__header">
          <button
            type="button"
            className="sidebar__brand-btn"
            onClick={() => go('overview')}
            aria-label="Go to Overview"
          >
            <Logo light collapsed={collapsed} />
          </button>
          <button
            type="button"
            className="icon-btn sidebar__close-mobile"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar__workspace-chip" title={privateMode ? 'Private Workspace' : 'Synthetic Demo Workspace'}>
          <span className="workspace-monogram">C</span>
          {!collapsed && (
            <div className="workspace-meta">
              <strong>Cosmos Portfolio</strong>
              <span>{privateMode ? 'Private · Authenticated' : 'Synthetic demo'}</span>
            </div>
          )}
        </div>

        <div className="sidebar__section-label">{collapsed ? '•••' : 'RECOVERY WORKSPACE'}</div>
        <nav className="sidebar__nav">
          {navItems.map(({ id, label, icon: Icon, badge }) => {
            const active = activeNavId === id;
            return (
              <button
                type="button"
                key={id}
                onClick={() => go(id)}
                className={`sidebar__link ${active ? 'sidebar__link--active' : ''}`}
                title={collapsed ? label : undefined}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={18} strokeWidth={active ? 2 : 1.75} />
                {!collapsed && <span className="sidebar__link-text">{label}</span>}
                {!collapsed && badge !== undefined && <span className="sidebar__badge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar__bottom">
          <div className="sidebar__section-label">{collapsed ? '•••' : 'PERSPECTIVES'}</div>
          <button
            type="button"
            onClick={() => go('borrower')}
            className={`sidebar__borrower-link ${page === 'borrower' ? 'sidebar__borrower-link--active' : ''}`}
            title={collapsed ? 'Borrower Experience (Preview)' : undefined}
          >
            <HeartHandshake size={18} strokeWidth={1.75} />
            {!collapsed && (
              <span className="sidebar__borrower-copy">
                <strong>Borrower Experience</strong>
                <small>{privateMode ? 'Admin preview' : 'Demo preview'}</small>
              </span>
            )}
          </button>

          <button
            type="button"
            className="sidebar__collapse-btn"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="workspace-column">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="icon-btn topbar__menu-btn"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="topbar__mobile-brand">
              <Logo />
            </div>
            <div className="topbar__title-group">
              <span className="topbar__crumb">EquiCollect</span>
              <span className="topbar__sep">/</span>
              <strong className="topbar__page">{PAGE_TITLES[page]}</strong>
            </div>
          </div>

          <div className="topbar__right">
            <span className={`env-badge ${privateMode ? 'env-badge--private' : 'env-badge--demo'}`}>
              <span className="env-badge__dot" aria-hidden="true" />
              {privateMode ? 'Private workspace' : 'Demo workspace'}
            </span>

            <span
              className={`api-status ${healthError ? 'api-status--error' : health?.ok ? 'api-status--ok' : 'api-status--pending'}`}
              title={
                health?.ok
                  ? `API connected · Target: ${health.target}`
                  : healthError
                    ? 'Unable to reach /api/health'
                    : 'Checking API connection…'
              }
            >
              <span className="api-status__dot" aria-hidden="true" />
              <span className="api-status__label">
                {healthError ? 'API offline' : health?.ok ? 'API connected' : 'Connecting…'}
              </span>
            </span>

            <div className="popover-anchor" ref={notifRef}>
              <button
                type="button"
                className="icon-btn topbar__icon-btn"
                aria-label="Policy notifications"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserOpen(false);
                }}
              >
                <Bell size={18} />
                {heldCount > 0 && <span className="topbar__dot-indicator" aria-hidden="true" />}
              </button>

              {notifOpen && (
                <div className="popover" role="region" aria-label="Policy summary notifications">
                  <div className="popover__header">
                    <strong>Policy status snapshot</strong>
                    <span>Asia/Kolkata</span>
                  </div>
                  <div className="popover__body">
                    <div className="notif-row">
                      <span className="notif-row__label">
                        <ShieldCheck size={14} className="text-emerald" /> Eligible for preview
                      </span>
                      <strong>{eligibleCount}</strong>
                    </div>
                    <div className="notif-row">
                      <span className="notif-row__label">On hold by policy</span>
                      <strong className="text-amber">{heldCount}</strong>
                    </div>
                    <div className="notif-row">
                      <span className="notif-row__label">Unresolved disputes</span>
                      <strong className="text-rose">{disputedCount}</strong>
                    </div>
                    <div className="notif-row">
                      <span className="notif-row__label">Human review queue</span>
                      <strong className="text-violet">{reviewCount}</strong>
                    </div>
                  </div>
                  <div className="popover__footer">
                    <button type="button" className="btn btn--ghost btn--sm btn--full" onClick={() => go('outreach')}>
                      Open Outreach Management
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="popover-anchor" ref={userRef}>
              <button
                type="button"
                className="user-trigger"
                aria-expanded={userOpen}
                aria-label="Account menu"
                onClick={() => {
                  setUserOpen((o) => !o);
                  setNotifOpen(false);
                }}
              >
                <span className="user-avatar">{privateMode ? 'AD' : 'RM'}</span>
                <span className="user-trigger__label">{privateMode ? 'Admin' : 'Manager'}</span>
                <ChevronDown size={14} className="user-trigger__chev" />
              </button>

              {userOpen && (
                <div className="popover popover--narrow" role="menu">
                  <div className="popover__header popover__header--stacked">
                    <strong>{privateMode ? 'Workspace Administrator' : 'Recovery Manager'}</strong>
                    <span>{privateMode ? 'Authenticated session' : 'Public synthetic demo'}</span>
                  </div>
                  <div className="popover__menu">
                    <button type="button" role="menuitem" onClick={() => go('borrower')}>
                      <HeartHandshake size={15} /> Borrower preview
                    </button>
                    <button type="button" role="menuitem" onClick={() => go('settings')}>
                      <Settings size={15} /> Settings
                    </button>
                    {privateMode && (
                      <button type="button" role="menuitem" className="popover__danger" onClick={onLogout}>
                        <LogOut size={15} /> Sign out
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="main-content">
          {children}
          <footer className="app-footer">
            <span>
              <strong>EquiCollect</strong> · Explainable debt recovery intelligence
            </span>
            <span>
              {privateMode ? 'Private PostgreSQL workspace' : 'Public synthetic demo · Preview only'} · Original XGBoost + Exact TreeSHAP
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
