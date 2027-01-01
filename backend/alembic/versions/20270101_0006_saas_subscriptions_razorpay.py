"""SaaS subscriptions, plan catalog, Razorpay payment transactions, and webhook event ledger with RLS.

Revision ID: 20270101_0006
Revises: 20261126_0005
Create Date: 2027-01-01 12:00:00+00:00
"""

from __future__ import annotations

import json
import uuid

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "20270101_0006"
down_revision = "20261126_0005"
branch_labels = None
depends_on = None

TENANT_SCOPED_TABLES = (
    "organization_subscriptions",
    "payment_transactions",
)


def upgrade() -> None:
    # 1. Global SaaS plan catalog
    op.create_table(
        "subscription_plans",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column("code", sa.String(32), nullable=False, unique=True),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("tagline", sa.String(200), nullable=False, server_default=sa.text("''")),
        sa.Column("description", sa.Text(), nullable=False, server_default=sa.text("''")),
        sa.Column("edition", sa.String(24), nullable=False, server_default=sa.text("'cloud'")),
        sa.Column("monthly_price_inr", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("annual_price_inr", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("monthly_price_usd", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("annual_price_usd", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("seat_limit", sa.Integer(), nullable=False, server_default=sa.text("15")),
        sa.Column("max_assets", sa.Integer(), nullable=False, server_default=sa.text("250")),
        sa.Column("max_daily_ai_calls", sa.Integer(), nullable=False, server_default=sa.text("25")),
        sa.Column("max_storage_gb", sa.Integer(), nullable=False, server_default=sa.text("10")),
        sa.Column("sla_uptime_percent", sa.String(16), nullable=False, server_default=sa.text("'99.5%'")),
        sa.Column("included_modules", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("features", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("razorpay_plan_id_inr_monthly", sa.String(96), nullable=True),
        sa.Column("razorpay_plan_id_inr_annual", sa.String(96), nullable=True),
        sa.Column("razorpay_plan_id_usd_monthly", sa.String(96), nullable=True),
        sa.Column("razorpay_plan_id_usd_annual", sa.String(96), nullable=True),
        sa.Column("is_popular", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "code IN ('community', 'starter', 'growth', 'enterprise')",
            name="ck_subscription_plans_code",
        ),
        sa.CheckConstraint(
            "monthly_price_inr >= 0 AND annual_price_inr >= 0 AND monthly_price_usd >= 0 AND annual_price_usd >= 0",
            name="ck_subscription_plans_prices_nonneg",
        ),
    )
    op.create_index("ix_subscription_plans_code", "subscription_plans", ["code"], unique=True)

    # 2. Organization subscriptions (RLS enforced)
    op.create_table(
        "organization_subscriptions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "plan_code",
            sa.String(32),
            sa.ForeignKey("subscription_plans.code", ondelete="RESTRICT"),
            nullable=False,
            server_default=sa.text("'starter'"),
        ),
        sa.Column("billing_cycle", sa.String(16), nullable=False, server_default=sa.text("'monthly'")),
        sa.Column("currency", sa.String(8), nullable=False, server_default=sa.text("'INR'")),
        sa.Column("status", sa.String(24), nullable=False, server_default=sa.text("'trialing'")),
        sa.Column("seat_limit", sa.Integer(), nullable=False, server_default=sa.text("15")),
        sa.Column("current_period_start", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("current_period_end", sa.DateTime(timezone=True), nullable=True),
        sa.Column("trial_ends_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cancel_at_period_end", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("pending_plan_code", sa.String(32), nullable=True),
        sa.Column("cancelled_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("razorpay_customer_id", sa.String(96), nullable=True),
        sa.Column("razorpay_subscription_id", sa.String(96), nullable=True),
        sa.Column("extra_metadata", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("organization_id", name="uq_org_subscriptions_org_id"),
        sa.CheckConstraint("billing_cycle IN ('monthly', 'annual')", name="ck_org_subscriptions_cycle"),
        sa.CheckConstraint("currency IN ('INR', 'USD')", name="ck_org_subscriptions_currency"),
        sa.CheckConstraint(
            "status IN ('trialing', 'active', 'past_due', 'cancelled', 'paused')",
            name="ck_org_subscriptions_status",
        ),
    )
    op.create_index("ix_org_subscriptions_status_plan", "organization_subscriptions", ["status", "plan_code"])

    # 3. Payment transactions (RLS enforced)
    op.create_table(
        "payment_transactions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "subscription_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organization_subscriptions.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("invoice_number", sa.String(64), nullable=False, unique=True),
        sa.Column("plan_code", sa.String(32), nullable=False),
        sa.Column("billing_cycle", sa.String(16), nullable=False, server_default=sa.text("'monthly'")),
        sa.Column("subtotal_minor", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("tax_minor", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("amount_minor", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("currency", sa.String(8), nullable=False, server_default=sa.text("'INR'")),
        sa.Column("status", sa.String(24), nullable=False, server_default=sa.text("'created'")),
        sa.Column("payment_provider", sa.String(24), nullable=False, server_default=sa.text("'razorpay'")),
        sa.Column("razorpay_order_id", sa.String(96), nullable=True, unique=True),
        sa.Column("razorpay_payment_id", sa.String(96), nullable=True),
        sa.Column("razorpay_signature", sa.String(256), nullable=True),
        sa.Column("description", sa.String(255), nullable=False, server_default=sa.text("''")),
        sa.Column("billing_email", sa.String(160), nullable=False, server_default=sa.text("''")),
        sa.Column("line_items", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("failure_reason", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "status IN ('created', 'authorized', 'captured', 'failed', 'refunded')",
            name="ck_payment_transactions_status",
        ),
        sa.CheckConstraint("currency IN ('INR', 'USD')", name="ck_payment_transactions_currency"),
        sa.CheckConstraint("amount_minor >= 0", name="ck_payment_transactions_amount_nonneg"),
    )
    op.create_index("ix_payment_tx_org_created", "payment_transactions", ["organization_id", "created_at"])
    op.create_index("ix_payment_tx_razorpay_order", "payment_transactions", ["razorpay_order_id"])

    # 4. Idempotent Razorpay webhook & subscription event ledger
    op.create_table(
        "subscription_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column(
            "organization_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("organizations.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("provider", sa.String(24), nullable=False, server_default=sa.text("'razorpay'")),
        sa.Column("event_type", sa.String(80), nullable=False),
        sa.Column("provider_event_id", sa.String(128), nullable=False, unique=True),
        sa.Column("payload_summary", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("processed_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_subscription_events_org_created", "subscription_events", ["organization_id", "created_at"])

    # 5. Seed canonical Open-Core Hybrid SaaS plan catalog
    from app.modules.billing.plans import PLAN_CATALOG

    plans_table = sa.table(
        "subscription_plans",
        sa.column("id", postgresql.UUID(as_uuid=True)),
        sa.column("code", sa.String),
        sa.column("name", sa.String),
        sa.column("tagline", sa.String),
        sa.column("description", sa.Text),
        sa.column("edition", sa.String),
        sa.column("monthly_price_inr", sa.Integer),
        sa.column("annual_price_inr", sa.Integer),
        sa.column("monthly_price_usd", sa.Integer),
        sa.column("annual_price_usd", sa.Integer),
        sa.column("seat_limit", sa.Integer),
        sa.column("max_assets", sa.Integer),
        sa.column("max_daily_ai_calls", sa.Integer),
        sa.column("max_storage_gb", sa.Integer),
        sa.column("sla_uptime_percent", sa.String),
        sa.column("included_modules", postgresql.JSONB),
        sa.column("features", postgresql.JSONB),
        sa.column("is_popular", sa.Boolean),
        sa.column("is_active", sa.Boolean),
        sa.column("is_public", sa.Boolean),
        sa.column("sort_order", sa.Integer),
    )
    op.bulk_insert(
        plans_table,
        [
            {
                "id": uuid.uuid5(uuid.NAMESPACE_DNS, f"scribble-it.plan.{p.code}"),
                "code": p.code,
                "name": p.name,
                "tagline": p.tagline,
                "description": p.description,
                "edition": p.edition,
                "monthly_price_inr": p.monthly_price_inr,
                "annual_price_inr": p.annual_price_inr,
                "monthly_price_usd": p.monthly_price_usd,
                "annual_price_usd": p.annual_price_usd,
                "seat_limit": p.seat_limit,
                "max_assets": p.max_assets,
                "max_daily_ai_calls": p.max_daily_ai_calls,
                "max_storage_gb": p.max_storage_gb,
                "sla_uptime_percent": p.sla_uptime_percent,
                "included_modules": p.included_modules,
                "features": p.features,
                "is_popular": p.is_popular,
                "is_active": True,
                "is_public": True,
                "sort_order": p.sort_order,
            }
            for p in PLAN_CATALOG
        ],
    )
    _ = json

    # 6. Enable & FORCE Row-Level Security on tenant-scoped billing tables
    for table in TENANT_SCOPED_TABLES:
        op.execute(
            f"""
            CREATE TRIGGER trg_{table}_updated_at
            BEFORE UPDATE ON {table}
            FOR EACH ROW
            EXECUTE FUNCTION app.set_updated_at();
            """
        )
        op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
        op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY;")
        op.execute(
            f"""
            CREATE POLICY {table}_tenant_isolation ON {table}
            USING (
                app.is_rls_bypassed()
                OR organization_id = app.current_organization_id()
            )
            WITH CHECK (
                app.is_rls_bypassed()
                OR organization_id = app.current_organization_id()
            );
            """
        )

    op.execute(
        """
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scribble_app') THEN
                GRANT SELECT ON subscription_plans TO scribble_app;
                GRANT SELECT, INSERT, UPDATE, DELETE ON
                    organization_subscriptions,
                    payment_transactions,
                    subscription_events
                TO scribble_app;
            END IF;
        END $$;
        """
    )


def downgrade() -> None:
    for table in reversed(TENANT_SCOPED_TABLES):
        op.execute(f"DROP POLICY IF EXISTS {table}_tenant_isolation ON {table};")
        op.execute(f"ALTER TABLE {table} NO FORCE ROW LEVEL SECURITY;")
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")
        op.execute(f"DROP TRIGGER IF EXISTS trg_{table}_updated_at ON {table};")
        op.drop_table(table)

    op.drop_table("subscription_events")
    op.drop_table("subscription_plans")
