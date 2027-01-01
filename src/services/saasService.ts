import type {
  BillingCycle,
  BillingCurrency,
  PaymentTransactionRecord,
  SaasPlanCode,
} from '../types/itsm';
import { getCycleTotalMinor, SAAS_GST_RATE_PERCENT, SAAS_PLAN_BY_CODE } from '../data/saasPlans';

const USE_BACKEND_API =
  typeof import.meta !== 'undefined' &&
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_USE_BACKEND_API === 'true';

const API_BASE_URL = (
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL) ||
  ''
).replace(/\/+$/, '');

export interface RazorpayOrderPayload {
  transactionId: string;
  invoiceNumber: string;
  orderId: string;
  provider: 'razorpay' | 'sandbox';
  keyId: string | null;
  planCode: SaasPlanCode;
  billingCycle: BillingCycle;
  currency: BillingCurrency;
  subtotalMinor: number;
  taxMinor: number;
  amountMinor: number;
  gstRatePercent: number;
  organizationName: string;
  billingEmail: string;
  description: string;
}

export interface RazorpayVerifyResult {
  ok: boolean;
  paymentId: string;
  orderId: string;
  signature: string;
  provider: 'razorpay' | 'sandbox';
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (resp: unknown) => void) => void;
    };
  }
}

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise(resolve => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

function getAuthToken(): string | null {
  try {
    return localStorage.getItem('scribble_access_token');
  } catch {
    return null;
  }
}

export async function createRazorpayOrder(params: {
  planCode: Exclude<SaasPlanCode, 'community'>;
  billingCycle: BillingCycle;
  currency: BillingCurrency;
  organizationName: string;
  billingEmail: string;
}): Promise<RazorpayOrderPayload> {
  if (USE_BACKEND_API) {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/api/v1/billing/checkout/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        plan_code: params.planCode,
        billing_cycle: params.billingCycle,
        currency: params.currency,
      }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      throw new Error(errBody?.error?.message || `Checkout order failed (HTTP ${res.status})`);
    }
    const data = await res.json();
    return {
      transactionId: data.transaction_id,
      invoiceNumber: data.invoice_number,
      orderId: data.order_id,
      provider: data.provider,
      keyId: data.key_id,
      planCode: data.plan_code,
      billingCycle: data.billing_cycle,
      currency: data.currency,
      subtotalMinor: data.subtotal_minor,
      taxMinor: data.tax_minor,
      amountMinor: data.amount_minor,
      gstRatePercent: data.gst_rate_percent,
      organizationName: data.organization_name,
      billingEmail: data.billing_email,
      description: data.description,
    };
  }

  // Standalone / Demo sandbox order with identical authoritative pricing math
  const plan = SAAS_PLAN_BY_CODE[params.planCode];
  const { subtotalMinor, taxMinor, totalMinor } = getCycleTotalMinor(
    params.planCode,
    params.billingCycle,
    params.currency
  );
  const rand = Math.random().toString(16).slice(2, 10).toUpperCase();
  const yyyymm = new Date().toISOString().slice(0, 7).replace('-', '');
  return {
    transactionId: `tx_sbx_${rand}`,
    invoiceNumber: `INV-${yyyymm}-${rand.slice(0, 6)}`,
    orderId: `order_sbx_${rand.toLowerCase()}`,
    provider: 'sandbox',
    keyId: null,
    planCode: params.planCode,
    billingCycle: params.billingCycle,
    currency: params.currency,
    subtotalMinor,
    taxMinor,
    amountMinor: totalMinor,
    gstRatePercent: params.currency === 'INR' ? SAAS_GST_RATE_PERCENT : 0,
    organizationName: params.organizationName,
    billingEmail: params.billingEmail,
    description: `SCRIBBLE-IT ${plan.name} (${params.billingCycle} plan)`,
  };
}

export async function verifyRazorpayPayment(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  provider: 'razorpay' | 'sandbox';
}): Promise<boolean> {
  if (USE_BACKEND_API) {
    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/api/v1/billing/checkout/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        razorpay_order_id: params.orderId,
        razorpay_payment_id: params.paymentId,
        razorpay_signature: params.signature,
      }),
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => null);
      throw new Error(errBody?.error?.message || `Payment verification failed (HTTP ${res.status})`);
    }
    return true;
  }
  return params.paymentId.startsWith('pay_sbx_') && params.signature === 'sandbox_verified';
}

