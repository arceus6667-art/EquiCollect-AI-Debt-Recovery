import React, { useEffect, useRef } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { personaTone } from '../lib/format';

export function Logo({ light = false, collapsed = false }: { light?: boolean; collapsed?: boolean }) {
  return (
    <span className={`brand-logo ${light ? 'brand-logo--light' : ''}`} aria-label="EquiCollect">
      <span className="brand-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      {!collapsed && (
        <span className="brand-wordmark">
          Equi<span>Collect</span>
        </span>
      )}
    </span>
  );
}

export function PersonaBadge({ persona }: { persona: string }) {
  const tone = personaTone(persona);
  return (
    <span className={`badge badge--${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {persona}
    </span>
  );
}

export function StatusPill({
  label,
  tone = 'slate',
}: {
  label: string;
  tone?: 'emerald' | 'blue' | 'amber' | 'rose' | 'violet' | 'slate';
}) {
  return (
    <span className={`status-pill status-pill--${tone}`}>
      <span className="badge-dot" aria-hidden="true" />
      {label}
    </span>
  );
}

export function LoadingState({
  title = 'Loading portfolio intelligence…',
  description = 'Fetching live model predictions, account records and policy evaluations.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="state-card" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="state-card state-card--error" role="alert">
      <span className="state-icon state-icon--rose">
        <AlertCircle size={22} />
      </span>
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn btn--primary" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">{icon}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? 'modal--wide' : ''}`}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal__header">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="modal__subtitle">{subtitle}</p>}
        </div>
        <button type="button" className="icon-btn" aria-label="Close dialog" onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <div className="modal__body">{children}</div>
    </dialog>
  );
}
