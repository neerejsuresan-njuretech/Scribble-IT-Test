from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import Request
from sqlalchemy import and_, func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql.elements import ColumnElement

from app.core.exceptions import AuthorizationError, ConflictError, NotFoundError, ValidationDomainError
from app.core.permissions import PORTAL_END_USER
from app.core.tenant import AuthenticatedPrincipal
from app.db.models.workspace import WorkspaceRecord
from app.db.session import set_transaction_tenant_context
from app.modules.audit.service import AuditService
from app.modules.workspace.collections import (
    COLLECTIONS,
    Collection,
    can_read,
    can_write,
    find_problem,
)
from app.modules.workspace.schemas import (
    WorkspaceAccess,
    WorkspaceFeed,
    WorkspaceRecordOut,
    WorkspaceRecordPut,
)

RECORD_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{2,63}")
MAX_RECORD_BYTES = 512 * 1024
# A change is stamped when its transaction starts but seen when it commits, so look back a little.
COMMIT_LAG = timedelta(seconds=30)


def _out(row: WorkspaceRecord) -> WorkspaceRecordOut:
    deleted = row.deleted_at is not None
    return WorkspaceRecordOut(
        collection=row.collection,
        id=row.record_id,
        version=row.version,
        data={} if deleted else row.data,
        deleted=deleted,
        created_at=row.created_at,
        updated_at=row.updated_at,
    )


def _collection(name: str) -> Collection:
    found = COLLECTIONS.get(name)
    if found is None:
        raise NotFoundError("There is no such collection.")
    return found


def _require_write(principal: AuthenticatedPrincipal, name: str) -> Collection:
    collection = _collection(name)
    if not can_write(principal, collection):
        raise AuthorizationError(f"Your role can't change a {collection.noun}.")
    return collection


def _clean(collection: Collection, record_id: str, data: dict[str, Any]) -> dict[str, Any]:
    if not RECORD_ID.fullmatch(record_id) or (collection.ids and record_id not in collection.ids):
        raise ValidationDomainError("The record id is not valid.")
    # Identity and organization come from the address and the sign-in, never from the content.
    data = {key: value for key, value in data.items() if key not in {"id", "tenantId"}}
    if problem := find_problem(data, collection.fields):
        raise ValidationDomainError(f"This {collection.noun} can't be saved: {problem}.")
    if not collection.personal and not str(data.get(collection.label) or "").strip():
        raise ValidationDomainError(f"This {collection.noun} needs a {collection.label}.")
    try:
        encoded = json.dumps(data, allow_nan=False)
    except ValueError as exc:
        raise ValidationDomainError(f"This {collection.noun} holds a number that can't be saved.") from exc
    if len(encoded) > MAX_RECORD_BYTES:
        raise ValidationDomainError(f"This {collection.noun} is larger than 512 KB.")
    # PostgreSQL can't keep the NUL character in text.
    return json.loads(encoded.replace("\\u0000", "")) if "\\u0000" in encoded else data


