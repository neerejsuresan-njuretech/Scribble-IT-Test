import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useITSM } from '../../context/ITSMContext';
import { ShieldAlert, ArrowLeft, Lock, Sun, Moon } from 'lucide-react';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { FadeInView } from '../../components/common/MotionPrimitives';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { authAccounts, registerAccount, loginWithCredentials, loginAsTestAccount, loginViaGooglePortal, activeTenant, theme, toggleTheme } = useITSM();

  const existingAdmins = authAccounts.filter(a => a.portalType === 'super_admin');
  const [mode, setMode] = useState<'login' | 'register'>(existingAdmins.length === 0 ? 'register' : 'login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      const res = registerAccount('super_admin', {
        name,
        email,
        password,
        department: 'Platform Governance'
      });
      if (!res.ok) {
        setError(res.error || 'Registration failed.');
        return;
      }
    } else {
      const res = loginWithCredentials('super_admin', email, password);
      if (!res.ok) {
        setError(res.error || 'Invalid Super Admin credentials.');
        return;
      }
    }
    navigate('/watchtower');
  };

  const handleGoogleAdmin = async () => {
    setError('');
    const res = await loginViaGooglePortal('super_admin');
    if (res.ok) {
      navigate('/watchtower');
    } else if (res.error) {
      setError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 dot-matrix-bg font-sans text-xs flex flex-col justify-between p-4 sm:p-6 overflow-x-clip">
      <div className="max-w-md w-full mx-auto flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 pb-3.5 sm:pb-4">
        <Link to="/login" className="min-h-[36px] text-neutral-400 hover:text-white flex items-center gap-1.5 whitespace-nowrap">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Portals</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <img
            src={theme === 'dark' ? BRAND_ASSETS.logoHorizontalLightTextSvg : BRAND_ASSETS.logoHorizontalDarkTextSvg}
            alt="SCRIBBLE-IT"
            className="h-5 w-auto object-contain shrink-0"
          />
          <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider">SUPER ADMIN</span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-1.5 rounded-lg border border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-300"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-sky-400" />}
          </button>
        </div>
      </div>

      <FadeInView className="max-w-md w-full mx-auto my-auto py-6 sm:py-8">
        <div className="enterprise-card p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-rose-400">
              <ShieldAlert className="w-5 h-5" />
              <span className="text-[11px] font-bold uppercase tracking-widest">NJURE TECH · SCRIBBLE IT</span>
            </div>
            <h1 className="text-xl font-bold text-neutral-100">Super Admin Login</h1>
            <p className="text-neutral-400 leading-relaxed">
              Required for Tenant Directory, Module Controls, Database Sync, and Root Governance.
            </p>
          </div>

          {/* Mode Switch */}
          <div className="grid grid-cols-2 rounded-lg border border-neutral-800 bg-neutral-950/60 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-md font-semibold uppercase text-[11px] transition-colors ${
                mode === 'login' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-md font-semibold uppercase text-[11px] transition-colors ${
                mode === 'register' ? 'bg-neutral-800 text-white' : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              Initialize Admin
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg border border-rose-800 bg-rose-950/40 text-rose-300 text-[11px]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-neutral-400 mb-1">Administrator Name *</label>
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full bg-neutral-900 border border-neutral-700 px-3 py-2 text-neutral-100 focus:border-rose-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-neutral-400 mb-1">Super Admin Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder={`admin@${activeTenant.domain}`}
                className="w-full bg-neutral-900 border border-neutral-700 px-3 py-2 text-neutral-100 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-neutral-400 mb-1">Password *</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Enter root password"
                className="w-full bg-neutral-900 border border-neutral-700 px-3 py-2 text-neutral-100 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold flex items-center justify-center gap-2 uppercase tracking-wider transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{mode === 'register' ? 'Create Super Admin & Enter' : 'Authenticate Super Admin'}</span>
            </button>
          </form>

          <div className="relative border-t border-neutral-800 pt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                loginAsTestAccount('super_admin');
                navigate('/watchtower');
              }}
              className="w-full py-2 rounded-lg border border-rose-700/80 bg-rose-950/30 hover:bg-rose-900/50 text-rose-300 font-semibold flex items-center justify-center gap-2 uppercase tracking-wider transition-colors"
            >
              <span>Test Login (Super Admin · admin@njuretech.io)</span>
            </button>
            <button
              type="button"
              onClick={handleGoogleAdmin}
              className="w-full py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span>Sign in with Google Workspace Admin</span>
            </button>
          </div>

          <div className="border-t border-neutral-900 pt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-neutral-500">
            <Link to="/login/employee" className="hover:text-neutral-300">Employee SSO &rarr;</Link>
            <Link to="/login/portal" className="hover:text-neutral-300">Self-Service Login &rarr;</Link>
          </div>
        </div>
      </FadeInView>

      <div className="max-w-md w-full mx-auto text-center text-[10px] text-neutral-600 tabular-nums">
        {existingAdmins.length} Super Admin profile(s) registered in local workspace
      </div>
    </div>
  );
};
