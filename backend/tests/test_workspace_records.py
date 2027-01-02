"""
Workspace records (tasks, wiki, war rooms, ...), uploaded ticket files and default reviewers:
storage, versions, role checks and isolation between organizations.
"""

from __future__ import annotations

import os
from typing import Any

import pytest
from httpx import AsyncClient

from app.core.config import get_settings
from app.modules.workspace.collections import COLLECTIONS, find_problem

LIVE_INTEGRATION = os.getenv("RUN_LIVE_INTEGRATION_TESTS", "").lower() in {"1", "true", "yes"}
live = [
    pytest.mark.integration,
    pytest.mark.asyncio,
    pytest.mark.skipif(not LIVE_INTEGRATION, reason="Requires live PostgreSQL & Redis"),
]
Headers = dict[str, str]
API = "/api/v1/workspace"

SAMPLES: dict[str, dict[str, Any]] = {
    "tasks": {
        "title": "Patch the router", "description": "", "column": "todo", "priority": "high", "assignee": "Ana",
        "dueDate": "2027-01-10", "timeLoggedMins": 0, "subtasks": [{"id": "s1", "title": "Back up", "done": False}],
    },
    "projects": {
        "title": "Move", "code": "PRJ-1", "owner": "Ana", "summary": "", "stage": "planning", "health": "on_track",
        "progressPct": 10, "budgetTotal": 100, "budgetSpent": 0, "startDate": "2027-01-01", "targetEndDate": "2027-02-01",
    },
    "calendar": {"title": "Rota", "date": "2027-01-05", "owner": "Ana", "type": "duty_rota"},
    "war-rooms": {
        "title": "Outage", "incidentId": "INC-1", "severity": "P1", "status": "active", "commander": "Ana",
        "bridgeNumber": "1", "startedAt": "2027-01-01T00:00:00Z", "checklist": [], "feed": [],
    },
    "morning-checks": {
        "date": "2027-01-02", "engineer": "Ana", "completedAt": "08:00 UTC",
        "items": [{"id": "1", "label": "Disks", "category": "Infrastructure", "status": "pass"}],
    },
    "status-components": {
        "name": "Mail", "group": "Core Platform", "status": "operational", "uptimePct": 99.9, "latencyMs": 20,
        "updatedAt": "2027-01-01T00:00:00Z",
    },
    "wiki": {"title": "Restart", "section": "Runbooks", "author": "Ana", "updatedAt": "2027-01-01", "content": "Steps"},
    "courses": {
        "title": "Phishing", "category": "Security", "durationMins": 20, "mandatory": True, "certified": False,
        "lessons": [{"id": "l1", "title": "Links", "summary": "", "completed": False}],
    },
    "calls": {
        "callerNumber": "1", "callerName": "Bo", "callerCompany": "", "direction": "inbound", "status": "completed",
        "startTime": "2027-01-01T00:00:00Z", "durationSec": 3, "liveTranscript": ["Hello"],
    },
    "process-maps": {"title": "Flow", "owner": "Ana", "updatedAt": "2027-01-01", "nodes": [], "edges": []},
    "custom-forms": {
        "title": "Badge", "category": "access", "publishedToPortal": True, "submissionsCount": 0,
        "updatedAt": "2027-01-01", "fields": [],
    },
    "workflows": {
        "name": "Joiner", "trigger": "manual", "description": "", "status": "active", "executionCount": 0,
        "updatedAt": "2027-01-01", "stages": [],
    },
    "contracts": {
        "title": "Support", "vendor": "Dell", "type": "support", "annualValue": 10, "startDate": "2027-01-01",
        "renewalDate": "2028-01-01", "noticeDays": 30, "autoRenew": False, "linkedAssetIds": [], "status": "active",
    },
    "domains": {
        "domain": "example.com", "registrar": "X", "domainExpiry": "2028-01-01", "sslExpiry": "2027-06-01",
        "securityGrade": "A", "dnssecEnabled": True, "spfValid": True, "dkimValid": True, "dmarcPolicy": "reject",
        "registrarLocked": True, "lookalikeAlerts": 0,
    },
    "invoices": {
        "customerName": "Bo", "customerEmail": "bo@example.com", "organization": "B", "amount": 10, "currency": "INR",
        "status": "pending", "issueDate": "2027-01-01", "dueDate": "2027-01-15", "lineItems": [],
    },
    "telephony-settings": {"providerType": "twilio", "providerLabel": "Twilio"},
    "personal": {"value": ["a"]},
}
FIXED_IDS = {"telephony-settings": "provider", "personal": "read-notifications"}


