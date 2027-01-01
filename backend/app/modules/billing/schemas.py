from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field

PlanCode = Literal["community", "starter", "growth", "enterprise"]
BillingCycle = Literal["monthly", "annual"]
BillingCurrency = Literal["INR", "USD"]


class SubscriptionPlanOut(BaseModel):
    code: str
    name: str
    tagline: str
    description: str
    edition: str
    monthly_price_inr: int
    annual_price_inr: int
    monthly_price_usd: int
    annual_price_usd: int
    seat_limit: int
    max_assets: int
    max_daily_ai_calls: int
    max_storage_gb: int
    sla_uptime_percent: str
    included_modules: dict[str, bool]
    features: list[str]
    is_popular: bool
    sort_order: int


class PlanCatalogResponse(BaseModel):
    items: list[SubscriptionPlanOut]
    gateway_provider: str = "razorpay"
    gateway_mode: str = "sandbox"
    gst_rate_percent: float = 18.0
    trial_days: int = 14


class SelfServeSignupRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    company_name: str = Field(min_length=2, max_length=160)
    company_slug: str = Field(min_length=2, max_length=96, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
    company_code: str = Field(min_length=2, max_length=48, pattern=r"^[A-Z0-9_-]+$")
    domain: str = Field(min_length=3, max_length=160)
    region: str = Field(default="asia-south1", max_length=64)
    timezone: str = Field(default="Asia/Kolkata", max_length=64)
    plan_code: PlanCode = "growth"
    billing_cycle: BillingCycle = "monthly"
    currency: BillingCurrency = "INR"
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=10, max_length=128)
    phone: str | None = Field(default=None, max_length=48)
    job_title: str | None = Field(default="IT Director", max_length=120)


class OrganizationSubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    plan_code: str
    billing_cycle: str
    currency: str
    status: str
    seat_limit: int
    current_period_start: datetime
    current_period_end: datetime | None
    trial_ends_at: datetime | None
    cancel_at_period_end: bool
    pending_plan_code: str | None
    cancelled_at: datetime | None
    razorpay_customer_id: str | None
    razorpay_subscription_id: str | None
    updated_at: datetime


class UsageMeterOut(BaseModel):
    seats_used: int
    seat_limit: int
    assets_used: int
    asset_limit: int
    ai_calls_today: int
    ai_daily_limit: int
    storage_used_gb: float
    storage_limit_gb: int


class PaymentTransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organization_id: uuid.UUID
    invoice_number: str
    plan_code: str
    billing_cycle: str
    subtotal_minor: int
    tax_minor: int
    amount_minor: int
    currency: str
    status: str
    payment_provider: str
    razorpay_order_id: str | None
    razorpay_payment_id: str | None
    description: str
    billing_email: str
    line_items: list[dict[str, Any]]
    paid_at: datetime | None
    failure_reason: str | None
    created_at: datetime


class SubscriptionOverviewResponse(BaseModel):
    subscription: OrganizationSubscriptionOut
    plan: SubscriptionPlanOut
    usage: UsageMeterOut
    gateway_mode: str
    razorpay_key_id: str | None
    recent_transactions: list[PaymentTransactionOut]


class CheckoutOrderRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_code: Literal["starter", "growth", "enterprise"]
    billing_cycle: BillingCycle = "monthly"
    currency: BillingCurrency = "INR"


class CheckoutOrderResponse(BaseModel):
    transaction_id: uuid.UUID
    invoice_number: str
    order_id: str
    provider: str
    key_id: str | None
    plan_code: str
    billing_cycle: str
    currency: str
    subtotal_minor: int
    tax_minor: int
    amount_minor: int
    gst_rate_percent: float
    organization_name: str
    billing_email: str
    description: str


class VerifyPaymentRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    razorpay_order_id: str = Field(min_length=4, max_length=96)
    razorpay_payment_id: str = Field(min_length=4, max_length=96)
    razorpay_signature: str = Field(min_length=8, max_length=256)


class CancelSubscriptionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    immediate: bool = False
    reason: str | None = Field(default=None, max_length=255)


class AdminPlanOverrideRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    plan_code: PlanCode
    status: Literal["trialing", "active", "past_due", "cancelled", "paused"] = "active"
    extend_trial_days: int | None = Field(default=None, ge=1, le=90)


class AdminTenantSubscriptionRow(BaseModel):
    organization_id: uuid.UUID
    organization_name: str
    company_code: str
    domain: str
    region: str
    plan_code: str
    billing_cycle: str
    currency: str
    status: str
    seats_used: int
    seat_limit: int
    mrr_inr_minor: int
    mrr_usd_minor: int
    trial_ends_at: datetime | None
    current_period_end: datetime | None
    razorpay_subscription_id: str | None


class AdminSaasMetricsResponse(BaseModel):
    total_organizations: int
    active_paying_orgs: int
    trialing_orgs: int
    past_due_orgs: int
    cancelled_orgs: int
    community_orgs: int
    mrr_inr_minor: int
    mrr_usd_minor: int
    arr_inr_minor: int
    arr_usd_minor: int
    plan_distribution: dict[str, int]
    gateway_mode: str
    webhook_configured: bool
    recent_events: list[dict[str, Any]]
