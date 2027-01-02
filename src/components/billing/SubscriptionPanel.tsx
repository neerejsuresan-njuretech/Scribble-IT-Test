import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  HardDrive,
  Cpu,
  Database,
  X,
} from 'lucide-react';
import { useITSM } from '../../context/ITSMContext';
import {
  PLAN_DISPLAY_LABELS,
  SAAS_GST_RATE_PERCENT,
  SAAS_PLANS,
  SAAS_PLANS_HIDDEN_BEHIND_WOOD,
  SAAS_PLAN_BY_CODE,
  formatMinorMoney,
  formatMoney,
  getCycleTotalMinor,
  getDisplayMonthlyPrice,
  getRazorpayPaymentPageUrl,
  planLabelToCode,
} from '../../data/saasPlans';
import { WoodenCoverOverlay } from './WoodenCoverOverlay';
import {
  SAAS_STORAGE_KEY_TXS,
  buildSandboxTransaction,
  createRazorpayOrder,
  loadRazorpayCheckoutScript,
  openLiveRazorpayCheckout,
  verifyRazorpayPayment,
  type RazorpayOrderPayload,
} from '../../services/saasService';
import { billingApi, mapPaymentTransactionDto } from '../../services/api';
import { describeError, SERVER_MODE } from '../../lib/serverMode';
import type {
  BillingCycle,
  BillingCurrency,
  PaymentTransactionRecord,
  SaasPlanCode,
  TenantSubscription,
} from '../../types/itsm';

