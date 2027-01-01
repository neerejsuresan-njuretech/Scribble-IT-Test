from __future__ import annotations

import json
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Request
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.exceptions import (
    AuthorizationError,
    ConflictError,
    NotFoundError,
    ValidationDomainError,
)
from app.core.permissions import PORTAL_SUPER_ADMIN
from app.core.security import (
    create_access_token,
    enforce_rate_limit,
    generate_opaque_token,
    hash_password,
    hash_token,
)
from app.core.tenant import AuthenticatedPrincipal
from app.db.models.audit import AuditLog
from app.db.models.billing import (
    OrganizationSubscription,
    PaymentTransaction,
    SubscriptionEvent,
    SubscriptionPlan,
)
from app.db.models.cmdb import Asset
from app.db.models.identity import OrganizationMembership, User, UserSession
from app.db.models.integrations import AiInteractionLog
from app.db.models.organizations import Organization
from app.db.session import enable_transaction_platform_lookup, set_transaction_tenant_context
from app.modules.audit.service import extract_client_ip, extract_user_agent
from app.modules.organizations.service import seed_organization_default_roles
from app.modules.billing.plans import (
    PLAN_CATALOG,
    PLAN_DISPLAY_NAMES,
    PLAN_MAP,
    compute_authoritative_price_minor,
    is_module_entitled,
    plan_to_dict,
)
from app.modules.billing.razorpay import RazorpayClient
from app.modules.billing.schemas import (
    AdminPlanOverrideRequest,
    AdminSaasMetricsResponse,
    AdminTenantSubscriptionRow,
    CancelSubscriptionRequest,
    CheckoutOrderRequest,
    CheckoutOrderResponse,
    OrganizationSubscriptionOut,
    PaymentTransactionOut,
    PlanCatalogResponse,
    SelfServeSignupRequest,
    SubscriptionOverviewResponse,
    SubscriptionPlanOut,
    UsageMeterOut,
    VerifyPaymentRequest,
)


def _generate_invoice_number() -> str:
    now = datetime.now(timezone.utc)
    return f"INV-{now:%Y%m}-{secrets.token_hex(3).upper()}"


