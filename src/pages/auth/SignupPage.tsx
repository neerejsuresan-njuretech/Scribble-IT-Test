import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Globe,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  PLAN_DISPLAY_LABELS,
  SAAS_PLANS,
  SAAS_PLANS_HIDDEN_BEHIND_WOOD,
  SAAS_PLAN_BY_CODE,
  SAAS_TRIAL_DAYS,
  formatMoney,
  getDisplayMonthlyPrice,
} from '../../data/saasPlans';
import { WoodenCoverOverlay } from '../../components/billing/WoodenCoverOverlay';
import {
  isCloudflareTrialWorkerEnabled,
  startCloudflareTrial,
  submitBackendSaasSignup,
} from '../../services/saasService';
import { BRAND_ASSETS } from '../../assets/brandAssets';
import { PROJECT_IDENTITY } from '../../config/openSourceConfig';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import type { BillingCycle, BillingCurrency, SaasPlanCode } from '../../types/itsm';

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function toCompanyCode(name: string): string {
  const cleaned = name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  return cleaned.length >= 2 ? `${cleaned}01` : 'ORG001';
}

export const SignupPage: React.FC = () => {
  useDocumentTitle({
    title: 'Start Free Trial — SCRIBBLE-IT Cloud SaaS',
    description:
      'Create your isolated SCRIBBLE-IT Cloud workspace with PostgreSQL Row-Level Security and a 14-day free trial. No credit card required.',
    canonicalHash: '/signup',
  });

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { provisionSignupTenant, loginAsTestAccount, showToast, theme } = useITSM();

  const initialPlanRaw = (searchParams.get('plan') || 'growth').toLowerCase();
  const initialPlan: SaasPlanCode = ['starter', 'growth', 'enterprise'].includes(initialPlanRaw)
    ? (initialPlanRaw as SaasPlanCode)
    : 'growth';
  const initialCycle: BillingCycle = searchParams.get('cycle') === 'annual' ? 'annual' : 'monthly';
  const initialCurrency: BillingCurrency = searchParams.get('currency') === 'USD' ? 'USD' : 'INR';

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [planCode, setPlanCode] = useState<SaasPlanCode>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [currency, setCurrency] = useState<BillingCurrency>(initialCurrency);
  const [region, setRegion] = useState('asia-south1');

  const [companyName, setCompanyName] = useState('');
  const [companySlug, setCompanySlug] = useState('');
  const [companyCode, setCompanyCode] = useState('');
  const [domain, setDomain] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('IT Director');
  const [password, setPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cloudPlans = useMemo(() => SAAS_PLANS.filter(p => p.edition === 'cloud'), []);
  const selectedPlan = SAAS_PLAN_BY_CODE[planCode];

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  const handleCompanyNameChange = (value: string) => {
    setCompanyName(value);
    if (!companySlug || companySlug === toSlug(companyName)) {
      setCompanySlug(toSlug(value));
    }
    if (!companyCode || companyCode === toCompanyCode(companyName)) {
      setCompanyCode(toCompanyCode(value));
    }
  };

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 10) {
      setErrorMsg('Please choose a password with at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const slug = (companySlug || toSlug(companyName) || 'my-workspace').toLowerCase();
      const code = (companyCode || toCompanyCode(companyName) || 'ORG001').toUpperCase();
      const inferredDomain = domain.trim() || email.split('@')[1] || `${slug}.example.com`;
      const timezone = region === 'asia-south1' ? 'Asia/Kolkata' : region === 'eu-west1' ? 'Europe/London' : 'UTC';

      const backendResult = await submitBackendSaasSignup({
        companyName: companyName.trim(),
        companySlug: slug,
        companyCode: code,
        domain: inferredDomain,
        region,
        timezone,
        planCode,
        billingCycle: cycle,
        currency,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        jobTitle: jobTitle.trim() || 'IT Director',
      });

      if (!backendResult.ok) {
        setErrorMsg(backendResult.error || 'Could not create workspace.');
        setSubmitting(false);
        return;
      }

      const now = new Date();
      let trialEndIso = new Date(now.getTime() + SAAS_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
      let resolvedTenantId = backendResult.organizationId || `tenant-${Date.now()}`;

      if (isCloudflareTrialWorkerEnabled()) {
        const cfResult = await startCloudflareTrial({
          tenantId: backendResult.organizationId,
          email: email.trim().toLowerCase(),
          organizationName: companyName.trim(),
          companyCode: code,
          planCode,
        });
        if (cfResult.ok && cfResult.trial) {
          trialEndIso = cfResult.trial.expiresAt;
          resolvedTenantId = cfResult.trial.tenantId;
        }
      }

      const created = provisionSignupTenant({
        name: companyName.trim(),
        slug,
        companyCode: code,
        domain: inferredDomain,
        plan: PLAN_DISPLAY_LABELS[planCode],
        region,
        timezone,
        currency,
        primaryContactEmail: email.trim().toLowerCase(),
        enabledModules: { ...(selectedPlan.includedModules as Record<string, boolean>) } as never,
        subscription: {
          tenantId: resolvedTenantId,
          planCode,
          billingCycle: cycle,
          currency,
          status: 'trialing',
          seatLimit: selectedPlan.seatLimit,
          currentPeriodStart: now.toISOString(),
          currentPeriodEnd: trialEndIso,
          trialEndsAt: trialEndIso,
          cancelAtPeriodEnd: false,
          updatedAt: now.toISOString(),
        },
      });

      loginAsTestAccount('super_admin');

      showToast({
        variant: 'success',
        title: `Welcome to ${selectedPlan.name}!`,
        description: `Your ${SAAS_TRIAL_DAYS}-day free trial for ${created.name} is active. Manage billing anytime in Subscription & Billing.`,
      });
      navigate('/billing');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Provisioning failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 dot-matrix-bg font-sans flex flex-col">
      {/* Minimal Header */}
      <header className="h-16 border-b border-neutral-800 bg-neutral-950/95 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <img
            src={
              theme === 'dark'
                ? BRAND_ASSETS.logoHorizontalLightTextSvg
                : BRAND_ASSETS.logoHorizontalDarkTextSvg
            }
            alt={PROJECT_IDENTITY.productName}
            className="h-7 w-auto"
          />
        </Link>
        <div className="flex items-center gap-4 text-xs">
          <Link to="/pricing" className="text-neutral-400 hover:text-neutral-100">
            Pricing
          </Link>
          <Link
            to="/login"
            className="px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-semibold"
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A84FF]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{SAAS_TRIAL_DAYS}-Day Free Cloud Trial · No Credit Card Required</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">
            Launch Your SCRIBBLE-IT Workspace
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400">
            Provision an isolated multi-tenant environment backed by PostgreSQL Row-Level Security.
          </p>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-3 gap-3 text-xs">
          {[
            { num: 1 as const, label: 'Plan & Region', icon: Globe },
            { num: 2 as const, label: 'Organization', icon: Building2 },
            { num: 3 as const, label: 'Owner Account', icon: UserPlus },
          ].map(item => {
            const Icon = item.icon;
            const active = step === item.num;
            const done = step > item.num;
            return (
              <div
                key={item.num}
                className={`rounded-lg border px-3 py-2.5 flex items-center gap-2.5 ${
                  active
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10 text-neutral-100'
                    : done
                      ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300'
                      : 'border-neutral-800 bg-neutral-900/40 text-neutral-500'
                }`}
              >
                <div className="w-6 h-6 rounded-full border border-current flex items-center justify-center shrink-0">
                  {done ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider opacity-75">Step {item.num}</div>
                  <div className="font-semibold truncate">{item.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Wizard Card */}
        <form
          onSubmit={handleProvision}
          className="rounded-2xl border border-neutral-800 bg-neutral-950/95 p-6 sm:p-8 shadow-2xl space-y-6"
        >
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-neutral-100">Choose Your Cloud Plan</h2>
                <div className="flex items-center gap-2">
                  <div className="inline-flex p-0.5 rounded-md border border-neutral-800 bg-neutral-900 text-xs">
                    {(['monthly', 'annual'] as const).map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCycle(c)}
                        className={`px-3 py-1 rounded font-semibold capitalize ${
                          cycle === c ? 'bg-[#0A84FF] text-white' : 'text-neutral-400'
                        }`}
                      >
                        {c === 'annual' ? 'Annual (-20%)' : 'Monthly'}
                      </button>
                    ))}
                  </div>
                  <div className="inline-flex p-0.5 rounded-md border border-neutral-800 bg-neutral-900 text-xs">
                    {(['INR', 'USD'] as const).map(curr => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setCurrency(curr)}
                        className={`px-2.5 py-1 rounded font-semibold ${
                          currency === curr ? 'bg-neutral-100 text-neutral-950' : 'text-neutral-400'
                        }`}
                      >
                        {curr === 'INR' ? '₹ INR' : '$ USD'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <WoodenCoverOverlay
                active={SAAS_PLANS_HIDDEN_BEHIND_WOOD}
                compact
                title="Plans Unveiling Soon"
                subtitle="Plan tiers and pricing are sealed until Razorpay Payment Pages are connected. You can still continue to explore your workspace."
              >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {cloudPlans.map(p => {
                  const selected = planCode === p.code;
                  return (
                    <button
                      key={p.code}
                      type="button"
                      onClick={() => setPlanCode(p.code)}
                      className={`text-left rounded-xl border p-4 space-y-2 transition-all ${
                        selected
                          ? 'border-[#0A84FF] bg-[#0B1F3B]/40 ring-1 ring-[#0A84FF]/40'
                          : 'border-neutral-800 bg-neutral-900/40 hover:border-neutral-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-neutral-100">{p.name}</span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#0A84FF]" />}
                      </div>
                      <div className="text-2xl font-display font-bold tabular-nums text-neutral-100">
                        {formatMoney(getDisplayMonthlyPrice(p, cycle, currency), currency)}
                        <span className="text-xs font-normal text-neutral-400">/mo</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-relaxed">{p.tagline}</p>
                      <div className="text-[11px] text-neutral-300 pt-1">
                        {p.seatLimit === -1 ? 'Unlimited' : `Up to ${p.seatLimit}`} seats · {p.slaUptimePercent} SLA
                      </div>
                    </button>
                  );
                })}
              </div>
              </WoodenCoverOverlay>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-neutral-300 block">
                  Primary Data Residency Region
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    { id: 'asia-south1', label: 'India (Mumbai)', desc: 'DPDP compliant · Low latency APAC' },
                    { id: 'us-east1', label: 'United States (Virginia)', desc: 'SOC 2 aligned · Americas' },
                    { id: 'eu-west1', label: 'Europe (Ireland)', desc: 'GDPR aligned · EMEA' },
                  ].map(r => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRegion(r.id)}
                      className={`text-left rounded-lg border p-3 transition-colors ${
                        region === r.id
                          ? 'border-[#0A84FF] bg-[#0A84FF]/10 text-neutral-100'
                          : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:border-neutral-700'
                      }`}
                    >
                      <div className="font-semibold text-neutral-100">{r.label}</div>
                      <div className="text-[11px] mt-0.5">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-neutral-500">
                  Prefer self-hosting?{' '}
                  <Link to="/downloads" className="text-[#0A84FF] hover:underline">
                    Download AGPL-3.0 Community
                  </Link>
                </span>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-lg bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <h2 className="text-base font-bold text-neutral-100">Organization &amp; Workspace Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-neutral-300 font-semibold">Company / Organization Name *</label>
                  <input
                    required
                    value={companyName}
                    onChange={e => handleCompanyNameChange(e.target.value)}
                    placeholder="e.g. Acme Technologies Pvt Ltd"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold">Workspace Slug *</label>
                  <input
                    required
                    value={companySlug}
                    onChange={e => setCompanySlug(toSlug(e.target.value))}
                    placeholder="acme-technologies"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 font-mono text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold">Company ID Code *</label>
                  <input
                    required
                    value={companyCode}
                    onChange={e => setCompanyCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                    placeholder="ACME01"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 font-mono text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-neutral-300 font-semibold">Primary Corporate Domain *</label>
                  <input
                    required
                    value={domain}
                    onChange={e => setDomain(e.target.value)}
                    placeholder="acmetech.in"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  disabled={!companyName.trim() || !companySlug.trim() || !companyCode.trim()}
                  onClick={() => setStep(3)}
                  className="px-5 py-2.5 rounded-lg bg-[#0A84FF] hover:bg-[#0A84FF]/90 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-neutral-100">Create Workspace Owner Account</h2>
                <span className="text-[11px] font-semibold text-emerald-400 px-2.5 py-1 rounded-full bg-emerald-950/50 border border-emerald-800/60">
                  {selectedPlan.name} · {SAAS_TRIAL_DAYS}-Day Trial
                </span>
              </div>

              {errorMsg && (
                <div className="rounded-lg border border-rose-800 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold">Full Name *</label>
                  <input
                    required
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    placeholder="Priya Nair"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-neutral-300 font-semibold">Job Title</label>
                  <input
                    value={jobTitle}
                    onChange={e => setJobTitle(e.target.value)}
                    placeholder="IT Director"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-neutral-300 font-semibold">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="priya@acmetech.in"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-neutral-300 font-semibold">Admin Password (min 10 characters) *</label>
                  <input
                    required
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full min-h-[40px] rounded-lg bg-neutral-900 border border-neutral-800 px-3 py-2 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5 pt-1">
                    {[1, 2, 3, 4].map(lvl => (
                      <div
                        key={lvl}
                        className={`h-1 flex-1 rounded-full ${
                          passwordStrength >= lvl
                            ? lvl >= 3
                              ? 'bg-emerald-500'
                              : 'bg-amber-500'
                            : 'bg-neutral-800'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-3.5 text-[11px] text-neutral-400 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  {SAAS_PLANS_HIDDEN_BEHIND_WOOD ? (
                    <span>
                      Cloud SaaS plan pricing and Razorpay Payment Pages are currently sealed and
                      will be revealed at launch — start exploring your workspace now with no card required.
                    </span>
                  ) : (
                    <span>
                      After your {SAAS_TRIAL_DAYS}-day free trial, continue on{' '}
                      <strong className="text-neutral-200">{selectedPlan.name}</strong> at{' '}
                      <strong className="text-neutral-200">
                        {formatMoney(getDisplayMonthlyPrice(selectedPlan, cycle, currency), currency)}/mo
                      </strong>{' '}
                      via Razorpay ({currency}) — or switch to free self-hosted anytime.
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-neutral-500">
                  <Lock className="w-3 h-3" /> Argon2id hashed
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting || !fullName.trim() || !email.trim() || password.length < 10}
                  className="px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-2"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{submitting ? 'Provisioning Workspace...' : 'Create Workspace & Start Trial'}</span>
                </button>
              </div>
            </div>
          )}
        </form>
      </main>
    </div>
  );
};
