from __future__ import annotations

from dataclasses import dataclass
from typing import Any

# Canonical Open-Core Hybrid plan catalog (single source of truth for backend billing & migrations).
# Monetary values are stored in minor currency units:
#   INR -> paise (100 paise = ₹1)
#   USD -> cents (100 cents = $1)

ALL_MODULES: dict[str, bool] = {
    "watchtower": True,
    "dashboard": True,
    "incidents": True,
    "requests": True,
    "problems": True,
    "changes": True,
    "assets": True,
    "network_map": True,
    "inventory": True,
    "software": True,
    "tasks": True,
    "projects": True,
    "knowledge": True,
    "contracts": True,
    "domains": True,
    "status_page": True,
    "morning_checks": True,
    "calendar": True,
    "war_room": True,
    "lms": True,
    "wiki": True,
    "process_mapper": True,
    "workflow_management": True,
    "ticket_workflow": True,
    "custom_forms": True,
    "reports": True,
    "telephony": True,
    "billing": True,
    "database": True,
    "iam": True,
    "google_workspace": True,
}


def _module_subset(*enabled: str) -> dict[str, bool]:
    allowed = set(enabled)
    return {mod: (mod in allowed) for mod in ALL_MODULES}


@dataclass(frozen=True)
class PlanSeed:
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


PLAN_CATALOG: tuple[PlanSeed, ...] = (
    PlanSeed(
        code="community",
        name="Community",
        tagline="Self-hosted AGPL-3.0 open source forever",
        description=(
            "Full data sovereignty on your own Docker or Kubernetes infrastructure under "
            "AGPL-3.0-only WITH Appstore-exception. Free forever with community support."
        ),
        edition="self_hosted",
        monthly_price_inr=0,
        annual_price_inr=0,
        monthly_price_usd=0,
        annual_price_usd=0,
        seat_limit=-1,
        max_assets=-1,
        max_daily_ai_calls=50,
        max_storage_gb=-1,
        sla_uptime_percent="Self-managed",
        included_modules=dict(ALL_MODULES),
        features=[
            "Unlimited self-hosted agents & end users",
            "Full source code access (AGPL-3.0)",
            "PostgreSQL 16 RLS + Redis Docker stack",
            "Desktop (Win/macOS/Linux) & Android clients",
            "Bring-your-own Gemini API key",
            "Community forum & GitHub Issues support",
        ],
        is_popular=False,
        sort_order=1,
    ),
    PlanSeed(
        code="starter",
        name="Starter Cloud",
        tagline="Managed ITSM essentials for growing IT teams",
        description=(
            "Zero-ops managed cloud hosting with isolated PostgreSQL Row-Level Security, "
            "incidents, service requests, knowledge base, and SLA tracking."
        ),
        edition="cloud",
        monthly_price_inr=249900,   # ₹2,499 / month
        annual_price_inr=2398800,   # ₹23,988 / year (₹1,999 / month — 20% off)
        monthly_price_usd=2900,     # $29 / month
        annual_price_usd=28800,     # $288 / year ($24 / month — 17% off)
        seat_limit=15,
        max_assets=250,
        max_daily_ai_calls=50,
        max_storage_gb=25,
        sla_uptime_percent="99.5%",
        included_modules=_module_subset(
            "watchtower",
            "dashboard",
            "incidents",
            "requests",
            "assets",
            "inventory",
            "tasks",
            "knowledge",
            "status_page",
            "calendar",
            "wiki",
            "reports",
            "billing",
            "iam",
        ),
        features=[
            "Up to 15 technician/agent seats",
            "250 managed IT assets & inventory items",
            "Incidents, Service Requests & SLA timers",
            "Knowledge Base, Wiki & Status Page",
            "Managed Cloud PostgreSQL RLS + daily backups",
            "50 advisory AI triage calls / day",
            "Razorpay GST-compliant invoicing",
        ],
        is_popular=False,
        sort_order=2,
    ),
    PlanSeed(
        code="growth",
        name="Growth Cloud",
        tagline="Full ITIL, CMDB, CAB governance & AI workflows",
        description=(
            "Everything growing enterprises need: Problem & Change Advisory Board governance, "
            "CMDB dependency mapping, workflow automation, telephony, and Workspace integrations."
        ),
        edition="cloud",
        monthly_price_inr=799900,   # ₹7,999 / month
        annual_price_inr=7678800,   # ₹76,788 / year (₹6,399 / month — 20% off)
        monthly_price_usd=9900,     # $99 / month
        annual_price_usd=94800,     # $948 / year ($79 / month — 20% off)
        seat_limit=75,
        max_assets=2500,
        max_daily_ai_calls=250,
        max_storage_gb=150,
        sla_uptime_percent="99.9%",
        included_modules=dict(ALL_MODULES),
        features=[
            "Up to 75 technician/agent seats",
            "2,500 CMDB assets & dependency topology",
            "Problem, Change & CAB voting governance",
            "Visual workflow & custom forms builder",
            "Google Workspace & Twilio CTI integrations",
            "250 advisory AI triage & risk calls / day",
            "Signed HMAC webhooks & 99.9% uptime SLA",
        ],
        is_popular=True,
        sort_order=3,
    ),
    PlanSeed(
        code="enterprise",
        name="Enterprise Cloud",
        tagline="Unlimited scale, dedicated isolation & priority SLA",
        description=(
            "Dedicated multi-region cloud capacity, unlimited seats and CMDB scale, "
            "white-label customer portals, SSO/SAML governance, and priority engineering SLA."
        ),
        edition="cloud",
        monthly_price_inr=2499900,  # ₹24,999 / month
        annual_price_inr=23998800,  # ₹2,39,988 / year (₹19,999 / month — 20% off)
        monthly_price_usd=29900,    # $299 / month
        annual_price_usd=298800,    # $2,988 / year ($249 / month — 17% off)
        seat_limit=-1,
        max_assets=-1,
        max_daily_ai_calls=2000,
        max_storage_gb=1000,
        sla_uptime_percent="99.99%",
        included_modules=dict(ALL_MODULES),
        features=[
            "Unlimited agent seats & CMDB configuration items",
            "Dedicated data region (India / US / EU)",
            "White-label branding across all 4 portals",
            "Custom SSO/SAML, MFA enforcement & audit export",
            "2,000 advisory AI calls / day (or custom BYOK)",
            "Dedicated solutions engineer & 99.99% SLA",
            "Annual invoicing, PO & custom MSA support",
        ],
        is_popular=False,
        sort_order=4,
    ),
)

