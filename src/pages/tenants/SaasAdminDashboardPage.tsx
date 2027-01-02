import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Building2,
  CreditCard,
  DollarSign,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  PLAN_DISPLAY_LABELS,
  SAAS_PLAN_BY_CODE,
  formatMinorMoney,
  planLabelToCode,
} from '../../data/saasPlans';
import { FadeInView } from '../../components/common/MotionPrimitives';
import { billingApi } from '../../services/api';
import { describeError, SERVER_MODE } from '../../lib/serverMode';
import type { SaasPlanCode } from '../../types/itsm';

export const SaasAdminDashboardPage: React.FC = () => {
  const { tenants, updateTenant, authAccounts, showToast, syncWithBackend } = useITSM();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');

  const rows = useMemo(() => {
    return tenants.map(tenant => {
      const planCode: SaasPlanCode =
        tenant.subscription?.planCode || planLabelToCode(tenant.plan);
      const plan = SAAS_PLAN_BY_CODE[planCode];
      const status = tenant.subscription?.status || (planCode === 'community' ? 'active' : 'active');
      const currency = tenant.subscription?.currency || (tenant.currency === 'INR' ? 'INR' : 'USD');
      const cycle = tenant.subscription?.billingCycle || 'monthly';
      const seatsUsed = Math.max(
        1,
        authAccounts.filter(a => !a.tenantId || a.tenantId === tenant.id).length
      );
      let mrrInrMinor = 0;
      let mrrUsdMinor = 0;
      if (status === 'active' && plan.edition === 'cloud') {
        if (currency === 'INR') {
          mrrInrMinor = Math.round(
            ((cycle === 'annual' ? plan.annualPriceInr / 12 : plan.monthlyPriceInr)) * 100
          );
        } else {
          mrrUsdMinor = Math.round(
            ((cycle === 'annual' ? plan.annualPriceUsd / 12 : plan.monthlyPriceUsd)) * 100
          );
        }
      }
      return {
        tenant,
        planCode,
        plan,
        status,
        currency,
        cycle,
        seatsUsed,
        seatLimit: tenant.subscription?.seatLimit ?? plan.seatLimit,
        mrrInrMinor,
        mrrUsdMinor,
        trialEndsAt: tenant.subscription?.trialEndsAt || null,
      };
    });
  }, [tenants, authAccounts]);

  const metrics = useMemo(() => {
    const mrrInr = rows.reduce((s, r) => s + r.mrrInrMinor, 0);
    const mrrUsd = rows.reduce((s, r) => s + r.mrrUsdMinor, 0);
    const activePaying = rows.filter(r => r.status === 'active' && r.plan.edition === 'cloud').length;
    const trialing = rows.filter(r => r.status === 'trialing').length;
    const pastDue = rows.filter(r => r.status === 'past_due').length;
    const dist: Record<SaasPlanCode, number> = {
      community: 0,
      starter: 0,
      growth: 0,
      enterprise: 0,
    };
    rows.forEach(r => {
      dist[r.planCode] = (dist[r.planCode] || 0) + 1;
    });
    return { mrrInr, mrrUsd, activePaying, trialing, pastDue, dist };
  }, [rows]);

  const filteredRows = rows.filter(r => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      r.tenant.name.toLowerCase().includes(q) ||
      (r.tenant.companyCode || '').toLowerCase().includes(q) ||
      r.tenant.domain.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    const matchesPlan = planFilter === 'all' || r.planCode === planFilter;
    return matchesSearch && matchesStatus && matchesPlan;
  });

  const handlePlanChange = (tenantId: string, newPlanCode: SaasPlanCode) => {
    const targetTenant = tenants.find(t => t.id === tenantId);
    if (!targetTenant) return;
    const plan = SAAS_PLAN_BY_CODE[newPlanCode];
    if (SERVER_MODE) {
      const status = newPlanCode === 'community' ? 'active' : targetTenant.subscription?.status || 'active';
      billingApi.setTenantPlan(tenantId, { plan_code: newPlanCode, status }).then(
        () => {
          void syncWithBackend();
          showToast({ variant: 'success', title: 'Tenant Plan Updated', description: `${targetTenant.name} moved to ${plan.name}.` });
        },
        err => showToast({ variant: 'error', title: 'The plan was not changed', description: describeError(err) })
      );
      return;
    }
    const now = new Date().toISOString();
    updateTenant(tenantId, {
      plan: PLAN_DISPLAY_LABELS[newPlanCode],
      enabledModules: {
        ...targetTenant.enabledModules,
        ...(plan.includedModules as Record<string, boolean>),
      },
      subscription: {
        tenantId,
        planCode: newPlanCode,
        billingCycle: targetTenant.subscription?.billingCycle || 'monthly',
        currency: targetTenant.subscription?.currency || (targetTenant.currency === 'INR' ? 'INR' : 'USD'),
        status: newPlanCode === 'community' ? 'active' : targetTenant.subscription?.status || 'active',
        seatLimit: plan.seatLimit,
        currentPeriodStart: targetTenant.subscription?.currentPeriodStart || now,
        currentPeriodEnd:
          targetTenant.subscription?.currentPeriodEnd ||
          new Date(Date.now() + 30 * 86400000).toISOString(),
        cancelAtPeriodEnd: false,
        updatedAt: now,
      },
    });
    showToast({
      variant: 'success',
      title: 'Tenant Plan Updated',
      description: `${targetTenant.name} moved to ${plan.name}.`,
    });
  };

  return (
    <FadeInView className="space-y-6 font-sans text-xs">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-neutral-500">
            Platform · Revenue &amp; Subscriptions · <span className="text-rose-400 font-semibold">Super Admin Exclusive</span>
          </div>
          <h1 className="text-xl font-bold text-neutral-100 mt-0.5 flex items-center gap-2.5">
            <TrendingUp className="w-5 h-5 text-[#0A84FF]" />
            <span>SaaS Control Tower</span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-800/70 bg-emerald-950/40 text-emerald-300 font-semibold">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Razorpay Gateway Ready (INR &amp; USD)</span>
          </span>
          <Link
            to="/tenants"
            className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-semibold"
          >
            Tenant Directory
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="enterprise-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-neutral-400">
            <span>MRR (INR Domestic)</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-display font-bold tabular-nums text-neutral-100">
            {formatMinorMoney(metrics.mrrInr, 'INR')}
          </div>
          <div className="text-[11px] text-neutral-500">
            ARR {formatMinorMoney(metrics.mrrInr * 12, 'INR')}
          </div>
        </div>

        <div className="enterprise-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-neutral-400">
            <span>MRR (USD Global)</span>
            <Activity className="w-4 h-4 text-[#0A84FF]" />
          </div>
          <div className="text-2xl font-display font-bold tabular-nums text-neutral-100">
            {formatMinorMoney(metrics.mrrUsd, 'USD')}
          </div>
          <div className="text-[11px] text-neutral-500">
            ARR {formatMinorMoney(metrics.mrrUsd * 12, 'USD')}
          </div>
        </div>

        <div className="enterprise-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-neutral-400">
            <span>Active Paying Tenants</span>
            <Building2 className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-display font-bold tabular-nums text-neutral-100">
            {metrics.activePaying}
            <span className="text-xs font-normal text-neutral-500 ml-2">/ {rows.length} total</span>
          </div>
          <div className="text-[11px] text-emerald-400">PostgreSQL RLS isolated</div>
        </div>

        <div className="enterprise-card p-5 space-y-1.5">
          <div className="flex items-center justify-between text-neutral-400">
            <span>Trials &amp; At-Risk</span>
            <Users className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-display font-bold tabular-nums text-neutral-100">
            {metrics.trialing}
            <span className="text-xs font-normal text-neutral-400 ml-1">trials</span>
            {metrics.pastDue > 0 && (
              <span className="text-xs text-rose-400 ml-2">· {metrics.pastDue} past due</span>
            )}
          </div>
          <div className="text-[11px] text-neutral-500">14-day self-serve trial funnel</div>
        </div>
      </div>

      {/* Plan Distribution */}
      <div className="enterprise-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-neutral-200 uppercase tracking-wider">
            Plan Distribution Across Tenants
          </h2>
          <span className="inline-flex items-center gap-1.5 text-neutral-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Open-Core Hybrid
          </span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {(['community', 'starter', 'growth', 'enterprise'] as SaasPlanCode[]).map(code => {
            const count = metrics.dist[code] || 0;
            const pct = rows.length ? Math.round((count / rows.length) * 100) : 0;
            return (
              <div key={code} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-neutral-200">{SAAS_PLAN_BY_CODE[code].name}</span>
                  <span className="font-mono text-neutral-400">
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-900 border border-neutral-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      code === 'growth'
                        ? 'bg-[#0A84FF]'
                        : code === 'enterprise'
                          ? 'bg-emerald-500'
                          : code === 'starter'
                            ? 'bg-amber-500'
                            : 'bg-neutral-500'
                    }`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tenant Subscription Health Table */}
      <div className="enterprise-card overflow-hidden">
        <div className="px-5 py-4 border-b border-neutral-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-neutral-200 uppercase tracking-wider">
            Tenant Subscription Health ({filteredRows.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search tenant..."
                className="min-h-[34px] rounded-lg bg-neutral-900 border border-neutral-800 pl-8 pr-3 py-1 text-neutral-100 focus:border-[#0A84FF] focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="min-h-[34px] rounded-lg bg-neutral-900 border border-neutral-800 px-2.5 text-neutral-200"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="trialing">Trialing</option>
              <option value="past_due">Past Due</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={planFilter}
              onChange={e => setPlanFilter(e.target.value)}
              className="min-h-[34px] rounded-lg bg-neutral-900 border border-neutral-800 px-2.5 text-neutral-200"
            >
              <option value="all">All Plans</option>
              <option value="community">Community</option>
              <option value="starter">Starter</option>
              <option value="growth">Growth</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[780px]">
            <thead className="border-b border-neutral-800 bg-neutral-900/40 text-[11px] uppercase text-neutral-400">
              <tr>
                <th className="py-3 px-4">Tenant</th>
                <th className="py-3 px-4">Region</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Seats</th>
                <th className="py-3 px-4">MRR</th>
                <th className="py-3 px-4">Override Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900">
              {filteredRows.map(row => (
                <tr key={row.tenant.id} className="hover:bg-neutral-900/30 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-neutral-100">{row.tenant.name}</div>
                    <div className="text-[11px] text-neutral-500 font-mono">
                      {row.tenant.companyCode} · {row.tenant.domain}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-400">{row.tenant.region}</td>
                  <td className="py-3 px-4 font-semibold text-neutral-200">{row.plan.name}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        row.status === 'active'
                          ? 'border-emerald-700 bg-emerald-950/40 text-emerald-300'
                          : row.status === 'trialing'
                            ? 'border-amber-700 bg-amber-950/40 text-amber-300'
                            : 'border-rose-700 bg-rose-950/40 text-rose-300'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-neutral-300">
                    {row.seatsUsed} / {row.seatLimit === -1 ? '∞' : row.seatLimit}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-neutral-100">
                    {row.mrrInrMinor > 0
                      ? formatMinorMoney(row.mrrInrMinor, 'INR')
                      : formatMinorMoney(row.mrrUsdMinor, 'USD')}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={row.planCode}
                      onChange={e => handlePlanChange(row.tenant.id, e.target.value as SaasPlanCode)}
                      className="rounded-md bg-neutral-900 border border-neutral-700 px-2 py-1 text-neutral-200 text-xs"
                    >
                      <option value="community">Community</option>
                      <option value="starter">Starter</option>
                      <option value="growth">Growth</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </FadeInView>
  );
};
