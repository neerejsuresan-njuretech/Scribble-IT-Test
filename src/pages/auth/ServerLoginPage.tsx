import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { authApi } from '../../services/api';
import { useITSM } from '../../context/ITSMContext';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import type { AuthPortalType } from '../../types/itsm';

const PORTALS: Record<AuthPortalType, { title: string; home: string }> = {
  super_admin: { title: 'Administrator sign-in', home: '/watchtower' },
  employee: { title: 'Employee sign-in', home: '/watchtower' },
  iam: { title: 'Identity and access sign-in', home: '/iam' },
  end_user: { title: 'Self-service sign-in', home: '/portal' },
};

const MIN_PASSWORD_LENGTH = 12;

const toSlug = (name: string) =>
  name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'company';

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  hint?: string;
}

const Field: React.FC<FieldProps> = ({ label, value, onChange, type = 'text', autoComplete, hint }) => (
  <label className="block">
    <span className="block text-neutral-300 mb-1">{label}</span>
    <input
      required
      type={type}
      value={value}
      autoComplete={autoComplete}
      onChange={e => onChange(e.target.value)}
      className="w-full min-h-[42px] rounded-md bg-neutral-900 border border-neutral-700 px-3 py-2 text-sm text-neutral-100 focus:border-rose-500 focus:outline-none"
    />
    {hint && <span className="block text-neutral-500 mt-1">{hint}</span>}
  </label>
);

/** Sign-in against this installation's own server, and the one-time creation of its first administrator. */
export const ServerLoginPage: React.FC<{ portal: AuthPortalType }> = ({ portal }) => {
  const navigate = useNavigate();
  const { loginWithBackendApi, registerFirstAdmin, theme } = useITSM();
  const [needsSetup, setNeedsSetup] = useState(false);
  const [codeRequired, setCodeRequired] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', repeat: '', name: '', company: '', code: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm(prev => ({ ...prev, [key]: value }));

  useEffect(() => {
    authApi
      .getSetupStatus()
      .then(status => {
        setNeedsSetup(status.needs_first_admin);
        setCodeRequired(status.setup_code_required);
      })
      .catch(() => setError('The server is not answering. Try again in a minute.'));
  }, []);

  const isSetup = needsSetup && portal === 'super_admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (isSetup) {
      if (form.password.length < MIN_PASSWORD_LENGTH) {
        setError(`Use a password of at least ${MIN_PASSWORD_LENGTH} characters.`);
        return;
      }
      if (form.password !== form.repeat) {
        setError('The two passwords are not the same.');
        return;
      }
    }
    setBusy(true);
    const slug = toSlug(form.company);
    const res = isSetup
      ? await registerFirstAdmin({
          email: form.email.trim(),
          password: form.password,
          full_name: form.name.trim(),
          company_name: form.company.trim(),
          company_slug: slug,
          company_code: slug.toUpperCase(),
          ...(codeRequired ? { setup_code: form.code.trim() } : {}),
        })
      : await loginWithBackendApi(portal, form.email.trim(), form.password);
    setBusy(false);
    if (res.ok) navigate(PORTALS[portal].home);
    else setError(res.error || 'Sign-in did not work.');
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 dot-matrix-bg font-sans text-xs flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link to="/login" className="min-h-[36px] text-neutral-400 hover:text-white inline-flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All sign-ins</span>
          </Link>
          <img
            src={theme === 'dark' ? BRAND_ASSETS.logoHorizontalLightTextSvg : BRAND_ASSETS.logoHorizontalDarkTextSvg}
            alt="Scribble IT"
            className="h-5 w-auto"
          />
        </div>

        <form onSubmit={handleSubmit} className="enterprise-card p-5 sm:p-8 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold">{isSetup ? 'Create the first administrator' : PORTALS[portal].title}</h1>
            <p className="text-neutral-400 leading-relaxed">
              {isSetup
                ? 'This server has no accounts yet. This form works once and then closes.'
                : 'Use the account that your administrator created for you.'}
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg border border-rose-800 bg-rose-950/40 text-rose-300">
              {error}
            </div>
          )}

          {needsSetup && !isSetup && (
            <div className="p-3 rounded-lg border border-amber-800 bg-amber-950/40 text-amber-200">
              This server has no accounts yet.{' '}
              <Link to="/login/admin" className="underline">Create the first administrator</Link>.
            </div>
          )}

          {isSetup && codeRequired && <Field label="Setup code" value={form.code} onChange={set('code')} autoComplete="off" />}
          {isSetup && <Field label="Company name" value={form.company} onChange={set('company')} autoComplete="organization" />}
          {isSetup && <Field label="Your name" value={form.name} onChange={set('name')} autoComplete="name" />}
          <Field label="Email" type="email" value={form.email} onChange={set('email')} autoComplete="username" />
          <Field
            label="Password"
            type="password"
            value={form.password}
            onChange={set('password')}
            autoComplete={isSetup ? 'new-password' : 'current-password'}
            hint={isSetup ? `At least ${MIN_PASSWORD_LENGTH} characters.` : undefined}
          />
          {isSetup && (
            <Field label="Password again" type="password" value={form.repeat} onChange={set('repeat')} autoComplete="new-password" />
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
            <span>{isSetup ? 'Create administrator' : 'Sign in'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