def record_id(collection: str) -> str:
    return FIXED_IDS.get(collection, "REC-1")


async def put(
    client: AsyncClient, headers: Headers, collection: str, data: dict[str, Any], base: int | None = None, rid: str = ""
) -> Any:
    return await client.put(
        f"{API}/records/{collection}/{rid or record_id(collection)}",
        headers=headers,
        json={"data": data, "base_version": base},
    )


async def records(client: AsyncClient, headers: Headers, **params: Any) -> dict[str, dict[str, Any]]:
    res = await client.get(f"{API}/records", headers=headers, params=params)
    assert res.status_code == 200, res.text
    return {f"{r['collection']}/{r['id']}": r for r in res.json()["records"]}


def test_every_collection_has_a_sample_that_is_accepted() -> None:
    assert set(SAMPLES) == set(COLLECTIONS)
    for name, data in SAMPLES.items():
        assert find_problem(data, COLLECTIONS[name].fields) is None, name


def test_malformed_content_is_named() -> None:
    fields = COLLECTIONS["tasks"].fields
    assert find_problem({**SAMPLES["tasks"], "subtasks": None}, fields) == "subtasks must be a list"
    assert find_problem({**SAMPLES["tasks"], "subtasks": [{"id": "1"}]}, fields) == "subtasks 1 title must be text"
    assert "column must be one of" in (find_problem({**SAMPLES["tasks"], "column": "x"}, fields) or "")
    assert find_problem({**SAMPLES["tasks"], "timeLoggedMins": True}, fields) == "timeLoggedMins must be a number"


