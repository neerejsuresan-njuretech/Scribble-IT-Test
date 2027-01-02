import type {
  CheckoutOrderDto,
  PaymentTransactionDto,
  PaymentTransactionRecord,
  SubscriptionDto,
  TenantSubscription,
  TenantSubscriptionRowDto,
} from '@scribble-it/types';
import { defaultHttpClient, ScribbleHttpClient } from './httpClient';

export type { CheckoutOrderDto, PaymentTransactionDto, SubscriptionDto, TenantSubscriptionRowDto };

export function mapSubscriptionDto(
  dto: Omit<SubscriptionDto, 'current_period_start' | 'cancel_at_period_end' | 'updated_at'> &
    Partial<SubscriptionDto>,
): TenantSubscription {
  return {
    tenantId: dto.organization_id,
    planCode: dto.plan_code,
    billingCycle: dto.billing_cycle,
    currency: dto.currency,
    status: dto.status,
    seatLimit: dto.seat_limit,
    currentPeriodStart: dto.current_period_start || '',
    currentPeriodEnd: dto.current_period_end || '',
    trialEndsAt: dto.trial_ends_at,
    cancelAtPeriodEnd: dto.cancel_at_period_end ?? false,
    updatedAt: dto.updated_at || '',
  };
}

export function mapPaymentTransactionDto(dto: PaymentTransactionDto): PaymentTransactionRecord {
  return {
    id: dto.id,
    tenantId: dto.organization_id,
    invoiceNumber: dto.invoice_number,
    planCode: dto.plan_code,
    billingCycle: dto.billing_cycle,
    subtotalMinor: dto.subtotal_minor,
    taxMinor: dto.tax_minor,
    amountMinor: dto.amount_minor,
    currency: dto.currency,
    status: dto.status,
    paymentProvider: dto.payment_provider,
    razorpayOrderId: dto.razorpay_order_id || undefined,
    razorpayPaymentId: dto.razorpay_payment_id || undefined,
    description: dto.description,
    billingEmail: dto.billing_email,
    paidAt: dto.paid_at || undefined,
    createdAt: dto.created_at,
  };
}

export function createBillingApi(http: ScribbleHttpClient) {
  return {
    async getSubscription(): Promise<{ subscription: SubscriptionDto }> {
      return http.request('/billing/subscription');
    },
    async listTransactions(): Promise<PaymentTransactionDto[]> {
      return http.request('/billing/transactions');
    },
    async createOrder(payload: {
      plan_code: string;
      billing_cycle: string;
      currency: string;
    }): Promise<CheckoutOrderDto> {
      return http.request('/billing/checkout/order', { method: 'POST', body: payload });
    },
    async verifyPayment(payload: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }): Promise<SubscriptionDto> {
      return http.request('/billing/checkout/verify', { method: 'POST', body: payload });
    },
    async cancelSubscription(): Promise<SubscriptionDto> {
      return http.request('/billing/subscription/cancel', { method: 'POST', body: { immediate: false } });
    },
    async listTenantSubscriptions(): Promise<TenantSubscriptionRowDto[]> {
      return http.request('/billing/admin/tenants');
    },
    async setTenantPlan(
      organizationId: string,
      payload: { plan_code: string; status: string },
    ): Promise<SubscriptionDto> {
      return http.request(`/billing/admin/tenants/${organizationId}`, { method: 'PATCH', body: payload });
    },
  };
}

export const billingApi = createBillingApi(defaultHttpClient);
