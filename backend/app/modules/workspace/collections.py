"""
The workspace collections: what a record must look like so that it can't break the page for everyone
else in the organization, and which RBAC scopes may read and write it.
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any, Literal

from app.core.permissions import PORTAL_END_USER
from app.core.tenant import AuthenticatedPrincipal

MAX_TEXT = 200_000


class _Optional:
    """A field that may be missing or null."""

    def __init__(self, rule: Any) -> None:
        self.rule = rule


def opt(rule: Any) -> _Optional:
    return _Optional(rule)


@dataclass(frozen=True)
class Collection:
    noun: str
    read: tuple[str, ...]
    write: tuple[str, ...]
    fields: dict[str, Any]
    label: str = "title"
    # What the self-service portal may read. It never writes, except for personal collections.
    portal: Literal["none", "all", "published", "own_email"] = "none"
    personal: bool = False
    ids: frozenset[str] = field(default_factory=frozenset)


STAFF = ("incidents:read", "assets:read", "iam:manage", "billing:read", "workflows:manage")
ITSM_READ = ("incidents:read",)
ITSM_WRITE = ("incidents:write",)
AUTOMATION_WRITE = ("workflows:manage",)
VENDOR = ("assets:write", "billing:read")
FINANCE = ("billing:read",)

COLLECTIONS: dict[str, Collection] = {
    "tasks": Collection(
        "task", ITSM_READ, ITSM_WRITE,
        {
            "title": str, "description": str,
            "column": ("backlog", "todo", "in_progress", "review", "done"),
            "priority": ("high", "medium", "low"),
            "assignee": str, "dueDate": str, "timeLoggedMins": float,
            "subtasks": [{"id": str, "title": str, "done": bool}],
        },
    ),
    "projects": Collection(
        "project", ITSM_READ, ITSM_WRITE,
        {
            "title": str, "code": str, "owner": str, "summary": str,
            "stage": ("initiation", "planning", "execution", "uat", "closed"),
            "health": ("on_track", "at_risk", "delayed"),
            "progressPct": float, "budgetTotal": float, "budgetSpent": float,
            "startDate": str, "targetEndDate": str,
        },
    ),
    "calendar": Collection(
        "calendar event", ITSM_READ, ITSM_WRITE,
        {
            "title": str, "date": str, "endDate": opt(str), "owner": str,
            "type": ("change", "contract_renewal", "ssl_expiry", "project_milestone", "duty_rota"),
        },
    ),
    "war-rooms": Collection(
        "war room", ITSM_READ, ITSM_WRITE,
        {
            "title": str, "incidentId": str, "severity": ("P1", "P2"),
            "status": ("active", "monitoring", "closed"),
            "commander": str, "bridgeNumber": str, "startedAt": str,
            "checklist": [{"id": str, "label": str, "done": bool}],
            "feed": [{"id": str, "timestamp": str, "author": str, "role": str, "message": str}],
        },
    ),
    "morning-checks": Collection(
        "morning check run", ITSM_READ, ITSM_WRITE,
        {
            "date": str, "engineer": str, "completedAt": str,
            "items": [
                {"id": str, "label": str, "category": str, "status": ("pass", "warn", "fail", "pending"), "note": opt(str)}
            ],
        },
        label="date",
    ),
    "status-components": Collection(
        "service", STAFF, ITSM_WRITE,
        {
            "name": str, "group": str,
            "status": ("operational", "degraded", "partial_outage", "major_outage"),
            "uptimePct": float, "latencyMs": float, "updatedAt": str,
        },
        label="name", portal="all",
    ),
    "wiki": Collection(
        "wiki page", STAFF, ITSM_WRITE,
        {"title": str, "section": str, "author": str, "updatedAt": str, "content": str},
    ),
    "courses": Collection(
        "course", STAFF, ITSM_WRITE,
        {
            "title": str, "category": str, "durationMins": float, "mandatory": bool, "certified": bool,
            "lessons": [{"id": str, "title": str, "summary": str, "completed": bool}],
        },
    ),
    "calls": Collection(
        "call", ITSM_READ, ITSM_WRITE,
        {
            "callerNumber": str, "callerName": str, "callerCompany": str,
            "direction": ("inbound", "outbound"),
            "status": ("ringing", "active", "held", "completed", "missed"),
            "startTime": str, "durationSec": float, "liveTranscript": [str],
        },
        label="callerName",
    ),
    "process-maps": Collection(
        "process map", STAFF, AUTOMATION_WRITE,
        {
            "title": str, "owner": str, "updatedAt": str,
            "nodes": [{"id": str, "label": str, "type": str, "role": str, "x": float, "y": float}],
            "edges": [{"from": str, "to": str, "condition": opt(str)}],
        },
    ),
    "custom-forms": Collection(
        "form", STAFF, AUTOMATION_WRITE,
        {
            "title": str, "category": str, "publishedToPortal": bool, "submissionsCount": float, "updatedAt": str,
            "fields": [{"id": str, "label": str, "type": str, "required": bool, "options": opt([str])}],
        },
        portal="published",
    ),
    "workflows": Collection(
        "workflow", STAFF, AUTOMATION_WRITE,
        {
            "name": str, "trigger": str, "description": str, "status": ("active", "draft", "paused"),
            "executionCount": float, "updatedAt": str,
            "stages": [{"id": str, "name": str, "stepType": str, "assigneeRole": str, "slaHours": float, "config": opt(dict)}],
            "lastRunTrace": opt([{"stepId": str, "stepName": str, "detail": str, "executedAt": str}]),
        },
        label="name",
    ),
    "contracts": Collection(
        "contract", VENDOR, VENDOR,
        {
            "title": str, "vendor": str, "type": str, "annualValue": float, "startDate": str, "renewalDate": str,
            "noticeDays": float, "autoRenew": bool, "linkedAssetIds": [str],
            "status": ("active", "expiring_soon", "rfp_open", "expired"), "rfpNotes": opt(str),
        },
    ),
    "domains": Collection(
        "domain", ("assets:read", "iam:manage"), ("assets:write", "iam:manage"),
        {
            "domain": str, "registrar": str, "domainExpiry": str, "sslExpiry": str, "securityGrade": str,
            "dnssecEnabled": bool, "spfValid": bool, "dkimValid": bool, "dmarcPolicy": str,
            "registrarLocked": bool, "lookalikeAlerts": float,
        },
        label="domain",
    ),
    "invoices": Collection(
        "invoice", FINANCE, FINANCE,
        {
            "customerName": str, "customerEmail": str, "organization": str, "amount": float, "currency": str,
            "status": ("paid", "pending", "overdue"), "issueDate": str, "dueDate": str,
            "lineItems": [{"description": str, "quantity": float, "unitPrice": float}], "notes": opt(str),
        },
        label="customerName", portal="own_email",
    ),
    # Shared phone settings open a web page inside everyone's screen, so they need the automation scope.
    "telephony-settings": Collection(
        "telephony settings", STAFF, AUTOMATION_WRITE,
        {"providerType": str, "providerLabel": str},
        label="providerLabel", ids=frozenset({"provider"}),
    ),
    # Each person's own: read notifications, recent services, course progress, phone number.
    "personal": Collection(
        "personal setting", (), (), {"value": object}, label="id", personal=True,
        ids=frozenset({"read-notifications", "recent-services", "course-progress", "telephony"}),
    ),
}


def can_read(principal: AuthenticatedPrincipal, collection: Collection) -> bool:
    if collection.personal:
        return True
    if principal.portal_type == PORTAL_END_USER:
        return collection.portal != "none"
    return any(principal.has_permission(scope) for scope in collection.read)


def can_write(principal: AuthenticatedPrincipal, collection: Collection) -> bool:
    if collection.personal:
        return True
    if principal.portal_type == PORTAL_END_USER:
        return False
    return can_read(principal, collection) and any(
        principal.has_permission(scope) for scope in collection.write
    )


def find_problem(value: Any, rule: Any, path: str = "") -> str | None:
    """The first thing wrong with a value, in words, or None."""
    name = path or "the record"
    if isinstance(rule, _Optional):
        return None if value is None else find_problem(value, rule.rule, path)
    if rule is object:
        return None
    if rule is str:
        ok = isinstance(value, str) and len(value) <= MAX_TEXT
        return None if ok else f"{name} must be text"
    if rule is bool:
        return None if isinstance(value, bool) else f"{name} must be true or false"
    if rule is float:
        ok = isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value)
        return None if ok else f"{name} must be a number"
    if rule is dict:
        return None if isinstance(value, dict) else f"{name} must be an object"
    if isinstance(rule, tuple):
        return None if value in rule else f"{name} must be one of: {', '.join(rule)}"
    if isinstance(rule, list):
        if not isinstance(value, list):
            return f"{name} must be a list"
        for index, item in enumerate(value):
            if problem := find_problem(item, rule[0], f"{name} {index + 1}"):
                return problem
        return None
    if not isinstance(value, dict):
        return f"{name} must be an object"
    for key, sub_rule in rule.items():
        if problem := find_problem(value.get(key), sub_rule, f"{path} {key}".strip()):
            return problem
    return None