PLAN_MAP: dict[str, PlanSeed] = {plan.code: plan for plan in PLAN_CATALOG}

PLAN_DISPLAY_NAMES: dict[str, str] = {
    "community": "Community",
    "starter": "Starter",
    "growth": "Growth",
    "enterprise": "Enterprise",
}


def compute_authoritative_price_minor(
    *,
    plan_code: str,
    billing_cycle: str,
    currency: str,
    gst_rate_percent: float = 18.0,
) -> tuple[int, int, int]:
    """
    Calculate authoritative server-side (subtotal_minor, tax_minor, total_minor).
    GST (default 18%) applies to domestic INR SaaS billing; USD exports are zero-rated (0% tax).
    """
    plan = PLAN_MAP.get(plan_code)
    if plan is None:
        raise ValueError(f"Unknown subscription plan: {plan_code}")

    if currency == "INR":
        subtotal = plan.annual_price_inr if billing_cycle == "annual" else plan.monthly_price_inr
        tax = round(subtotal * (gst_rate_percent / 100.0)) if subtotal > 0 else 0
    elif currency == "USD":
        subtotal = plan.annual_price_usd if billing_cycle == "annual" else plan.monthly_price_usd
        tax = 0
    else:
        raise ValueError(f"Unsupported currency: {currency}")

    return subtotal, tax, subtotal + tax


def plan_to_dict(plan: Any) -> dict[str, Any]:
    return {
        "code": plan.code,
        "name": plan.name,
        "tagline": plan.tagline,
        "description": plan.description,
        "edition": plan.edition,
        "monthly_price_inr": plan.monthly_price_inr,
        "annual_price_inr": plan.annual_price_inr,
        "monthly_price_usd": plan.monthly_price_usd,
        "annual_price_usd": plan.annual_price_usd,
        "seat_limit": plan.seat_limit,
        "max_assets": plan.max_assets,
        "max_daily_ai_calls": plan.max_daily_ai_calls,
        "max_storage_gb": plan.max_storage_gb,
        "sla_uptime_percent": plan.sla_uptime_percent,
        "included_modules": dict(plan.included_modules),
        "features": list(plan.features),
        "is_popular": plan.is_popular,
        "sort_order": plan.sort_order,
    }


def is_module_entitled(plan_code: str, module_id: str) -> bool:
    plan = PLAN_MAP.get(plan_code.lower())
    if plan is None:
        return False
    return bool(plan.included_modules.get(module_id, False))