class TestWorkspace:
    pytestmark = live

    async def test_every_collection_is_stored_for_the_whole_organization(
        self, client: AsyncClient, super_admin_headers: Headers, requester_headers: Headers, org_b_headers: Headers
    ) -> None:
        for name, data in SAMPLES.items():
            res = await put(client, super_admin_headers, name, {**data, "tenantId": "someone-else", "id": "x"})
            assert res.status_code == 200, f"{name}: {res.text}"
            assert res.json()["version"] == 1
            assert "tenantId" not in res.json()["data"]

        mine = await records(client, super_admin_headers)
        assert {key.split("/")[0] for key in mine} == set(SAMPLES)
        assert mine["tasks/REC-1"]["data"] == SAMPLES["tasks"]

        # A colleague sees all of it but invoices (no billing scope) and someone else's personal settings.
        theirs = await records(client, requester_headers)
        assert {key.split("/")[0] for key in theirs} == set(SAMPLES) - {"invoices", "personal"}

        # Another organization sees none of it, and its own REC-1 is a different record.
        assert await records(client, org_b_headers) == {}
        assert (await put(client, org_b_headers, "tasks", SAMPLES["tasks"], base=1)).status_code == 404
        assert (await put(client, org_b_headers, "tasks", {**SAMPLES["tasks"], "title": "Ours"})).status_code == 200
        assert (await client.delete(f"{API}/records/wiki/REC-1", headers=org_b_headers)).status_code == 204
        after = await records(client, super_admin_headers)
        assert after["tasks/REC-1"]["data"]["title"] == "Patch the router"
        assert "wiki/REC-1" in after

    async def test_versions_stop_lost_updates(
        self, client: AsyncClient, super_admin_headers: Headers, requester_headers: Headers
    ) -> None:
        task = SAMPLES["tasks"]
        assert (await put(client, requester_headers, "tasks", task)).status_code == 200
        second = await put(client, super_admin_headers, "tasks", {**task, "column": "done"}, base=1)
        assert second.json()["version"] == 2

        stale = await put(client, requester_headers, "tasks", {**task, "title": "Old copy"}, base=1)
        assert stale.status_code == 409
        current = stale.json()["error"]["details"]["record"]
        assert (current["version"], current["data"]["column"]) == (2, "done")
        # Creating it again is a conflict too, and saving the same content makes no new version.
        assert (await put(client, requester_headers, "tasks", task)).status_code == 409
        same = await put(client, requester_headers, "tasks", {**task, "column": "done"}, base=2)
        assert same.json()["version"] == 2

    async def test_changes_and_deletions_reach_other_devices(
        self, client: AsyncClient, super_admin_headers: Headers, requester_headers: Headers
    ) -> None:
        for number in range(5):
            await put(client, super_admin_headers, "wiki", SAMPLES["wiki"], rid=f"WIKI-{number}")
        first = (await client.get(f"{API}/records", headers=requester_headers, params={"limit": 2})).json()
        seen = [r["id"] for r in first["records"]]
        cursor = first["next_cursor"]
        while cursor:
            page = (
                await client.get(f"{API}/records", headers=requester_headers, params={"limit": 2, "cursor": cursor})
            ).json()
            seen += [r["id"] for r in page["records"]]
            cursor = page["next_cursor"]
        assert sorted(seen) == [f"WIKI-{n}" for n in range(5)]

        assert (await client.delete(f"{API}/records/wiki/WIKI-3", headers=super_admin_headers)).status_code == 204
        changed = await records(client, requester_headers, changed_since=first["server_time"])
        assert changed["wiki/WIKI-3"]["deleted"] is True
        assert changed["wiki/WIKI-3"]["data"] == {}
        assert "wiki/WIKI-3" not in await records(client, requester_headers)
        assert (await put(client, super_admin_headers, "wiki", SAMPLES["wiki"], 1, "WIKI-3")).status_code == 404

    async def test_roles(
        self,
        client: AsyncClient,
        super_admin_headers: Headers,
        requester_headers: Headers,
        approver_headers: Headers,
        org_a_end_user_headers: Headers,
    ) -> None:
        assert (await client.get(f"{API}/records")).status_code == 401
        for name, data in SAMPLES.items():
            automation = name in {"process-maps", "custom-forms", "workflows", "telephony-settings", "invoices"}
            expected = 403 if automation else 200
            assert (await put(client, requester_headers, name, data)).status_code == expected, name
            # An approver reads, and a portal user never writes shared records.
            personal = name == "personal"
            assert (await put(client, approver_headers, name, data, rid="")).status_code == (200 if personal else 403)
            assert (await put(client, org_a_end_user_headers, name, data)).status_code == (200 if personal else 403)
        for name in ("tasks", "custom-forms"):
            res = await client.delete(f"{API}/records/{name}/REC-1", headers=org_a_end_user_headers)
            assert res.status_code == 403
        access = (await client.get(f"{API}/records", headers=approver_headers)).json()["access"]
        assert access["tasks"] == {"read": True, "write": False}
        assert access["contracts"] == {"read": False, "write": False}

    async def test_what_the_portal_sees(
        self, client: AsyncClient, super_admin_headers: Headers, org_a_end_user_headers: Headers
    ) -> None:
        email = (await client.get("/api/v1/auth/me", headers=org_a_end_user_headers)).json()["email"]
        for name, data in SAMPLES.items():
            await put(client, super_admin_headers, name, data)
        form = SAMPLES["custom-forms"]
        await put(client, super_admin_headers, "custom-forms", {**form, "publishedToPortal": False}, rid="FRM-HIDDEN")
        invoice = {**SAMPLES["invoices"], "customerEmail": email.upper()}
        await put(client, super_admin_headers, "invoices", invoice, rid="INV-MINE")

        seen = await records(client, org_a_end_user_headers)
        assert set(seen) == {"status-components/REC-1", "custom-forms/REC-1", "invoices/INV-MINE"}

        count = await client.post(f"{API}/custom-forms/REC-1/submissions", headers=org_a_end_user_headers)
        assert count.json()["data"]["submissionsCount"] == 1
        hidden = await client.post(f"{API}/custom-forms/FRM-HIDDEN/submissions", headers=org_a_end_user_headers)
        assert hidden.status_code == 404

    async def test_content_that_would_break_a_page_is_refused(
        self, client: AsyncClient, super_admin_headers: Headers
    ) -> None:
        task = SAMPLES["tasks"]
        for bad in ({**task, "subtasks": None}, {**task, "title": "  "}, {**task, "title": "x" * 600_000}, {}):
            assert (await put(client, super_admin_headers, "tasks", bad)).status_code in (413, 422)
        assert (await put(client, super_admin_headers, "nothing", task)).status_code == 404
        assert (await put(client, super_admin_headers, "tasks", task, rid="a b")).status_code == 422
        assert (await put(client, super_admin_headers, "personal", {"value": 1}, rid="other")).status_code == 422
        raw = await client.put(
            f"{API}/records/tasks/REC-9",
            headers={**super_admin_headers, "Content-Type": "application/json"},
            content='{"data": {"title": "a", "extra": NaN}}',
        )
        assert raw.status_code == 422
        nul = await put(client, super_admin_headers, "wiki", {**SAMPLES["wiki"], "content": "a\x00b"})
        assert nul.json()["data"]["content"] == "ab"

    async def test_changes_are_in_the_audit_log(self, client: AsyncClient, super_admin_headers: Headers) -> None:
        await put(client, super_admin_headers, "tasks", SAMPLES["tasks"])
        await client.delete(f"{API}/records/tasks/REC-1", headers=super_admin_headers)
        logs = (await client.get("/api/v1/audit-logs", headers=super_admin_headers)).json()
        items = logs["items"] if isinstance(logs, dict) else logs
        assert {"TASK_CREATED", "TASK_DELETED"} <= {entry["action"] for entry in items}


