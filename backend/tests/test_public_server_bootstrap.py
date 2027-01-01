"""Settings that matter when the API is open to the internet on a self-hosted server."""

from __future__ import annotations

import httpx
import pytest

from app.core.config import Settings
from app.main import create_app
from tests.conftest import LIVE_INTEGRATION

CODE = "setup-code-for-tests-only"


def _registration(email: str, **extra: str) -> dict[str, str]:
    return {
        "email": email,
        "password": "Enterprise#Password2026!",
        "full_name": "First Admin",
        "company_name": "Example Org",
        "company_slug": "example-org",
        "company_code": "EXAMPLE-ORG",
        **extra,
    }


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("https://a.example.com,https://b.example.com", ["https://a.example.com", "https://b.example.com"]),
        ('["https://a.example.com"]', ["https://a.example.com"]),
    ],
)
def test_cors_origins_from_environment(monkeypatch: pytest.MonkeyPatch, raw: str, expected: list[str]) -> None:
    monkeypatch.setenv("CORS_ALLOWED_ORIGINS", raw)
    assert Settings(_env_file=None).cors_allowed_origins == expected


def test_blank_setup_code_counts_as_unset(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("BOOTSTRAP_SETUP_CODE", "  ")
    assert Settings(_env_file=None).setup_code is None


@pytest.mark.integration
@pytest.mark.skipif(not LIVE_INTEGRATION, reason="requires live PostgreSQL and Redis")
async def test_first_admin_needs_code_and_registration_then_closes(test_settings: Settings) -> None:
    settings = Settings(
        **{
            **test_settings.model_dump(),
            "bootstrap_setup_code": CODE,
            "allow_open_registration": False,
            "allow_self_serve_signup": False,
        }
    )
    app = create_app(settings_override=settings)
    async with app.router.lifespan_context(app):
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver/api/v1") as c:
            status = (await c.get("/auth/setup-status")).json()
            assert status == {"needs_first_admin": True, "setup_code_required": True}

            assert (await c.post("/auth/register", json=_registration("a@example.com"))).status_code == 403
            wrong = await c.post("/auth/register", json=_registration("a@example.com", setup_code="nope"))
            assert wrong.status_code == 403

            ok = await c.post("/auth/register", json=_registration("a@example.com", setup_code=CODE))
            assert ok.status_code == 201
            assert ok.json()["is_platform_super_admin"] is True
            token = ok.json()["access_token"]
            me = (await c.get("/auth/me", headers={"Authorization": f"Bearer {token}"})).json()
            assert me["is_super_admin"] is True
            assert me["is_iam_portal"] is False

            status = (await c.get("/auth/setup-status")).json()
            assert status == {"needs_first_admin": False, "setup_code_required": False}

            # Same answer for a known and an unknown address, with or without the code.
            for email in ("a@example.com", "b@example.com"):
                late = await c.post("/auth/register", json=_registration(email, setup_code=CODE))
                assert late.status_code == 403