/** In the browser edition only. On a server the payments come from its database. */
function loadStoredTxs(): PaymentTransactionRecord[] {
  if (SERVER_MODE) return [];
  try {
    const raw = localStorage.getItem(SAAS_STORAGE_KEY_TXS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredTxs(txs: PaymentTransactionRecord[]) {
  try {
    localStorage.setItem(SAAS_STORAGE_KEY_TXS, JSON.stringify(txs));
  } catch {
    // ignore storage errors
  }
}

interface SubscriptionPanelProps {
  mode: 'subscription' | 'usage';
}

export const SubscriptionPanel: React.FC<SubscriptionPanelProps> = ({ mode }) => {
  const { activeTenant, updateTenant, authAccounts, assets, showToast, syncWithBackend } = useITSM();

  const currentPlanCode: SaasPlanCode =
    activeTenant.subscription?.planCode || planLabelToCode(activeTenant.plan);
  const currentPlan = SAAS_PLAN_BY_CODE[currentPlanCode];
  const currentSub: TenantSubscription = useMemo(() => {
    if (activeTenant.subscription) return activeTenant.subscription;
    const now = new Date();
    const trialEnd = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    return {
      tenantId: activeTenant.id,
      planCode: currentPlanCode,
      billingCycle: 'monthly',
      currency: activeTenant.currency === 'INR' ? 'INR' : 'USD',
      status: currentPlan.edition === 'self_hosted' ? 'active' : 'trialing',
      seatLimit: currentPlan.seatLimit,
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: trialEnd.toISOString(),
      trialEndsAt: currentPlan.edition === 'self_hosted' ? null : trialEnd.toISOString(),
      cancelAtPeriodEnd: false,
      updatedAt: now.toISOString(),
    };
  }, [activeTenant, currentPlan, currentPlanCode]);

  const [cycle, setCycle] = useState<BillingCycle>(currentSub.billingCycle);
  const [currency, setCurrency] = useState<BillingCurrency>(currentSub.currency);
  const [checkoutOrder, setCheckoutOrder] = useState<RazorpayOrderPayload | null>(null);
  const [busyPlan, setBusyPlan] = useState<SaasPlanCode | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [transactions, setTransactions] = useState<PaymentTransactionRecord[]>(loadStoredTxs);

  const loadServerTransactions = () =>
    billingApi.listTransactions().then(
      rows => setTransactions(rows.map(mapPaymentTransactionDto)),
      err => showToast({ variant: 'error', title: 'Payments could not be loaded', description: describeError(err) })
    );
  useEffect(() => {
    if (SERVER_MODE) void loadServerTransactions();
  }, [activeTenant.id]);

  const tenantTxs = useMemo(
    () => transactions.filter(t => t.tenantId === activeTenant.id),
    [transactions, activeTenant.id]
  );

  const seatsUsed = Math.max(
    1,
    authAccounts.filter(a => !a.tenantId || a.tenantId === activeTenant.id).length
  );
  const assetsUsed = assets.filter(a => !a.tenantId || a.tenantId === activeTenant.id).length;
  const aiCallsToday = Math.min(currentPlan.maxDailyAiCalls, Math.max(3, Math.floor(seatsUsed * 2.5)));
  const storageUsedGb = Number(Math.max(0.4, assetsUsed * 0.04 + seatsUsed * 0.12).toFixed(1));

  const trialDaysRemaining = currentSub.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(currentSub.trialEndsAt).getTime() - Date.now()) / 86400000))
    : null;

  const activateSubscriptionLocally = (
    order: RazorpayOrderPayload,
    paymentId: string
  ) => {
    const plan = SAAS_PLAN_BY_CODE[order.planCode];
    if (SERVER_MODE) {
      // The server has recorded the payment and changed the plan, so show what it says.
      setCheckoutOrder(null);
      void loadServerTransactions();
      void syncWithBackend();
      showToast({ variant: 'success', title: `Upgraded to ${plan.name}!`, description: `Invoice ${order.invoiceNumber}` });
      return;
    }
    const now = new Date();
    const periodDays = order.billingCycle === 'annual' ? 365 : 30;
    const periodEnd = new Date(now.getTime() + periodDays * 86400000);

    const updatedSub: TenantSubscription = {
      tenantId: activeTenant.id,
      planCode: order.planCode,
      billingCycle: order.billingCycle,
      currency: order.currency,
      status: 'active',
      seatLimit: plan.seatLimit,
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd: periodEnd.toISOString(),
      trialEndsAt: null,
      cancelAtPeriodEnd: false,
      updatedAt: now.toISOString(),
    };

    updateTenant(activeTenant.id, {
      plan: PLAN_DISPLAY_LABELS[order.planCode],
      currency: order.currency,
      enabledModules: {
        ...activeTenant.enabledModules,
        ...(plan.includedModules as Record<string, boolean>),
      },
      subscription: updatedSub,
    });

    const txRecord = buildSandboxTransaction(order, activeTenant.id, paymentId);
    const nextTxs = [txRecord, ...transactions];
    setTransactions(nextTxs);
    saveStoredTxs(nextTxs);
    setCheckoutOrder(null);

    showToast({
      variant: 'success',
      title: `Upgraded to ${plan.name}!`,
      description: `Razorpay payment ${paymentId} verified. Invoice ${order.invoiceNumber} generated.`,
    });
  };

  const handleStartCheckout = async (planCode: Exclude<SaasPlanCode, 'community'>) => {
    setBusyPlan(planCode);
    try {
      const order = await createRazorpayOrder({
        planCode,
        billingCycle: cycle,
        currency,
        organizationName: activeTenant.name,
        billingEmail: activeTenant.primaryContactEmail,
      });

      if (order.provider === 'razorpay' && order.keyId) {
        const sdkLoaded = await loadRazorpayCheckoutScript();
        if (!sdkLoaded) {
          throw new Error('Could not load Razorpay Checkout SDK.');
        }
        openLiveRazorpayCheckout(
          order,
          async result => {
            try {
              await verifyRazorpayPayment({
                orderId: result.orderId,
                paymentId: result.paymentId,
                signature: result.signature,
                provider: 'razorpay',
              });
              activateSubscriptionLocally(order, result.paymentId);
            } catch (err) {
              showToast({
                variant: 'error',
                title: 'Verification Failed',
                description: err instanceof Error ? err.message : 'Signature mismatch.',
              });
            }
          },
          msg => showToast({ variant: 'error', title: 'Checkout Cancelled', description: msg })
        );
      } else {
        setCheckoutOrder(order);
      }
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Checkout Unavailable',
        description: err instanceof Error ? err.message : 'Failed to create Razorpay order.',
      });
    } finally {
      setBusyPlan(null);
    }
  };

  const handleConfirmSandboxPayment = async () => {
    if (!checkoutOrder) return;
    setVerifying(true);
    try {
      const fakePaymentId = `pay_sbx_${Math.random().toString(16).slice(2, 10)}`;
      await verifyRazorpayPayment({
        orderId: checkoutOrder.orderId,
        paymentId: fakePaymentId,
        signature: 'sandbox_verified',
        provider: 'sandbox',
      });
      activateSubscriptionLocally(checkoutOrder, fakePaymentId);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Payment Verification Failed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (SERVER_MODE) {
      try {
        await billingApi.cancelSubscription();
        void syncWithBackend();
      } catch (err) {
        showToast({ variant: 'error', title: 'The plan was not cancelled', description: describeError(err) });
        return;
      }
      showToast({
        variant: 'info',
        title: 'Cancellation Scheduled',
        description: 'Your plan remains active until the end of the current billing period.',
      });
      return;
    }
    updateTenant(activeTenant.id, {
      subscription: {
        ...currentSub,
        cancelAtPeriodEnd: true,
        updatedAt: new Date().toISOString(),
      },
    });
    showToast({
      variant: 'info',
      title: 'Cancellation Scheduled',
      description: 'Your plan remains active until the end of the current billing period.',
    });
  };

  if (mode === 'usage') {
    const meters = [
      {
        label: 'Active Agent & Staff Seats',
        used: seatsUsed,
        limit: currentPlan.seatLimit,
        unit: 'seats',
        icon: Users,
      },
      {
        label: 'CMDB Assets & Inventory Items',
        used: assetsUsed,
        limit: currentPlan.maxAssets,
        unit: 'assets',
        icon: Database,
      },
      {
        label: 'Advisory AI Calls (Today)',
        used: aiCallsToday,
        limit: currentPlan.maxDailyAiCalls,
        unit: 'calls',
        icon: Cpu,
      },
      {
        label: 'Cloud Attachment Storage',
        used: storageUsedGb,
        limit: currentPlan.maxStorageGb,
        unit: 'GB',
        icon: HardDrive,
      },
    ];

    return (
      <div className="space-y-6 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {meters.map(m => {
            const Icon = m.icon;
            const unlimited = m.limit < 0;
            const pct = unlimited ? 12 : Math.min(100, Math.round((m.used / Math.max(1, m.limit)) * 100));
            const high = !unlimited && pct >= 80;
            return (
              <div key={m.label} className="enterprise-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold text-neutral-200">
                    <Icon className="w-4 h-4 text-[#0A84FF]" />
                    <span>{m.label}</span>
                  </div>
                  {high && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800 text-amber-300 text-[10px] font-bold">
                      <AlertTriangle className="w-3 h-3" /> Near Limit
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-display font-bold tabular-nums text-neutral-100">
                    {m.used}
                    <span className="text-xs font-normal text-neutral-500 ml-1">
                      / {unlimited ? 'Unlimited' : `${m.limit} ${m.unit}`}
                    </span>
                  </span>
                  <span className="font-mono text-[11px] text-neutral-400">
                    {unlimited ? '∞' : `${pct}%`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-neutral-900 overflow-hidden border border-neutral-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      high ? 'bg-amber-500' : 'bg-[#0A84FF]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Razorpay Payment Transactions */}
        <div className="enterprise-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-800 bg-neutral-900/40 flex items-center justify-between">
            <span className="font-semibold text-neutral-200 uppercase tracking-wider">
              Razorpay Subscription Transactions
            </span>
            <span className="text-neutral-500">{tenantTxs.length} records</span>
          </div>
          {tenantTxs.length === 0 ? (
            <div className="p-6 text-center text-neutral-500">
              No subscription payment transactions recorded yet. Upgrade from the Subscription &amp; Plan tab.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[600px]">
                <thead className="border-b border-neutral-800 text-[11px] text-neutral-400 uppercase">
                  <tr>
                    <th className="py-2.5 px-4">Invoice</th>
                    <th className="py-2.5 px-4">Description</th>
                    <th className="py-2.5 px-4">Payment ID</th>
                    <th className="py-2.5 px-4">Amount</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-900">
                  {tenantTxs.map(tx => (
                    <tr key={tx.id}>
                      <td className="py-2.5 px-4 font-mono text-neutral-200">{tx.invoiceNumber}</td>
                      <td className="py-2.5 px-4 text-neutral-300">{tx.description}</td>
                      <td className="py-2.5 px-4 font-mono text-neutral-400">{tx.razorpayPaymentId || '—'}</td>
                      <td className="py-2.5 px-4 font-mono font-semibold text-neutral-100">
                        {formatMinorMoney(tx.amountMinor, tx.currency)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-[10px] font-bold uppercase">
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-xs">
      {/* Active Subscription Summary Banner */}
      <div className="enterprise-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#0A84FF]/40 bg-[#0A84FF]/15 text-[#0A84FF]">
              {currentPlan.edition === 'self_hosted' ? 'Open Source' : 'Cloud SaaS'}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                currentSub.status === 'active'
                  ? 'border-emerald-700 bg-emerald-950/50 text-emerald-300'
                  : currentSub.status === 'trialing'
                    ? 'border-amber-700 bg-amber-950/50 text-amber-300'
                    : 'border-rose-700 bg-rose-950/50 text-rose-300'
              }`}
            >
              {currentSub.cancelAtPeriodEnd ? 'Cancels at Period End' : currentSub.status}
            </span>
            {trialDaysRemaining !== null && currentSub.status === 'trialing' && (
              <span className="text-amber-300 font-semibold">
                {trialDaysRemaining} days left in free trial
              </span>
            )}
          </div>
          <h2 className="text-xl font-display font-bold text-neutral-100 flex items-center gap-2">
            <span>{currentPlan.name}</span>
            <span className="text-sm font-normal text-neutral-400">· {activeTenant.name}</span>
          </h2>
          <p className="text-neutral-400">
            {currentPlan.seatLimit === -1 ? 'Unlimited' : `${currentPlan.seatLimit}`} agent seats ·{' '}
            {currentPlan.maxAssets === -1 ? 'Unlimited' : currentPlan.maxAssets.toLocaleString()} CMDB assets ·{' '}
            SLA {currentPlan.slaUptimePercent} · Billing in {currentSub.currency} ({currentSub.billingCycle})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/pricing"
            className="px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 font-semibold"
          >
            Compare All Plans
          </Link>
          {currentSub.status === 'active' &&
            currentPlan.edition === 'cloud' &&
            !currentSub.cancelAtPeriodEnd && (
              <button
                type="button"
                onClick={handleCancelSubscription}
                className="px-3.5 py-2 rounded-lg border border-rose-800/70 bg-rose-950/30 hover:bg-rose-950/60 text-rose-300 font-semibold"
              >
                Cancel Renewal
              </button>
            )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-neutral-300 font-semibold">
          <Sparkles className="w-4 h-4 text-[#0A84FF]" />
          <span>Upgrade or Switch Cloud Plan (Powered by Razorpay)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-md border border-neutral-800 bg-neutral-900">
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
          <div className="inline-flex p-0.5 rounded-md border border-neutral-800 bg-neutral-900">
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

      {/* Plan Upgrade Grid */}
      <WoodenCoverOverlay
        active={SAAS_PLANS_HIDDEN_BEHIND_WOOD}
        title="Upgrade Plans Sealed · Coming Soon"
        subtitle="Cloud SaaS plans and checkout links will be revealed once Razorpay Payment Pages are connected."
      >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SAAS_PLANS.filter(p => p.edition === 'cloud').map(plan => {
          const isCurrent = plan.code === currentPlanCode && currentSub.status === 'active';
          const priceBreakdown = getCycleTotalMinor(plan.code, cycle, currency);
          const paymentPageUrl = getRazorpayPaymentPageUrl(plan.code, cycle, currency);
          return (
            <div
              key={plan.code}
              className={`enterprise-card p-5 flex flex-col justify-between gap-5 ${
                plan.isPopular ? 'border-[#0A84FF]/70 ring-1 ring-[#0A84FF]/30' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-base font-bold text-neutral-100">{plan.name}</span>
                  {plan.isPopular && (
                    <span className="px-2 py-0.5 rounded-full bg-[#0A84FF]/20 text-[#0A84FF] text-[10px] font-bold uppercase">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-display font-bold tabular-nums text-neutral-100">
                    {formatMoney(getDisplayMonthlyPrice(plan, cycle, currency), currency)}
                  </span>
                  <span className="text-neutral-400">/mo</span>
                </div>
                <div className="text-[11px] text-neutral-500">
                  Total today: {formatMinorMoney(priceBreakdown.totalMinor, currency)}
                  {currency === 'INR' ? ` (incl. ${SAAS_GST_RATE_PERCENT}% GST)` : ' (0% export GST)'}
                </div>
                <ul className="space-y-1.5 text-neutral-300 pt-1">
                  {plan.features.slice(0, 5).map(f => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                {paymentPageUrl && !isCurrent ? (
                  <a
                    href={paymentPageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[38px] px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Pay on Razorpay Page</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={isCurrent || busyPlan === plan.code}
                    onClick={() => handleStartCheckout(plan.code as Exclude<SaasPlanCode, 'community'>)}
                    className={`w-full min-h-[38px] px-4 py-2 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors ${
                      isCurrent
                        ? 'bg-emerald-950/50 border border-emerald-800 text-emerald-300 cursor-default'
                        : 'bg-[#0A84FF] hover:bg-[#0A84FF]/90 text-white'
                    }`}
                  >
                    {busyPlan === plan.code ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isCurrent ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <CreditCard className="w-4 h-4" />
                    )}
                    <span>{isCurrent ? 'Current Active Plan' : `Pay with Razorpay`}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      </WoodenCoverOverlay>

      {/* Sandbox Razorpay Checkout Modal */}
      {checkoutOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="enterprise-card w-full max-w-md overflow-hidden border-[#0A84FF]/60">
            <div className="bg-[#0B1F3B] px-5 py-4 flex items-center justify-between border-b border-neutral-800">
              <div className="space-y-0.5">
                <div className="text-[10px] uppercase tracking-wider text-sky-300 font-bold">
                  Razorpay Checkout · Sandbox Mode
                </div>
                <div className="text-sm font-bold text-white">{checkoutOrder.description}</div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOrder(null)}
                className="text-neutral-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-3.5 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-neutral-400">Order ID</span>
                  <span className="font-mono text-neutral-200">{checkoutOrder.orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Invoice</span>
                  <span className="font-mono text-neutral-200">{checkoutOrder.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Subtotal</span>
                  <span className="font-mono text-neutral-200">
                    {formatMinorMoney(checkoutOrder.subtotalMinor, checkoutOrder.currency)}
                  </span>
                </div>
                {checkoutOrder.taxMinor > 0 && (
                  <div className="flex justify-between">
                    <span className="text-neutral-400">GST ({checkoutOrder.gstRatePercent}%)</span>
                    <span className="font-mono text-neutral-200">
                      {formatMinorMoney(checkoutOrder.taxMinor, checkoutOrder.currency)}
                    </span>
                  </div>
                )}
                <div className="border-t border-neutral-800 pt-2 flex justify-between text-sm font-bold text-neutral-100">
                  <span>Total Payable</span>
                  <span className="font-mono">
                    {formatMinorMoney(checkoutOrder.amountMinor, checkoutOrder.currency)}
                  </span>
                </div>
              </div>

              <div className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-800/60 rounded-lg p-3 leading-relaxed">
                Running in Sandbox Mode because <code>RAZORPAY_KEY_ID</code> is not set in this environment. Set live/test keys on the FastAPI backend to open the live Razorpay UPI/Card Checkout widget.
              </div>

              <button
                type="button"
                disabled={verifying}
                onClick={handleConfirmSandboxPayment}
                className="w-full min-h-[42px] px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2"
              >
                {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>
                  {verifying
                    ? 'Verifying Signature...'
                    : `Simulate Verified Payment (${formatMinorMoney(checkoutOrder.amountMinor, checkoutOrder.currency)})`}
                </span>
              </button>

              <div className="text-[10px] text-neutral-500 flex items-center justify-center gap-1.5">
                <Lock className="w-3 h-3" />
                <span>HMAC-SHA256 verified server-side via /api/v1/billing/checkout/verify</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