class TestTicketFiles:
    pytestmark = live

    @pytest.fixture(autouse=True)
    def uploads(self, tmp_path: Any, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setattr(get_settings(), "upload_storage_dir", str(tmp_path))
        monkeypatch.setattr("app.modules.incidents.files.MIN_FREE_BYTES", 0)

    async def test_a_file_comes_back_as_it_went_in(
        self,
        client: AsyncClient,
        super_admin_headers: Headers,
        org_a_end_user_headers: Headers,
        org_b_headers: Headers,
    ) -> None:
        incident = (
            await client.post("/api/v1/incidents", headers=super_admin_headers, json={"title": "Printer on fire"})
        ).json()
        base = f"/api/v1/incidents/{incident['id']}/attachments"
        content = bytes(range(256)) * 100
        upload = await client.post(
            f"{base}/upload", headers={**super_admin_headers, "Content-Type": "image/png"},
            params={"filename": "../../etc/फोटो.png"}, content=content,
        )
        assert upload.status_code == 201, upload.text
        att = upload.json()
        assert (att["size_bytes"], att["downloadable"], att["content_type"]) == (len(content), True, "image/png")

        fetched = await client.get(f"{base}/{att['id']}/file", headers=super_admin_headers)
        assert fetched.content == content
        assert fetched.headers["content-disposition"].startswith("attachment")
        assert fetched.headers["content-type"] == "application/octet-stream"

        # Not their ticket, and not their organization.
        assert (await client.get(f"{base}/{att['id']}/file", headers=org_a_end_user_headers)).status_code == 403
        assert (await client.get(f"{base}/{att['id']}/file", headers=org_b_headers)).status_code == 404
        denied = await client.post(
            f"{base}/upload", headers=org_b_headers, params={"filename": "a"}, content=b"x"
        )
        assert denied.status_code == 404

        empty = await client.post(f"{base}/upload", headers=super_admin_headers, params={"filename": "a"}, content=b"")
        assert empty.status_code == 422

    async def test_size_limit_and_reserved_keys(
        self, client: AsyncClient, super_admin_headers: Headers, monkeypatch: pytest.MonkeyPatch, tmp_path: Any
    ) -> None:
        monkeypatch.setattr(get_settings(), "max_upload_bytes", 2048)
        incident = (
            await client.post("/api/v1/incidents", headers=super_admin_headers, json={"title": "Big file"})
        ).json()
        base = f"/api/v1/incidents/{incident['id']}/attachments"

        async def chunks() -> Any:
            for _ in range(5):
                yield b"x" * 1024

        too_big = await client.post(f"{base}/upload", headers=super_admin_headers, params={"filename": "a"}, content=chunks())
        assert too_big.status_code == 413
        assert [p for p in tmp_path.rglob("*") if p.is_file()] == []

        details = {"filename": "a.txt", "content_type": "text/plain", "size_bytes": 5}
        forged = await client.post(base, headers=super_admin_headers, json={**details, "storage_key": "stored/abc"})
        assert forged.status_code == 422
        listed = await client.post(base, headers=super_admin_headers, json={**details, "storage_key": "web/abc"})
        assert listed.json()["downloadable"] is False
        missing = await client.get(f"{base}/{listed.json()['id']}/file", headers=super_admin_headers)
        assert missing.status_code == 404


class TestTicketDetails:
    pytestmark = live

    async def test_default_approvers(
        self,
        client: AsyncClient,
        super_admin_headers: Headers,
        org_a_end_user_headers: Headers,
        org_b_headers: Headers,
    ) -> None:
        body = {"catalog_item_name": "Laptop", "use_default_approvers": True}
        mine = (await client.post("/api/v1/requests", headers=super_admin_headers, json=body)).json()
        assert [a["title"] for a in mine["approvals"]] == ["Direct Manager", "Security Review"]
        assert mine["status"] == "submitted"
        assert len({a["assigned_approver_email"] for a in mine["approvals"]}) == 2

        # A portal user gets approvers whatever they send, and can't name themselves.
        own_id = (await client.get("/api/v1/auth/me", headers=org_a_end_user_headers)).json()["user_id"]
        sneaky = {
            "catalog_item_name": "Laptop",
            "approval_stages": [{"title": "Me", "stage_order": 1, "assigned_approver_user_id": own_id}],
        }
        theirs = (await client.post("/api/v1/requests", headers=org_a_end_user_headers, json=sneaky)).json()
        assert [a["title"] for a in theirs["approvals"]] == ["Direct Manager", "Security Review"]
        assert own_id not in {a["assigned_approver_user_id"] for a in theirs["approvals"]}

        # In organization B only the super admin who set it up can approve besides the requester.
        single = (await client.post("/api/v1/requests", headers=org_b_headers, json=body)).json()
        admin = (await client.get("/api/v1/auth/me", headers=super_admin_headers)).json()["email"]
        assert [(a["title"], a["assigned_approver_email"]) for a in single["approvals"]] == [("Direct Manager", admin)]

    async def test_default_cab_and_notes(
        self, client: AsyncClient, requester_headers: Headers, org_a_end_user_headers: Headers
    ) -> None:
        body = {"title": "Swap switch", "use_default_cab": True, "assigned_engineer_name": "Ana"}
        change = (await client.post("/api/v1/changes", headers=requester_headers, json=body)).json()
        assert [s["seat_name"] for s in change["cab_seats"]] == ["CAB Chair", "Security Architect"]
        assert (change["status"], change["assigned_engineer_name"]) == ("cab_review", "Ana")
        standard = {**body, "change_type": "standard"}
        assert (await client.post("/api/v1/changes", headers=requester_headers, json=standard)).json()["cab_seats"] == []

        notes = f"/api/v1/changes/{change['id']}/activities"
        assert (await client.post(notes, headers=requester_headers, json={"note": "Ready"})).status_code == 201
        assert (await client.post(notes, headers=org_a_end_user_headers, json={"note": "Hi"})).status_code == 403
        again = (await client.get(f"/api/v1/changes/{change['id']}", headers=requester_headers)).json()
        assert "Ready" in [a["note"] for a in again["activities"]]

    async def test_opening_a_ticket_for_someone_else(
        self, client: AsyncClient, requester_headers: Headers, org_a_end_user_headers: Headers
    ) -> None:
        me = (await client.get("/api/v1/auth/me", headers=org_a_end_user_headers)).json()
        body = {"title": "No sound", "requester_name": "Someone", "requester_email": me["email"], "assignee_name": "Ana"}
        ticket = (await client.post("/api/v1/incidents", headers=requester_headers, json=body)).json()
        assert (ticket["requester_email"], ticket["assignee_name"], ticket["status"]) == (me["email"], "Ana", "assigned")
        listed = (await client.get("/api/v1/incidents", headers=org_a_end_user_headers)).json()["items"]
        assert [i["id"] for i in listed] == [ticket["id"]]

        rated = await client.post(
            f"/api/v1/incidents/{ticket['id']}/feedback", headers=org_a_end_user_headers, json={"csat_score": 4}
        )
        assert rated.json()["csat_score"] == 4

        # A portal user can't open a ticket in someone else's name.
        forged = {"title": "Not me", "requester_email": "boss@example.com", "requester_name": "Boss"}
        own = (await client.post("/api/v1/incidents", headers=org_a_end_user_headers, json=forged)).json()
        assert own["requester_email"] == me["email"]

    async def test_routing_rules_can_change_and_go(
        self, client: AsyncClient, super_admin_headers: Headers, org_b_headers: Headers
    ) -> None:
        rules = "/api/v1/ticket-workflows"
        body = {"name": "Phone calls", "source_channel": "phone", "assign_to_queue": "Voice Team"}
        rule = (await client.post(rules, headers=super_admin_headers, json=body)).json()
        phone = {"title": "Call dropped", "source_channel": "phone"}

        async def queue() -> str:
            res = await client.post("/api/v1/incidents", headers=super_admin_headers, json=phone)
            return str(res.json()["assignment_group"])

        assert await queue() == "Voice Team"
        url = f"{rules}/{rule['id']}"
        assert (await client.patch(url, headers=org_b_headers, json={"active": False})).status_code == 403
        assert (await client.patch(url, headers=super_admin_headers, json={"active": False})).json()["active"] is False
        assert await queue() != "Voice Team"
        assert (await client.delete(url, headers=super_admin_headers)).status_code == 204
        assert (await client.get(rules, headers=super_admin_headers)).json() == []
