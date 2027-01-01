from __future__ import annotations

import hashlib
import hmac
import sys
from pathlib import Path

import pytest

# Allow importing backend app cleanly when pytest is run from repo root or backend/
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import Settings
from app.modules.billing.plans import (
    PLAN_CATALOG,
    PLAN_MAP,
    compute_authoritative_price_minor,
    is_module_entitled,
)
from app.modules.billing.razorpay import (
    RazorpayClient,
    compute_razorpay_hmac_signature,
)


def test_plan_catalog_structure_and_hierarchy() -> None:
    codes = [p.code for p in PLAN_CATALOG]
    assert codes == ["community", "starter", "growth", "enterprise"]

    community = PLAN_MAP["community"]
    assert community.edition == "self_hosted"
    assert community.monthly_price_inr == 0
    assert community.monthly_price_usd == 0

    starter = PLAN_MAP["starter"]
    growth = PLAN_MAP["growth"]
    enterprise = PLAN_MAP["enterprise"]
    assert starter.monthly_price_inr < growth.monthly_price_inr < enterprise.monthly_price_inr
    assert starter.monthly_price_usd < growth.monthly_price_usd < enterprise.monthly_price_usd
    assert growth.is_popular is True


def test_authoritative_pricing_gst_inr_vs_usd() -> None:
    subtotal, tax, total = compute_authoritative_price_minor(
        plan_code="growth", billing_cycle="monthly", currency="INR", gst_rate_percent=18.0
    )
    assert subtotal == 799900
    assert tax == round(799900 * 0.18)
    assert total == subtotal + tax

    subtotal_usd, tax_usd, total_usd = compute_authoritative_price_minor(
        plan_code="growth", billing_cycle="annual", currency="USD", gst_rate_percent=18.0
    )
    assert subtotal_usd == 94800
    assert tax_usd == 0
    assert total_usd == subtotal_usd

    with pytest.raises(ValueError, match="Unknown subscription plan"):
        compute_authoritative_price_minor(
            plan_code="nonexistent", billing_cycle="monthly", currency="INR"
        )

    with pytest.raises(ValueError, match="Unsupported currency"):
        compute_authoritative_price_minor(
            plan_code="starter", billing_cycle="monthly", currency="GBP"
        )


def test_module_entitlements_enforce_plan_tiers() -> None:
    # Starter includes incidents & assets but gates CAB changes & telephony
    assert is_module_entitled("starter", "incidents") is True
    assert is_module_entitled("starter", "assets") is True
    assert is_module_entitled("starter", "changes") is False
    assert is_module_entitled("starter", "telephony") is False

    # Growth & Enterprise unlock full module suite
    assert is_module_entitled("growth", "changes") is True
    assert is_module_entitled("growth", "telephony") is True
    assert is_module_entitled("enterprise", "workflow_management") is True
    assert is_module_entitled("unknown", "incidents") is False


def test_razorpay_payment_and_webhook_hmac_verification() -> None:
    settings = Settings(
        app_env="test",
        razorpay_key_id="rzp_test_demo123",
        razorpay_key_secret="super_secret_rzp_key_value",
        razorpay_webhook_secret="super_secret_webhook_value",
    )
    client = RazorpayClient(settings)
    assert client.is_live_configured is True
    assert client.is_webhook_configured is True
    assert client.mode == "test"

    order_id = "order_P9abc123"
    payment_id = "pay_P9xyz789"
    valid_sig = compute_razorpay_hmac_signature(
        "super_secret_rzp_key_value", order_id, payment_id
    )
    assert client.verify_payment_signature(
        order_id=order_id, payment_id=payment_id, signature=valid_sig, provider="razorpay"
    ) is True
    assert client.verify_payment_signature(
        order_id=order_id, payment_id=payment_id, signature="0" * 64, provider="razorpay"
    ) is False

    raw_body = b'{"event":"payment.captured","event_id":"evt_123"}'
    webhook_sig = hmac.new(
        b"super_secret_webhook_value", raw_body, hashlib.sha256
    ).hexdigest()
    assert client.verify_webhook_signature(raw_body=raw_body, signature_header=webhook_sig) is True
    assert client.verify_webhook_signature(raw_body=raw_body, signature_header="bad") is False


def test_razorpay_sandbox_mode_when_keys_unconfigured() -> None:
    settings = Settings(app_env="development")
    client = RazorpayClient(settings)
    assert client.is_live_configured is False
    assert client.mode == "sandbox"
    assert client.verify_payment_signature(
        order_id="order_sbx_1234",
        payment_id="pay_sbx_5678",
        signature="sandbox_verified",
        provider="sandbox",
    ) is True
    assert client.verify_payment_signature(
        order_id="order_sbx_1234",
        payment_id="pay_real_5678",
        signature="sandbox_verified",
        provider="razorpay",
    ) is False
