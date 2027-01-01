import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  HelpCircle,
  Lock,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PublicSiteLayout } from '../../components/public/PublicSiteLayout';
import { WoodenCoverOverlay } from '../../components/billing/WoodenCoverOverlay';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  COMPARISON_MATRIX_ROWS,
  SAAS_FAQ,
  SAAS_GST_RATE_PERCENT,
  SAAS_PLANS,
  SAAS_PLANS_HIDDEN_BEHIND_WOOD,
  SAAS_TRIAL_DAYS,
  formatMoney,
  getDisplayMonthlyPrice,
} from '../../data/saasPlans';
import type { BillingCycle, BillingCurrency } from '../../types/itsm';
import { PROJECT_IDENTITY } from '../../config/openSourceConfig';

export const PricingPage: React.FC = () => {
  useDocumentTitle({
    title: 'Pricing & Cloud SaaS Plans — SCRIBBLE-IT by Njure Tech',
    description:
      'Open-Core Hybrid pricing for SCRIBBLE-IT: free self-hosted AGPL-3.0 Community edition alongside managed Cloud SaaS plans billed in INR (with GST via Razorpay) or USD.',
    canonicalHash: '/pricing',
  });

  const [cycle, setCycle] = useState<BillingCycle>('annual');
  const [currency, setCurrency] = useState<BillingCurrency>('INR');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const matrixCategories = Array.from(new Set(COMPARISON_MATRIX_ROWS.map(r => r.category)));

  return (
    <PublicSiteLayout>
      {/* Hero */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#0A84FF]/40 bg-[#0A84FF]/10 text-[#0A84FF] text-xs font-semibold tracking-wide">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Open-Core Hybrid · Self-Hosted Free or Managed Cloud SaaS</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-neutral-100 max-w-3xl mx-auto leading-[1.1]">
          Transparent IT Service Management Pricing
        </h1>
        <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto leading-relaxed">
          Run SCRIBBLE-IT free forever on your own infrastructure under AGPL-3.0, or launch a fully managed, RLS-isolated Cloud workspace in under 60 seconds. Start with a {SAAS_TRIAL_DAYS}-day free trial — no credit card required.
        </p>

        {/* Controls: Billing Cycle + Currency Switcher */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <div className="inline-flex items-center p-1 rounded-lg border border-neutral-800 bg-neutral-900/90">
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                cycle === 'monthly'
                  ? 'bg-[#0A84FF] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                cycle === 'annual'
                  ? 'bg-[#0A84FF] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <span>Annual</span>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                Save 20%
              </span>
            </button>
          </div>

          <div className="inline-flex items-center p-1 rounded-lg border border-neutral-800 bg-neutral-900/90">
            <button
              type="button"
              onClick={() => setCurrency('INR')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                currency === 'INR'
                  ? 'bg-neutral-100 text-neutral-950'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              ₹ INR (India · GST)
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                currency === 'USD'
                  ? 'bg-neutral-100 text-neutral-950'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              $ USD (Global)
            </button>
          </div>
        </div>
      </section>

      {/* Plan Cards */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <WoodenCoverOverlay
          active={SAAS_PLANS_HIDDEN_BEHIND_WOOD}
          title="Plans Sealed · Launching Soon"
          subtitle="All Cloud SaaS plans and pricing are boarded up until our Razorpay Payment Pages go live. Self-host free under AGPL-3.0 in the meantime!"
        >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {SAAS_PLANS.map(plan => {
            const monthlyDisplay = getDisplayMonthlyPrice(plan, cycle, currency);
            const isFree = plan.edition === 'self_hosted';
            const annualTotal = currency === 'INR' ? plan.annualPriceInr : plan.annualPriceUsd;
            const signupUrl = isFree
              ? '/downloads'
              : `/signup?plan=${plan.code}&cycle=${cycle}&currency=${currency}`;

            return (
              <div
                key={plan.code}
                className={`relative rounded-xl border p-6 flex flex-col justify-between transition-all ${
                  plan.isPopular
                    ? 'border-[#0A84FF] bg-[#0B1F3B]/35 shadow-xl shadow-[#0A84FF]/10 ring-1 ring-[#0A84FF]/40'
                    : 'border-neutral-800 bg-neutral-950/90 hover:border-neutral-700'
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#0A84FF] text-white text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
                    Most Popular
                  </div>
                )}

                <div className="space-y-5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        {isFree ? 'Open Source' : 'Cloud SaaS'}
                      </span>
                      <span className="text-[11px] font-mono text-neutral-400">
                        {plan.slaUptimePercent}
                      </span>
                    </div>
                    <h2 className="text-xl font-display font-bold text-neutral-100">{plan.name}</h2>
                    <p className="text-xs text-neutral-400 leading-relaxed min-h-[34px]">
                      {plan.tagline}
                    </p>
                  </div>

                  <div className="border-y border-neutral-800/90 py-4 space-y-1">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-display font-bold tabular-nums text-neutral-100">
                        {formatMoney(monthlyDisplay, currency)}
                      </span>
                      <span className="text-xs text-neutral-400">/ workspace / mo</span>
                    </div>
                    <div className="text-[11px] text-neutral-500 min-h-[16px]">
                      {isFree
                        ? 'Free forever under AGPL-3.0'
                        : cycle === 'annual'
                          ? `Billed ${formatMoney(annualTotal, currency)} annually${currency === 'INR' ? ` + ${SAAS_GST_RATE_PERCENT}% GST` : ''}`
                          : `Billed monthly${currency === 'INR' ? ` + ${SAAS_GST_RATE_PERCENT}% GST` : ' · No GST on exports'}`}
                    </div>
                  </div>

                  <ul className="space-y-2.5 text-xs text-neutral-300">
                    {plan.features.map(feat => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6">
                  <Link
                    to={signupUrl}
                    className={`w-full min-h-[42px] px-4 py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${
                      plan.isPopular
                        ? 'bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white'
                        : isFree
                          ? 'border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-100'
                          : 'bg-neutral-100 hover:bg-white text-neutral-950'
                    }`}
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        </WoodenCoverOverlay>

        {/* Razorpay & Trust Strip */}
        <div className="mt-8 rounded-xl border border-neutral-800 bg-neutral-900/50 px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-400">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-2 text-neutral-200 font-semibold">
              <CreditCard className="w-4 h-4 text-[#0A84FF]" />
              Payments powered by Razorpay (UPI · Cards · NetBanking · Global USD)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              PostgreSQL 16 Row-Level Security
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-amber-400" />
              Argon2id + HMAC-SHA256 Verified Webhooks
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-neutral-400">
            <Globe className="w-4 h-4 text-sky-400" />
            India (Mumbai), US &amp; EU regions
          </span>
        </div>
      </section>

      {/* Detailed Feature Comparison Matrix */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-display font-bold text-neutral-100">
            Compare Editions Side by Side
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400">
            Same enterprise FastAPI + PostgreSQL core across both self-hosted Community and managed Cloud SaaS tiers.
          </p>
        </div>

        <WoodenCoverOverlay
          active={SAAS_PLANS_HIDDEN_BEHIND_WOOD}
          title="Feature Breakdown Boarded Up"
          subtitle="Full plan comparison unlocks alongside our Razorpay Payment Pages."
        >
        <div className="rounded-xl border border-neutral-800 overflow-x-auto bg-neutral-950/90">
          <table className="w-full text-left text-xs min-w-[680px]">
            <thead className="border-b border-neutral-800 bg-neutral-900/70">
              <tr>
                <th className="py-3.5 px-4 font-semibold text-neutral-300">Capability</th>
                <th className="py-3.5 px-4 font-semibold text-neutral-300">Community</th>
                <th className="py-3.5 px-4 font-semibold text-neutral-300">Starter Cloud</th>
                <th className="py-3.5 px-4 font-semibold text-[#0A84FF]">Growth Cloud</th>
                <th className="py-3.5 px-4 font-semibold text-neutral-200">Enterprise Cloud</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900">
              {matrixCategories.map(cat => (
                <React.Fragment key={cat}>
                  <tr className="bg-neutral-900/40">
                    <td
                      colSpan={5}
                      className="py-2 px-4 text-[11px] font-bold uppercase tracking-wider text-neutral-400"
                    >
                      {cat}
                    </td>
                  </tr>
                  {COMPARISON_MATRIX_ROWS.filter(r => r.category === cat).map(row => (
                    <tr key={row.label} className="hover:bg-neutral-900/30 transition-colors">
                      <td className="py-3 px-4 font-medium text-neutral-200">{row.label}</td>
                      <td className="py-3 px-4 text-neutral-400">{row.community}</td>
                      <td className="py-3 px-4 text-neutral-300">{row.starter}</td>
                      <td className="py-3 px-4 text-neutral-100 font-semibold">{row.growth}</td>
                      <td className="py-3 px-4 text-neutral-200">{row.enterprise}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        </WoodenCoverOverlay>
      </section>

      {/* Self-Hosted vs Cloud Callout */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/50 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Server className="w-4 h-4" />
              <span>Zero Lock-In Guarantee</span>
            </div>
            <h3 className="text-xl font-display font-bold text-neutral-100">
              Start on Cloud, or Self-Host Anytime
            </h3>
            <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
              Built by {PROJECT_IDENTITY.organizationFull}, every SCRIBBLE-IT Cloud workspace runs the exact same PostgreSQL 16 schema as our AGPL-3.0 open-source release. You own your data and can export or self-host whenever your governance policies require it.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/signup?plan=growth&cycle=annual&currency=INR"
              className="px-5 py-2.5 rounded-lg bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white text-xs font-bold whitespace-nowrap"
            >
              Launch Cloud Trial
            </Link>
            <Link
              to="/open-source"
              className="px-5 py-2.5 rounded-lg border border-neutral-700 bg-neutral-950 hover:bg-neutral-800 text-neutral-200 text-xs font-semibold whitespace-nowrap"
            >
              Explore Open Source
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6">
        <div className="flex items-center gap-2 text-neutral-200">
          <HelpCircle className="w-5 h-5 text-[#0A84FF]" />
          <h2 className="text-2xl font-display font-bold">Frequently Asked Questions</h2>
        </div>

        <div className="divide-y divide-neutral-800 border border-neutral-800 rounded-xl overflow-hidden bg-neutral-950/90">
          {SAAS_FAQ.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.question}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-neutral-900/50 transition-colors"
                >
                  <span className="text-sm font-semibold text-neutral-100">{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </PublicSiteLayout>
  );
};