class WorkspaceService:
    """Tenant-scoped storage for the workspace pages, with optimistic versions so edits never vanish."""

    @staticmethod
    def _visible(principal: AuthenticatedPrincipal) -> ColumnElement[bool]:
        """The rows this person may read. RLS already limits them to the organization."""
        rules: list[ColumnElement[bool]] = []
        for name, collection in COLLECTIONS.items():
            if not can_read(principal, collection):
                continue
            rule = WorkspaceRecord.collection == name
            if collection.personal:
                rule = and_(rule, WorkspaceRecord.owner_user_id == principal.user_id)
            elif principal.portal_type == PORTAL_END_USER:
                if collection.portal == "published":
                    rule = and_(rule, WorkspaceRecord.data["publishedToPortal"].as_boolean())
                elif collection.portal == "own_email":
                    rule = and_(
                        rule,
                        func.lower(WorkspaceRecord.data["customerEmail"].astext) == principal.email.lower(),
                    )
            rules.append(rule)
        return and_(WorkspaceRecord.organization_id == principal.organization_id, or_(*rules))

    @staticmethod
    async def feed(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        cursor: str | None,
        limit: int,
        changed_since: datetime | None,
    ) -> WorkspaceFeed:
        await set_transaction_tenant_context(db, principal.organization_id)
        now = datetime.now(timezone.utc)
        query = select(WorkspaceRecord).where(WorkspaceService._visible(principal))
        if changed_since is None:
            query = query.where(WorkspaceRecord.deleted_at.is_(None))
        else:
            query = query.where(WorkspaceRecord.updated_at > changed_since)
        if cursor:
            try:
                query = query.where(WorkspaceRecord.id > uuid.UUID(cursor))
            except ValueError as exc:
                raise ValidationDomainError("The cursor is not valid.") from exc
        rows = (await db.execute(query.order_by(WorkspaceRecord.id).limit(limit + 1))).scalars().all()
        more = len(rows) > limit
        rows = rows[:limit]
        return WorkspaceFeed(
            records=[_out(row) for row in rows],
            next_cursor=str(rows[-1].id) if more else None,
            server_time=now - COMMIT_LAG,
            access={
                name: WorkspaceAccess(read=can_read(principal, c), write=can_write(principal, c))
                for name, c in COLLECTIONS.items()
            },
        )

    @staticmethod
    async def _find(
        db: AsyncSession, *, principal: AuthenticatedPrincipal, name: str, record_id: str
    ) -> WorkspaceRecord | None:
        owner = principal.user_id if COLLECTIONS[name].personal else None
        return (
            await db.execute(
                select(WorkspaceRecord)
                .where(
                    WorkspaceRecord.organization_id == principal.organization_id,
                    WorkspaceRecord.collection == name,
                    WorkspaceRecord.record_id == record_id,
                    WorkspaceRecord.owner_user_id.is_not_distinct_from(owner),
                )
                .with_for_update()
                .execution_options(populate_existing=True)
            )
        ).scalar_one_or_none()

    @staticmethod
    async def _audit(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        row: WorkspaceRecord,
        verb: str,
        request: Request | None,
    ) -> None:
        collection = COLLECTIONS[row.collection]
        if collection.personal:
            return
        label = str(row.data.get(collection.label) or row.record_id)[:160]
        await AuditService.record(
            db,
            action=f"{collection.noun.upper().replace(' ', '_')}_{verb.upper()}",
            module=row.collection,
            actor_email=principal.email,
            actor_user_id=principal.user_id,
            organization_id=principal.organization_id,
            portal_type=principal.portal_type,
            target_type=row.collection,
            target_id=row.record_id,
            outcome="success",
            detail=f"{verb.capitalize()} {collection.noun} '{label}'.",
            request=request,
        )

    @staticmethod
    def _conflict(collection: Collection, row: WorkspaceRecord) -> ConflictError:
        return ConflictError(
            f"Someone else changed this {collection.noun} first.",
            details={"record": _out(row).model_dump(mode="json")},
        )

    @staticmethod
    async def put(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        name: str,
        record_id: str,
        payload: WorkspaceRecordPut,
        request: Request | None = None,
    ) -> WorkspaceRecordOut:
        collection = _require_write(principal, name)
        data = _clean(collection, record_id, payload.data)
        await set_transaction_tenant_context(db, principal.organization_id)
        row = await WorkspaceService._find(db, principal=principal, name=name, record_id=record_id)

        if row is None:
            if payload.base_version is not None:
                raise NotFoundError(f"This {collection.noun} no longer exists.")
            created = await db.execute(
                insert(WorkspaceRecord)
                .values(
                    organization_id=principal.organization_id,
                    collection=name,
                    record_id=record_id,
                    owner_user_id=principal.user_id if collection.personal else None,
                    data=data,
                    created_by_user_id=principal.user_id,
                    updated_by_user_id=principal.user_id,
                )
                .on_conflict_do_nothing(constraint="uq_workspace_records_key")
                .returning(WorkspaceRecord.id)
            )
            is_new = created.scalar_one_or_none() is not None
            row = await WorkspaceService._find(db, principal=principal, name=name, record_id=record_id)
            if row is None:
                raise ConflictError(f"This {collection.noun} could not be saved. Try again.")
            if not is_new:
                raise WorkspaceService._conflict(collection, row)
            await WorkspaceService._audit(db, principal=principal, row=row, verb="created", request=request)
            return _out(row)

        if row.deleted_at is not None:
            raise NotFoundError(f"This {collection.noun} was deleted.")
        if row.version != payload.base_version:
            raise WorkspaceService._conflict(collection, row)
        if row.data != data:
            row.data = data
            row.version += 1
            row.updated_by_user_id = principal.user_id
            await db.flush()
            await db.refresh(row)
            await WorkspaceService._audit(db, principal=principal, row=row, verb="updated", request=request)
        return _out(row)

    @staticmethod
    async def delete(
        db: AsyncSession,
        *,
        principal: AuthenticatedPrincipal,
        name: str,
        record_id: str,
        request: Request | None = None,
    ) -> None:
        _require_write(principal, name)
        await set_transaction_tenant_context(db, principal.organization_id)
        row = await WorkspaceService._find(db, principal=principal, name=name, record_id=record_id)
        if row is None or row.deleted_at is not None:
            return
        row.deleted_at = datetime.now(timezone.utc)
        row.version += 1
        row.updated_by_user_id = principal.user_id
        await db.flush()
        await WorkspaceService._audit(db, principal=principal, row=row, verb="deleted", request=request)

    @staticmethod
    async def count_form_submission(
        db: AsyncSession, *, principal: AuthenticatedPrincipal, record_id: str
    ) -> WorkspaceRecordOut:
        """People who fill in a form can't edit it, so the server keeps its count."""
        await set_transaction_tenant_context(db, principal.organization_id)
        row = (
            await db.execute(
                select(WorkspaceRecord)
                .where(
                    WorkspaceService._visible(principal),
                    WorkspaceRecord.collection == "custom-forms",
                    WorkspaceRecord.record_id == record_id,
                    WorkspaceRecord.deleted_at.is_(None),
                )
                .with_for_update()
            )
        ).scalar_one_or_none()
        if row is None:
            raise NotFoundError("This form is not available.")
        row.data = {**row.data, "submissionsCount": int(row.data.get("submissionsCount") or 0) + 1}
        row.version += 1
        await db.flush()
        await db.refresh(row)
        return _out(row)