export async function submitBackendSaasSignup(payload: {
  companyName: string;
  companySlug: string;
  companyCode: string;
  domain: string;
  region: string;
  timezone: string;
  planCode: SaasPlanCode;
  billingCycle: BillingCycle;
  currency: BillingCurrency;
  fullName: string;
  email: string;
  password: string;
  jobTitle?: string;
}): Promise<{ ok: boolean; accessToken?: string; organizationId?: string; error?: string }> {
  if (!USE_BACKEND_API) {
    return { ok: true };
  }
  const res = await fetch(`${API_BASE_URL}/api/v1/billing/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      company_name: payload.companyName,
      company_slug: payload.companySlug,
      company_code: payload.companyCode,
      domain: payload.domain,
      region: payload.region,
      timezone: payload.timezone,
      plan_code: payload.planCode,
      billing_cycle: payload.billingCycle,
      currency: payload.currency,
      full_name: payload.fullName,
      email: payload.email,
      password: payload.password,
      job_title: payload.jobTitle || 'IT Director',
    }),
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    return { ok: false, error: errBody?.error?.message || `Signup failed (HTTP ${res.status})` };
  }
  const data = await res.json();
  if (data?.session?.access_token) {
    try {
      localStorage.setItem('scribble_access_token', data.session.access_token);
    } catch {
      // ignore storage errors
    }
  }
  return {
    ok: true,
    accessToken: data?.session?.access_token,
    organizationId: data?.organization_id,
  };
}

export function openLiveRazorpayCheckout(
  order: RazorpayOrderPayload,
  onSuccess: (result: RazorpayVerifyResult) => void,
  onFailure: (message: string) => void
): void {
  if (!window.Razorpay || !order.keyId) {
    onFailure('Razorpay Checkout SDK could not be loaded.');
    return;
  }
  const rz = new window.Razorpay({
    key: order.keyId,
    amount: order.amountMinor,
    currency: order.currency,
    name: 'SCRIBBLE-IT Cloud',
    description: order.description,
    order_id: order.orderId,
    prefill: {
      name: order.organizationName,
      email: order.billingEmail,
    },
    theme: { color: '#0A84FF' },
    handler: (resp: Record<string, string>) => {
      onSuccess({
        ok: true,
        orderId: resp.razorpay_order_id,
        paymentId: resp.razorpay_payment_id,
        signature: resp.razorpay_signature,
        provider: 'razorpay',
      });
    },
    modal: {
      ondismiss: () => onFailure('Payment cancelled by user.'),
    },
  });
  rz.on('payment.failed', (resp: unknown) => {
    const errMsg =
      (resp as { error?: { description?: string } })?.error?.description ||
      'Razorpay payment failed. Please try another method.';
    onFailure(errMsg);
  });
  rz.open();
}

export function buildSandboxTransaction(
  order: RazorpayOrderPayload,
  tenantId: string,
  paymentId: string
): PaymentTransactionRecord {
  const now = new Date().toISOString();
  return {
    id: order.transactionId,
    tenantId,
    invoiceNumber: order.invoiceNumber,
    planCode: order.planCode,
    billingCycle: order.billingCycle,
    subtotalMinor: order.subtotalMinor,
    taxMinor: order.taxMinor,
    amountMinor: order.amountMinor,
    currency: order.currency,
    status: 'captured',
    paymentProvider: order.provider,
    razorpayOrderId: order.orderId,
    razorpayPaymentId: paymentId,
    description: order.description,
    billingEmail: order.billingEmail,
    paidAt: now,
    createdAt: now,
  };
}

export const SAAS_STORAGE_KEY_SUBS = 'SCRIBBLE_SAAS_SUBSCRIPTIONS_V1';
export const SAAS_STORAGE_KEY_TXS = 'SCRIBBLE_SAAS_TRANSACTIONS_V1';

const TRIAL_WORKER_URL = (
  (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_TRIAL_WORKER_URL) ||
  ''
).replace(/\/+$/, '');

export interface CloudflareTrialRecord {
  tenantId: string;
  email: string;
  organizationName: string;
  planCode: string;
  status: 'trialing' | 'expired' | 'converted' | 'revoked';
  trialDays: number;
  startedAt: string;
  expiresAt: string;
  daysRemaining: number;
  hoursRemaining: number;
  isActive: boolean;
}

export function isCloudflareTrialWorkerEnabled(): boolean {
  return Boolean(TRIAL_WORKER_URL && /^https?:\/\//i.test(TRIAL_WORKER_URL));
}

export async function startCloudflareTrial(params: {
  tenantId?: string;
  email: string;
  organizationName: string;
  companyCode?: string;
  planCode?: SaasPlanCode;
}): Promise<{ ok: boolean; trial?: CloudflareTrialRecord; trialToken?: string | null; error?: string }> {
  if (!isCloudflareTrialWorkerEnabled()) {
    return { ok: false, error: 'VITE_TRIAL_WORKER_URL is not configured.' };
  }
  const res = await fetch(`${TRIAL_WORKER_URL}/api/trials/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    return { ok: false, error: err?.error || `Trial worker error (HTTP ${res.status})` };
  }
  const data = await res.json();
  return { ok: true, trial: data.trial, trialToken: data.trialToken };
}

export async function getCloudflareTrialStatus(params: {
  tenantId?: string;
  email?: string;
}): Promise<CloudflareTrialRecord | null> {
  if (!isCloudflareTrialWorkerEnabled()) return null;
  const qs = new URLSearchParams();
  if (params.tenantId) qs.set('tenantId', params.tenantId);
  if (params.email) qs.set('email', params.email);
  const res = await fetch(`${TRIAL_WORKER_URL}/api/trials/status?${qs.toString()}`);
  if (!res.ok) return null;
  const data = await res.json();
  return data.trial || null;
}

export function isBackendBillingEnabled(): boolean {
  return USE_BACKEND_API;
}
