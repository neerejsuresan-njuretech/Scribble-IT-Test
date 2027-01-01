from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import (
    Base,
    TenantOwnedMixin,
    TimestampMixin,
    UUIDPrimaryKeyMixin,
)


class SubscriptionPlan(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    """Canonical global SaaS subscription tier catalog (Community / Starter / Growth / Enterprise)."""

    __tablename__ = "subscription_plans"
    __table_args__ = (
        CheckConstraint(
            "code IN ('community', 'starter', 'growth', 'enterprise')",
            name="ck_subscription_plans_code",
        ),
        CheckConstraint(
            "monthly_price_inr >= 0 AND annual_price_inr >= 0 AND monthly_price_usd >= 0 AND annual_price_usd >= 0",
            name="ck_subscription_plans_prices_nonneg",
        ),
    )

    code: Mapped[str] = mapped_column(String(32), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False)
    tagline: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    edition: Mapped[str] = mapped_column(String(24), nullable=False, default="cloud")  # self_hosted | cloud

    # Stored in minor currency units (paise for INR, cents for USD)
    monthly_price_inr: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    annual_price_inr: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    monthly_price_usd: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    annual_price_usd: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Quotas (-1 means unlimited)
    seat_limit: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    max_assets: Mapped[int] = mapped_column(Integer, nullable=False, default=250)
    max_daily_ai_calls: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    max_storage_gb: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    sla_uptime_percent: Mapped[str] = mapped_column(String(16), nullable=False, default="99.5%")

    included_modules: Mapped[dict[str, bool]] = mapped_column(JSONB, nullable=False, default=dict)
    features: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)

    # Optional Razorpay Plan IDs for recurring billing
    razorpay_plan_id_inr_monthly: Mapped[str | None] = mapped_column(String(96), nullable=True)
    razorpay_plan_id_inr_annual: Mapped[str | None] = mapped_column(String(96), nullable=True)
    razorpay_plan_id_usd_monthly: Mapped[str | None] = mapped_column(String(96), nullable=True)
    razorpay_plan_id_usd_annual: Mapped[str | None] = mapped_column(String(96), nullable=True)

    is_popular: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class OrganizationSubscription(UUIDPrimaryKeyMixin, TenantOwnedMixin, TimestampMixin, Base):
    """Per-organization active SaaS subscription record (PostgreSQL RLS enforced)."""

    __tablename__ = "organization_subscriptions"
    __table_args__ = (
        UniqueConstraint("organization_id", name="uq_org_subscriptions_org_id"),
        CheckConstraint(
            "billing_cycle IN ('monthly', 'annual')",
            name="ck_org_subscriptions_cycle",
        ),
        CheckConstraint(
            "currency IN ('INR', 'USD')",
            name="ck_org_subscriptions_currency",
        ),
        CheckConstraint(
            "status IN ('trialing', 'active', 'past_due', 'cancelled', 'paused')",
            name="ck_org_subscriptions_status",
        ),
        Index("ix_org_subscriptions_status_plan", "status", "plan_code"),
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    plan_code: Mapped[str] = mapped_column(
        String(32),
        ForeignKey("subscription_plans.code", ondelete="RESTRICT"),
        nullable=False,
        default="starter",
        index=True,
    )
    billing_cycle: Mapped[str] = mapped_column(String(16), nullable=False, default="monthly")
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="trialing", index=True)

    seat_limit: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    current_period_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    current_period_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    trial_ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancel_at_period_end: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    pending_plan_code: Mapped[str | None] = mapped_column(String(32), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    razorpay_customer_id: Mapped[str | None] = mapped_column(String(96), nullable=True, index=True)
    razorpay_subscription_id: Mapped[str | None] = mapped_column(String(96), nullable=True, index=True)

    extra_metadata: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)


class PaymentTransaction(UUIDPrimaryKeyMixin, TenantOwnedMixin, TimestampMixin, Base):
    """Tenant-scoped Razorpay payment orders, charges, and SaaS billing invoices (RLS enforced)."""

    __tablename__ = "payment_transactions"
    __table_args__ = (
        CheckConstraint(
            "status IN ('created', 'authorized', 'captured', 'failed', 'refunded')",
            name="ck_payment_transactions_status",
        ),
        CheckConstraint(
            "currency IN ('INR', 'USD')",
            name="ck_payment_transactions_currency",
        ),
        CheckConstraint(
            "amount_minor >= 0",
            name="ck_payment_transactions_amount_nonneg",
        ),
        Index("ix_payment_tx_org_created", "organization_id", "created_at"),
        Index("ix_payment_tx_razorpay_order", "razorpay_order_id"),
    )

    organization_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    subscription_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organization_subscriptions.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    invoice_number: Mapped[str] = mapped_column(String(64), nullable=False, unique=True, index=True)
    plan_code: Mapped[str] = mapped_column(String(32), nullable=False)
    billing_cycle: Mapped[str] = mapped_column(String(16), nullable=False, default="monthly")

    # Authoritative server-calculated amounts in minor units (paise/cents)
    subtotal_minor: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    tax_minor: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    amount_minor: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    currency: Mapped[str] = mapped_column(String(8), nullable=False, default="INR")
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="created", index=True)

    payment_provider: Mapped[str] = mapped_column(String(24), nullable=False, default="razorpay")
    razorpay_order_id: Mapped[str | None] = mapped_column(String(96), nullable=True, unique=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(96), nullable=True)
    razorpay_signature: Mapped[str | None] = mapped_column(String(256), nullable=True)

    description: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    billing_email: Mapped[str] = mapped_column(String(160), nullable=False, default="")
    line_items: Mapped[list[dict[str, Any]]] = mapped_column(JSONB, nullable=False, default=list)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)


class SubscriptionEvent(UUIDPrimaryKeyMixin, Base):
    """Append-only webhook and subscription lifecycle ledger with idempotency key."""

    __tablename__ = "subscription_events"
    __table_args__ = (
        Index("ix_subscription_events_org_created", "organization_id", "created_at"),
    )

    organization_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organizations.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    provider: Mapped[str] = mapped_column(String(24), nullable=False, default="razorpay")
    event_type: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    provider_event_id: Mapped[str] = mapped_column(String(128), nullable=False, unique=True, index=True)
    payload_summary: Mapped[dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)
    processed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
    )
