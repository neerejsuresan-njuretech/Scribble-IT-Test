from __future__ import annotations

from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import AwareDatetime
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.tenant import AuthenticatedPrincipal, get_current_principal
from app.db.session import get_db_session
from app.modules.workspace.schemas import WorkspaceFeed, WorkspaceRecordOut, WorkspaceRecordPut
from app.modules.workspace.service import WorkspaceService

router = APIRouter(prefix="/workspace", tags=["Workspace Records"])


@router.get("/records", response_model=WorkspaceFeed)
async def list_records(
    cursor: str | None = Query(default=None, max_length=64),
    limit: int = Query(default=500, ge=1, le=500),
    changed_since: AwareDatetime | None = Query(default=None),
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
) -> WorkspaceFeed:
    return await WorkspaceService.feed(
        db, principal=principal, cursor=cursor, limit=limit, changed_since=changed_since
    )


@router.put("/records/{collection}/{record_id}", response_model=WorkspaceRecordOut)
async def put_record(
    collection: str,
    record_id: str,
    payload: WorkspaceRecordPut,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
) -> WorkspaceRecordOut:
    return await WorkspaceService.put(
        db, principal=principal, name=collection, record_id=record_id, payload=payload, request=request
    )


@router.delete(
    "/records/{collection}/{record_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_model=None,
)
async def delete_record(
    collection: str,
    record_id: str,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
) -> None:
    await WorkspaceService.delete(
        db, principal=principal, name=collection, record_id=record_id, request=request
    )


@router.post("/custom-forms/{record_id}/submissions", response_model=WorkspaceRecordOut)
async def count_form_submission(
    record_id: str,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: AsyncSession = Depends(get_db_session),
) -> WorkspaceRecordOut:
    return await WorkspaceService.count_form_submission(db, principal=principal, record_id=record_id)