class BillingService:
    """Open-Core Hybrid SaaS subscription, quota enforcement & Razorpay billing service."""

    @staticmethod
    async def list_public_plans(db: AsyncSession, *, settings: Settings) -> PlanCatalogResponse:
        razorpay = RazorpayClient(settings)
        rows = (
            await db.execute(
                select(SubscriptionPlan)
                .where(SubscriptionPlan.is_active.is_(True), SubscriptionPlan.is_public.is_(True))
                .order_by(SubscriptionPlan.sort_order.asc())
            )
        ).scalars().all()

        if rows:
            items = [SubscriptionPlanOut(**plan_to_dict(row)) for row in rows]
        else:
            # Safe fallback to canonical seed catalog if migration hasn't seeded yet
            items = [SubscriptionPlanOut(**plan_to_dict(seed)) for seed in PLAN_CATALOG]

        return PlanCatalogResponse(
            items=items,
            gateway_provider="razorpay",
            gateway_mode=razorpay.mode,
            gst_rate_percent=settings.saas_gst_rate_percent,
            trial_days=settings.saas_trial_days,
        )

    @staticmethod
    async def ensure_org_subscription(
        db: AsyncSession,
        *,
        organization_id: uuid.UUID,
        default_plan_code: str = "starter",
        default_currency: str = "INR",
        trial_days: int = 14,
    ) -> OrganizationSubscription:
        sub = (
            await db.execute(
                select(OrganizationSubscription).where(
                    OrganizationSubscription.organization_id == organization_id
                )
            )
        ).scalar_one_or_none()
        if sub is not None:
            return sub

        plan = PLAN_MAP.get(default_plan_code, PLAN_MAP["starter"])
        now = datetime.now(timezone.utc)
        trial_end = now + timedelta(days=trial_days) if plan.edition == "cloud" and trial_days > 0 else None
        sub = OrganizationSubscription(
            organization_id=organization_id,
            plan_code=plan.code,
            billing_cycle="monthly",
            currency=default_currency if default_currency in {"INR", "USD"} else "INR",
            status="trialing" if trial_end else "active",
            seat_limit=plan.seat_limit,
            current_period_start=now,
            current_period_end=trial_end or (now + timedelta(days=30)),
            trial_ends_at=trial_end,
            cancel_at_period_end=False,
        )
        db.add(sub)
        await db.flush()
        return sub

    @staticmethod
    async def compute_org_usage(
        db: AsyncSession,
        *,
        organization_id: uuid.UUID,
        plan_code: str,
    ) -> UsageMeterOut:
        plan = PLAN_MAP.get(plan_code, PLAN_MAP["starter"])
        seats_used = int(
            (
                await db.execute(
                    select(func.count(OrganizationMembership.id)).where(
                        OrganizationMembership.organization_id == organization_id,
                        OrganizationMembership.status == "active",
                        OrganizationMembership.deleted_at.is_(None),
                    )
                )
            ).scalar_one()
        )
        assets_used = int(
            (
                await db.execute(
                    select(func.count(Asset.id)).where(
                        Asset.organization_id == organization_id,
                        Asset.deleted_at.is_(None),
                    )
                )
            ).scalar_one()
        )
        day_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
        ai_calls_today = int(
            (
                await db.execute(
                    select(func.count(AiInteractionLog.id)).where(
                        AiInteractionLog.organization_id == organization_id,
                        AiInteractionLog.created_at >= day_start,
                    )
                )
            ).scalar_one()
        )
        return UsageMeterOut(
            seats_used=seats_used,
            seat_limit=plan.seat_limit,
            assets_used=assets_used,
            asset_limit=plan.max_assets,
            ai_calls_today=ai_calls_today,
            ai_daily_limit=plan.max_daily_ai_calls,
            storage_used_gb=round(max(0.1, (assets_used * 0.02) + (seats_used * 0.05)), 2),
            storage_limit_gb=plan.max_storage_gb,
        )

    @staticmethod
    def assert_module_entitled(plan_code: str, module_id: str) -> None:
        if not is_module_entitled(plan_code, module_id):
            raise AuthorizationError(
                f"Module '{module_id}' is not included in the '{plan_code}' plan. Upgrade in Billing to unlock it."
            )

    @staticmethod
    async def self_serve_signup(
        db: AsyncSession,
        *,
        payload: SelfServeSignupRequest,
        settings: Settings,
        request: Request | None = None,
    ) -> dict[str, Any]:
        """Provision a brand-new tenant organization, owner user, default roles, and 14-day Cloud trial."""
        if not settings.allow_self_serve_signup:
            raise AuthorizationError("New workspace sign-ups are turned off on this server.")

        email_norm = str(payload.email).lower().strip()
        client_ip = extract_client_ip(request) or email_norm
        await enforce_rate_limit(
            bucket="saas_signup", identifier=client_ip, max_requests=8, window_seconds=300
        )

        await enable_transaction_platform_lookup(db)

        dup_user = (
            await db.execute(
                select(User).where(User.email == email_norm, User.deleted_at.is_(None))
            )
        ).scalar_one_or_none()
        if dup_user is not None:
            raise ConflictError("An account with this email address already exists.")

        dup_org = (
            await db.execute(
                select(Organization).where(
                    (Organization.slug == payload.company_slug.lower())
                    | (Organization.company_code == payload.company_code.upper())
                )
            )
        ).scalar_one_or_none()
        if dup_org is not None:
            raise ConflictError("That workspace slug or Company ID is already taken.")

        plan = PLAN_MAP.get(payload.plan_code, PLAN_MAP["growth"])
        org = Organization(
            name=payload.company_name.strip(),
            slug=payload.company_slug.lower().strip(),
            company_code=payload.company_code.upper().strip(),
            domain=payload.domain.lower().strip(),
            plan=PLAN_DISPLAY_NAMES.get(plan.code, "Growth"),
            region=payload.region.strip(),
            timezone=payload.timezone.strip(),
            currency=payload.currency,
            primary_contact_email=email_norm,
            status="active",
            enabled_modules=dict(plan.included_modules),
        )
        db.add(org)
        await db.flush()

        roles_dict = await seed_organization_default_roles(db, org.id)
        owner_role = roles_dict.get("pol-super-admin") or roles_dict.get("pol-employee-ops")

        user = User(
            email=email_norm,
            password_hash=hash_password(payload.password),
            full_name=payload.full_name.strip(),
            phone=payload.phone,
            job_title=payload.job_title,
            status="active",
            email_verified=False,
            is_platform_super_admin=False,  # Tenant owner only; never grant platform root!
        )
        db.add(user)
        await db.flush()

        membership = OrganizationMembership(
            organization_id=org.id,
            user_id=user.id,
            portal_type=PORTAL_SUPER_ADMIN,
            clearance_tier="tenant_owner",
            status="active",
            sso_only=False,
            mfa_required=False,
            is_default=True,
            roles=[owner_role] if owner_role is not None else [],
        )
        db.add(membership)
        await db.flush()

        now = datetime.now(timezone.utc)
        trial_days = settings.saas_trial_days if plan.edition == "cloud" else 0
        trial_end = now + timedelta(days=trial_days) if trial_days > 0 else None

        sub = OrganizationSubscription(
            organization_id=org.id,
            plan_code=plan.code,
            billing_cycle=payload.billing_cycle,
            currency=payload.currency,
            status="trialing" if trial_end else "active",
            seat_limit=plan.seat_limit,
            current_period_start=now,
            current_period_end=trial_end or (now + timedelta(days=30)),
            trial_ends_at=trial_end,
            cancel_at_period_end=False,
        )
        db.add(sub)

        db.add(
            AuditLog(
                organization_id=org.id,
                actor_user_id=user.id,
                actor_email=email_norm,
                portal_type=PORTAL_SUPER_ADMIN,
                module="billing",
                action="saas_org_signup",
                target_type="organization",
                target_id=str(org.id),
                outcome="success",
                ip_address=client_ip,
                user_agent=extract_user_agent(request),
                detail=f"Self-serve SaaS workspace created on {plan.name} ({payload.billing_cycle}, {payload.currency}).",
                metadata_json={"plan_code": plan.code, "trial_days": trial_days},
            )
        )
        await db.flush()

        # Issue initial authenticated session tokens matching AuthService.login
        raw_refresh = generate_opaque_token(48)
        refresh_hash = hash_token(raw_refresh)
        session_row = UserSession(
            user_id=user.id,
            organization_id=org.id,
            membership_id=membership.id,
            portal_type=PORTAL_SUPER_ADMIN,
            auth_method="password",
            token_family_id=uuid.uuid4(),
            refresh_token_hash=refresh_hash,
            expires_at=now + timedelta(days=settings.refresh_token_ttl_days),
            last_used_at=now,
            ip_address=client_ip,
            user_agent=extract_user_agent(request),
            client_type="web",
            client_platform="web",
        )
        db.add(session_row)
        await db.flush()

        access_token, access_ttl = create_access_token(
            settings=settings,
            user_id=user.id,
            session_id=session_row.id,
            organization_id=org.id,
            membership_id=membership.id,
            portal_type=PORTAL_SUPER_ADMIN,
        )
        await set_transaction_tenant_context(db, org.id)

        return {
            "organization_id": str(org.id),
            "organization_name": org.name,
            "company_code": org.company_code,
            "slug": org.slug,
            "subscription": OrganizationSubscriptionOut.model_validate(sub).model_dump(mode="json"),
            "session": {
                "access_token": access_token,
                "refresh_token": raw_refresh,
                "token_type": "bearer",
                "expires_in": access_ttl,
                "session_id": str(session_row.id),
                "user_id": str(user.id),
                "email": user.email,
                "full_name": user.full_name,
                "organization_id": str(org.id),
                "organization_slug": org.slug,
                "portal_type": PORTAL_SUPER_ADMIN,
                "is_platform_super_admin": False,
            },
        }

    @staticmethod
    async def get_subscription_overview(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        settings: Settings,
    ) -> SubscriptionOverviewResponse:
        sub = await BillingService.ensure_org_subscription(
            db,
            organization_id=principal.organization_id,
            default_currency=settings.saas_default_currency,
            trial_days=settings.saas_trial_days,
        )
        plan_seed = PLAN_MAP.get(sub.plan_code, PLAN_MAP["starter"])
        usage = await BillingService.compute_org_usage(
            db,
            organization_id=principal.organization_id,
            plan_code=sub.plan_code,
        )
        tx_rows = (
            await db.execute(
                select(PaymentTransaction)
                .where(PaymentTransaction.organization_id == principal.organization_id)
                .order_by(PaymentTransaction.created_at.desc())
                .limit(20)
            )
        ).scalars().all()
        razorpay = RazorpayClient(settings)

        return SubscriptionOverviewResponse(
            subscription=OrganizationSubscriptionOut.model_validate(sub),
            plan=SubscriptionPlanOut(**plan_to_dict(plan_seed)),
            usage=usage,
            gateway_mode=razorpay.mode,
            razorpay_key_id=razorpay.public_key_id,
            recent_transactions=[PaymentTransactionOut.model_validate(t) for t in tx_rows],
        )

    @staticmethod
    async def create_checkout_order(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        payload: CheckoutOrderRequest,
        settings: Settings,
        request: Request | None = None,
    ) -> CheckoutOrderResponse:
        org = (
            await db.execute(
                select(Organization).where(Organization.id == principal.organization_id)
            )
        ).scalar_one_or_none()
        if org is None:
            raise NotFoundError("Organization not found.")

        sub = await BillingService.ensure_org_subscription(
            db,
            organization_id=principal.organization_id,
            default_currency=payload.currency,
            trial_days=settings.saas_trial_days,
        )
        plan = PLAN_MAP.get(payload.plan_code)
        if plan is None:
            raise ValidationDomainError(f"Unsupported plan: {payload.plan_code}")

        subtotal, tax, total = compute_authoritative_price_minor(
            plan_code=payload.plan_code,
            billing_cycle=payload.billing_cycle,
            currency=payload.currency,
            gst_rate_percent=settings.saas_gst_rate_percent,
        )
        invoice_number = _generate_invoice_number()
        description = f"SCRIBBLE-IT {plan.name} ({payload.billing_cycle.title()} Plan)"

        razorpay = RazorpayClient(settings)
        order = await razorpay.create_order(
            amount_minor=total,
            currency=payload.currency,
            receipt=invoice_number,
            notes={
                "organization_id": str(org.id),
                "plan_code": plan.code,
                "billing_cycle": payload.billing_cycle,
                "invoice_number": invoice_number,
            },
        )

        tx = PaymentTransaction(
            organization_id=org.id,
            subscription_id=sub.id,
            invoice_number=invoice_number,
            plan_code=plan.code,
            billing_cycle=payload.billing_cycle,
            subtotal_minor=subtotal,
            tax_minor=tax,
            amount_minor=total,
            currency=payload.currency,
            status="created",
            payment_provider=order.provider,
            razorpay_order_id=order.order_id,
            description=description,
            billing_email=org.primary_contact_email or principal.email,
            line_items=[
                {
                    "description": description,
                    "quantity": 1,
                    "unit_price_minor": subtotal,
                    "tax_minor": tax,
                    "total_minor": total,
                }
            ],
        )
        db.add(tx)
        await db.flush()

        db.add(
            AuditLog(
                organization_id=org.id,
                actor_user_id=principal.user_id,
                actor_email=principal.email,
                portal_type=principal.portal_type,
                module="billing",
                action="razorpay_order_created",
                target_type="payment_transaction",
                target_id=str(tx.id),
                outcome="success",
                ip_address=extract_client_ip(request),
                user_agent=extract_user_agent(request),
                detail=f"Created {order.provider} order {order.order_id} for {plan.name} ({total} {payload.currency}).",
            )
        )
        return CheckoutOrderResponse(
            transaction_id=tx.id,
            invoice_number=invoice_number,
            order_id=order.order_id,
            provider=order.provider,
            key_id=order.key_id,
            plan_code=plan.code,
            billing_cycle=payload.billing_cycle,
            currency=payload.currency,
            subtotal_minor=subtotal,
            tax_minor=tax,
            amount_minor=total,
            gst_rate_percent=settings.saas_gst_rate_percent if payload.currency == "INR" else 0.0,
            organization_name=org.name,
            billing_email=tx.billing_email,
            description=description,
        )

    @staticmethod
    async def verify_payment_and_activate(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        payload: VerifyPaymentRequest,
        settings: Settings,
        request: Request | None = None,
    ) -> OrganizationSubscriptionOut:
        tx = (
            await db.execute(
                select(PaymentTransaction).where(
                    PaymentTransaction.razorpay_order_id == payload.razorpay_order_id,
                    PaymentTransaction.organization_id == principal.organization_id,
                )
            )
        ).scalar_one_or_none()
        if tx is None:
            raise NotFoundError("Payment order not found for this organization.")

        if tx.status == "captured":
            # Idempotent re-verification
            sub_existing = (
                await db.execute(
                    select(OrganizationSubscription).where(
                        OrganizationSubscription.organization_id == principal.organization_id
                    )
                )
            ).scalar_one()
            return OrganizationSubscriptionOut.model_validate(sub_existing)

        razorpay = RazorpayClient(settings)
        valid = razorpay.verify_payment_signature(
            order_id=payload.razorpay_order_id,
            payment_id=payload.razorpay_payment_id,
            signature=payload.razorpay_signature,
            provider=tx.payment_provider,
        )
        if not valid:
            tx.status = "failed"
            tx.failure_reason = "Invalid Razorpay HMAC-SHA256 signature."
            await db.flush()
            raise AuthorizationError("Payment signature verification failed.")

        now = datetime.now(timezone.utc)
        period_days = 365 if tx.billing_cycle == "annual" else 30
        plan = PLAN_MAP.get(tx.plan_code, PLAN_MAP["starter"])

        tx.status = "captured"
        tx.razorpay_payment_id = payload.razorpay_payment_id
        tx.razorpay_signature = payload.razorpay_signature
        tx.paid_at = now

        sub = await BillingService.ensure_org_subscription(
            db,
            organization_id=principal.organization_id,
            default_plan_code=plan.code,
            default_currency=tx.currency,
            trial_days=0,
        )
        sub.plan_code = plan.code
        sub.billing_cycle = tx.billing_cycle
        sub.currency = tx.currency
        sub.status = "active"
        sub.seat_limit = plan.seat_limit
        sub.current_period_start = now
        sub.current_period_end = now + timedelta(days=period_days)
        sub.trial_ends_at = None
        sub.cancel_at_period_end = False
        sub.pending_plan_code = None

        org = (
            await db.execute(
                select(Organization).where(Organization.id == principal.organization_id)
            )
        ).scalar_one_or_none()
        if org is not None:
            org.plan = PLAN_DISPLAY_NAMES.get(plan.code, "Enterprise")
            org.currency = tx.currency
            org.enabled_modules = {**org.enabled_modules, **plan.included_modules}

        db.add(
            AuditLog(
                organization_id=principal.organization_id,
                actor_user_id=principal.user_id,
                actor_email=principal.email,
                portal_type=principal.portal_type,
                module="billing",
                action="subscription_activated",
                target_type="organization_subscription",
                target_id=str(sub.id),
                outcome="success",
                ip_address=extract_client_ip(request),
                user_agent=extract_user_agent(request),
                detail=f"Activated {plan.name} ({tx.billing_cycle}) via {tx.payment_provider} payment {payload.razorpay_payment_id}.",
            )
        )
        await db.flush()
        return OrganizationSubscriptionOut.model_validate(sub)

    @staticmethod
    async def cancel_subscription(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        payload: CancelSubscriptionRequest,
        request: Request | None = None,
    ) -> OrganizationSubscriptionOut:
        sub = (
            await db.execute(
                select(OrganizationSubscription).where(
                    OrganizationSubscription.organization_id == principal.organization_id
                )
            )
        ).scalar_one_or_none()
        if sub is None:
            raise NotFoundError("No active subscription found.")

        now = datetime.now(timezone.utc)
        if payload.immediate:
            sub.status = "cancelled"
            sub.cancelled_at = now
            sub.cancel_at_period_end = False
            sub.plan_code = "community"
        else:
            sub.cancel_at_period_end = True
            sub.cancelled_at = now

        db.add(
            AuditLog(
                organization_id=principal.organization_id,
                actor_user_id=principal.user_id,
                actor_email=principal.email,
                portal_type=principal.portal_type,
                module="billing",
                action="subscription_cancelled" if payload.immediate else "subscription_cancel_scheduled",
                target_type="organization_subscription",
                target_id=str(sub.id),
                outcome="success",
                ip_address=extract_client_ip(request),
                user_agent=extract_user_agent(request),
                detail=payload.reason or "Subscription cancellation requested by tenant admin.",
            )
        )
        await db.flush()
        return OrganizationSubscriptionOut.model_validate(sub)

    @staticmethod
    async def handle_razorpay_webhook(
        db: AsyncSession,
        *,
        raw_body: bytes,
        signature_header: str,
        settings: Settings,
    ) -> dict[str, Any]:
        razorpay = RazorpayClient(settings)
        if not razorpay.verify_webhook_signature(
            raw_body=raw_body, signature_header=signature_header
        ):
            raise AuthorizationError("Invalid Razorpay webhook signature.")

        try:
            event_payload = json.loads(raw_body.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            raise ValidationDomainError(f"Malformed webhook payload: {exc}") from exc

        event_type = str(event_payload.get("event") or "unknown")
        provider_event_id = str(
            event_payload.get("event_id")
            or f"{event_type}:{event_payload.get('created_at', secrets.token_hex(6))}"
        )

        # Strict idempotency check
        await enable_transaction_platform_lookup(db)
        existing_event = (
            await db.execute(
                select(SubscriptionEvent).where(
                    SubscriptionEvent.provider_event_id == provider_event_id
                )
            )
        ).scalar_one_or_none()
        if existing_event is not None:
            return {"status": "duplicate_ignored", "event_id": provider_event_id}

        payment_entity = (
            event_payload.get("payload", {}).get("payment", {}).get("entity", {})
        )
        order_id = payment_entity.get("order_id")
        payment_id = payment_entity.get("id")
        org_id: uuid.UUID | None = None

        if order_id:
            tx = (
                await db.execute(
                    select(PaymentTransaction).where(
                        PaymentTransaction.razorpay_order_id == str(order_id)
                    )
                )
            ).scalar_one_or_none()
            if tx is not None:
                org_id = tx.organization_id
                if event_type == "payment.captured" and tx.status != "captured":
                    now = datetime.now(timezone.utc)
                    tx.status = "captured"
                    tx.razorpay_payment_id = str(payment_id) if payment_id else tx.razorpay_payment_id
                    tx.paid_at = now
                    sub = (
                        await db.execute(
                            select(OrganizationSubscription).where(
                                OrganizationSubscription.organization_id == tx.organization_id
                            )
                        )
                    ).scalar_one_or_none()
                    if sub is not None:
                        period_days = 365 if tx.billing_cycle == "annual" else 30
                        sub.status = "active"
                        sub.plan_code = tx.plan_code
                        sub.current_period_start = now
                        sub.current_period_end = now + timedelta(days=period_days)
                elif event_type == "payment.failed":
                    tx.status = "failed"
                    tx.failure_reason = str(payment_entity.get("error_description") or "Payment failed")

        db.add(
            SubscriptionEvent(
                organization_id=org_id,
                provider="razorpay",
                event_type=event_type,
                provider_event_id=provider_event_id,
                payload_summary={
                    "event": event_type,
                    "order_id": order_id,
                    "payment_id": payment_id,
                },
            )
        )
        await db.flush()
        return {"status": "processed", "event_id": provider_event_id, "event_type": event_type}

    @staticmethod
    async def get_admin_saas_metrics(
        db: AsyncSession,
        *,
        settings: Settings,
    ) -> AdminSaasMetricsResponse:
        await enable_transaction_platform_lookup(db)
        orgs = (
            await db.execute(select(Organization).where(Organization.deleted_at.is_(None)))
        ).scalars().all()
        subs = (await db.execute(select(OrganizationSubscription))).scalars().all()
        sub_by_org = {s.organization_id: s for s in subs}

        active_paying = trialing = past_due = cancelled = community = 0
        mrr_inr = mrr_usd = 0
        distribution: dict[str, int] = {"community": 0, "starter": 0, "growth": 0, "enterprise": 0}

        for org in orgs:
            sub = sub_by_org.get(org.id)
            plan_code = sub.plan_code if sub else "community"
            distribution[plan_code] = distribution.get(plan_code, 0) + 1
            plan = PLAN_MAP.get(plan_code, PLAN_MAP["community"])

            if sub is None or plan_code == "community":
                community += 1
                continue
            if sub.status == "active":
                active_paying += 1
                if sub.currency == "INR":
                    monthly = (plan.annual_price_inr // 12) if sub.billing_cycle == "annual" else plan.monthly_price_inr
                    mrr_inr += monthly
                else:
                    monthly = (plan.annual_price_usd // 12) if sub.billing_cycle == "annual" else plan.monthly_price_usd
                    mrr_usd += monthly
            elif sub.status == "trialing":
                trialing += 1
            elif sub.status == "past_due":
                past_due += 1
            elif sub.status == "cancelled":
                cancelled += 1

        events = (
            await db.execute(
                select(SubscriptionEvent).order_by(SubscriptionEvent.created_at.desc()).limit(20)
            )
        ).scalars().all()
        razorpay = RazorpayClient(settings)

        return AdminSaasMetricsResponse(
            total_organizations=len(orgs),
            active_paying_orgs=active_paying,
            trialing_orgs=trialing,
            past_due_orgs=past_due,
            cancelled_orgs=cancelled,
            community_orgs=community,
            mrr_inr_minor=mrr_inr,
            mrr_usd_minor=mrr_usd,
            arr_inr_minor=mrr_inr * 12,
            arr_usd_minor=mrr_usd * 12,
            plan_distribution=distribution,
            gateway_mode=razorpay.mode,
            webhook_configured=razorpay.is_webhook_configured,
            recent_events=[
                {
                    "id": str(ev.id),
                    "event_type": ev.event_type,
                    "provider": ev.provider,
                    "organization_id": str(ev.organization_id) if ev.organization_id else None,
                    "created_at": ev.created_at.isoformat(),
                }
                for ev in events
            ],
        )

    @staticmethod
    async def list_admin_tenant_subscriptions(
        db: AsyncSession,
    ) -> list[AdminTenantSubscriptionRow]:
        await enable_transaction_platform_lookup(db)
        orgs = (
            await db.execute(select(Organization).where(Organization.deleted_at.is_(None)))
        ).scalars().all()
        subs = (await db.execute(select(OrganizationSubscription))).scalars().all()
        sub_by_org = {s.organization_id: s for s in subs}

        rows: list[AdminTenantSubscriptionRow] = []
        for org in orgs:
            sub = sub_by_org.get(org.id)
            plan_code = sub.plan_code if sub else "community"
            plan = PLAN_MAP.get(plan_code, PLAN_MAP["community"])
            seats_used = int(
                (
                    await db.execute(
                        select(func.count(OrganizationMembership.id)).where(
                            OrganizationMembership.organization_id == org.id,
                            OrganizationMembership.status == "active",
                            OrganizationMembership.deleted_at.is_(None),
                        )
                    )
                ).scalar_one()
            )
            mrr_inr = 0
            mrr_usd = 0
            if sub and sub.status == "active":
                if sub.currency == "INR":
                    mrr_inr = (plan.annual_price_inr // 12) if sub.billing_cycle == "annual" else plan.monthly_price_inr
                else:
                    mrr_usd = (plan.annual_price_usd // 12) if sub.billing_cycle == "annual" else plan.monthly_price_usd

            rows.append(
                AdminTenantSubscriptionRow(
                    organization_id=org.id,
                    organization_name=org.name,
                    company_code=org.company_code,
                    domain=org.domain,
                    region=org.region,
                    plan_code=plan_code,
                    billing_cycle=sub.billing_cycle if sub else "monthly",
                    currency=sub.currency if sub else org.currency,
                    status=sub.status if sub else "active",
                    seats_used=seats_used,
                    seat_limit=sub.seat_limit if sub else plan.seat_limit,
                    mrr_inr_minor=mrr_inr,
                    mrr_usd_minor=mrr_usd,
                    trial_ends_at=sub.trial_ends_at if sub else None,
                    current_period_end=sub.current_period_end if sub else None,
                    razorpay_subscription_id=sub.razorpay_subscription_id if sub else None,
                )
            )
        return rows

    @staticmethod
    async def admin_override_tenant_plan(
        db: AsyncSession,
        *,
        organization_id: uuid.UUID,
        payload: AdminPlanOverrideRequest,
        principal: AuthenticatedPrincipal,
    ) -> OrganizationSubscriptionOut:
        await enable_transaction_platform_lookup(db)
        org = (
            await db.execute(select(Organization).where(Organization.id == organization_id))
        ).scalar_one_or_none()
        if org is None:
            raise NotFoundError("Organization not found.")

        sub = await BillingService.ensure_org_subscription(
            db, organization_id=organization_id, default_plan_code=payload.plan_code, trial_days=0
        )
        plan = PLAN_MAP[payload.plan_code]
        sub.plan_code = payload.plan_code
        sub.status = payload.status
        sub.seat_limit = plan.seat_limit
        if payload.extend_trial_days:
            base = sub.trial_ends_at or datetime.now(timezone.utc)
            sub.trial_ends_at = base + timedelta(days=payload.extend_trial_days)
            sub.status = "trialing"

        org.plan = PLAN_DISPLAY_NAMES.get(payload.plan_code, "Enterprise")
        org.enabled_modules = {**org.enabled_modules, **plan.included_modules}

        db.add(
            AuditLog(
                organization_id=organization_id,
                actor_user_id=principal.user_id,
                actor_email=principal.email,
                portal_type=principal.portal_type,
                module="billing",
                action="admin_plan_override",
                target_type="organization_subscription",
                target_id=str(sub.id),
                outcome="success",
                detail=f"Super Admin updated plan to {plan.name} ({sub.status}).",
            )
        )
        await db.flush()
        return OrganizationSubscriptionOut.model_validate(sub)
