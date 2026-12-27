import React, { useState } from 'react';
import { ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { Logo } from './Brand';

export function LoginPage({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.login(email.trim(), password);
      onSuccess();
    } catch (err) {
      setError((err as Error).message || 'Sign-in failed. Check your credentials and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <div className="login-screen__brand-pane">
        <Logo light />
        <div className="login-screen__copy">
          <span className="eyebrow eyebrow--light">PRIVATE RECOVERY WORKSPACE</span>
          <h1>Transparent intelligence for calmer debt recovery.</h1>
          <p>
            Administrator-protected workspace powered by the original XGBoost model, exact
            path-dependent TreeSHAP explanations, and server-side policy guardrails.
          </p>
          <div className="login-screen__pillars">
            <div>
              <strong>Exact TreeSHAP</strong>
              <span>Feature-level log-odds explanations</span>
            </div>
            <div>
              <strong>Policy-Gated</strong>
              <span>Five server-side IST checks before outreach</span>
            </div>
            <div>
              <strong>PostgreSQL Audit</strong>
              <span>Transactional imports and event history</span>
            </div>
          </div>
        </div>
        <div className="login-screen__foot">
          EquiCollect · Single-administrator private workspace
        </div>
      </div>

      <div className="login-screen__form-pane">
        <div className="login-card">
          <span className="login-card__icon">
            <LockKeyhole size={20} />
          </span>
          <h2>Sign in to EquiCollect</h2>
          <p>Enter your administrator credentials to access private portfolio records.</p>

          <form onSubmit={handleSubmit} className="login-form">
            <label className="field">
              <span>Administrator email</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@institution.com"
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </label>

            {error && (
              <div className="alert alert--rose" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn--primary btn--full btn--lg" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in securely'}
              <ArrowRight size={16} />
            </button>
          </form>

          <div className="login-card__security">
            <ShieldCheck size={15} />
            <span>
              Sessions use signed, expiring <code>HttpOnly</code> cookies. Credentials are never
              stored in browser storage.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
