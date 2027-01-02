from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class WorkspaceRecordPut(BaseModel):
    model_config = ConfigDict(extra="forbid")

    data: dict[str, Any]
    # The version this change was made from. Leave it out to create the record.
    base_version: int | None = Field(default=None, ge=1)


class WorkspaceRecordOut(BaseModel):
    collection: str
    id: str
    version: int
    data: dict[str, Any]
    deleted: bool
    created_at: datetime
    updated_at: datetime


class WorkspaceAccess(BaseModel):
    read: bool
    write: bool


class WorkspaceFeed(BaseModel):
    records: list[WorkspaceRecordOut]
    next_cursor: str | None
    # Pass back as changed_since to get what changed after this answer.
    server_time: datetime
    access: dict[str, WorkspaceAccess]
