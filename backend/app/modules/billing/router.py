from __future__ import annotations

import uuid
from typing import Any

from fastapi import APIRouter, Depends, Header, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.tenant import (
    AuthenticatedPrincipal,
    get_current_principal,
    require_any_permission,
    require_super_admin,
)
from app.db.session import get_db_session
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
    UsageMeterOut,
    VerifyPaymentRequest,
)
from app.modules.billing.service import BillingService

router = APIRouter(prefix="/billing", tags=["SaaS Billing & Subscriptions"])


@router.get("/plans", response_model=PlanCatalogResponse)
async def list_public_plans(
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> PlanCatalogResponse:
    """Public SaaS pricing catalog (Open-Core Community + Cloud SaaS tiers)."""
    return await BillingService.list_public_plans(db, settings=settings)


@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def self_serve_signup(
    payload: SelfServeSignupRequest,
    request: Request,
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Self-serve organization onboarding wizard endpoint with automatic 14-day trial."""
    return await BillingService.self_serve_signup(
        db,
        payload=payload,
        settings=settings,
        request=request,
    )


@router.get("/subscription", response_model=SubscriptionOverviewResponse)
async def get_subscription_overview(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> SubscriptionOverviewResponse:
    return await BillingService.get_subscription_overview(
        db, principal=principal, settings=settings
    )


@router.get("/usage", response_model=UsageMeterOut)
async def get_usage_meters(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> UsageMeterOut:
    sub = await BillingService.ensure_org_subscription(
        db,
        organization_id=principal.organization_id,
        default_currency=settings.saas_default_currency,
        trial_days=settings.saas_trial_days,
    )
    return await BillingService.compute_org_usage(
        db,
        organization_id=principal.organization_id,
        plan_code=sub.plan_code,
    )


@router.get("/transactions", response_model=list[PaymentTransactionOut])
async def list_transactions(
    principal: AuthenticatedPrincipal = Depends(require_any_permission("billing:read", "tenants:admin")),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> list[PaymentTransactionOut]:
    overview = await BillingService.get_subscription_overview(
        db, principal=principal, settings=settings
    )
    return overview.recent_transactions


@router.post("/checkout/order", response_model=CheckoutOrderResponse, status_code=status.HTTP_201_CREATED)
async def create_checkout_order(
    payload: CheckoutOrderRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_any_permission("billing:read", "tenants:admin")),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> CheckoutOrderResponse:
    """Create a Razorpay order with authoritative server-side INR/USD pricing & GST."""
    return await BillingService.create_checkout_order(
        db,
        principal=principal,
        payload=payload,
        settings=settings,
        request=request,
    )


@router.post("/checkout/verify", response_model=OrganizationSubscriptionOut)
async def verify_payment(
    payload: VerifyPaymentRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_any_permission("billing:read", "tenants:admin")),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> OrganizationSubscriptionOut:
    """Verify Razorpay HMAC-SHA256 payment signature and activate subscription."""
    return await BillingService.verify_payment_and_activate(
        db,
        principal=principal,
        payload=payload,
        settings=settings,
        request=request,
    )


@router.post("/subscription/cancel", response_model=OrganizationSubscriptionOut)
async def cancel_subscription(
    payload: CancelSubscriptionRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_any_permission("billing:read", "tenants:admin")),
    db: AsyncSession = Depends(get_db_session),
) -> OrganizationSubscriptionOut:
    return await BillingService.cancel_subscription(
        db,
        principal=principal,
        payload=payload,
        request=request,
    )


@router.post("/webhooks/razorpay")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default="", alias="X-Razorpay-Signature"),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Receive and verify signed Razorpay webhooks idempotently."""
    raw_body = await request.body()
    return await BillingService.handle_razorpay_webhook(
        db,
        raw_body=raw_body,
        signature_header=x_razorpay_signature,
        settings=settings,
    )


@router.get("/admin/metrics", response_model=AdminSaasMetricsResponse)
async def admin_saas_metrics(
    principal: AuthenticatedPrincipal = Depends(require_super_admin()),
    db: AsyncSession = Depends(get_db_session),
    settings: Settings = Depends(get_settings),
) -> AdminSaasMetricsResponse:
    """Platform Super Admin SaaS Control Tower KPIs (MRR, ARR, trials, plan mix)."""
    _ = principal
    return await BillingService.get_admin_saas_metrics(db, settings=settings)


@router.get("/admin/tenants", response_model=list[AdminTenantSubscriptionRow])
async def admin_list_tenant_subscriptions(
    principal: AuthenticatedPrincipal = Depends(require_super_admin()),
    db: AsyncSession = Depends(get_db_session),
) -> list[AdminTenantSubscriptionRow]:
    _ = principal
    return await BillingService.list_admin_tenant_subscriptions(db)


@router.patch("/admin/tenants/{organization_id}", response_model=OrganizationSubscriptionOut)
async def admin_override_tenant_plan(
    organization_id: uuid.UUID,
    payload: AdminPlanOverrideRequest,
    principal: AuthenticatedPrincipal = Depends(require_super_admin()),
    db: AsyncSession = Depends(get_db_session),
) -> OrganizationSubscriptionOut:
    return await BillingService.admin_override_tenant_plan(
        db,
        organization_id=organization_id,
        payload=payload,
        principal=principal,
    )
