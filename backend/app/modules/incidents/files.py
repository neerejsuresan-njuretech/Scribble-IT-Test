"""The attached files themselves, kept in UPLOAD_STORAGE_DIR, which the daily backup includes."""

from __future__ import annotations

import hashlib
import os
import shutil
import uuid
from collections.abc import AsyncIterator
from pathlib import Path

from app.core.config import get_settings
from app.core.exceptions import NotFoundError, PayloadTooLargeError, ServiceUnavailableError, ValidationDomainError
from app.db.models.itsm import IncidentAttachment
from app.modules.incidents.schemas import STORED_PREFIX

MIN_FREE_BYTES = 1024**3


def attachment_path(attachment: IncidentAttachment) -> Path:
    """Built from ids only. The name and key that a client sends never become part of a path."""
    return (
        Path(get_settings().upload_storage_dir)
        / "incidents"
        / str(attachment.organization_id)
        / str(attachment.id)
    )


async def store_attachment(attachment: IncidentAttachment, content: AsyncIterator[bytes]) -> None:
    limit = get_settings().max_upload_bytes
    attachment.id = attachment.id or uuid.uuid4()
    path = attachment_path(attachment)
    path.parent.mkdir(parents=True, exist_ok=True)
    if shutil.disk_usage(path.parent).free < MIN_FREE_BYTES:
        raise ServiceUnavailableError("The server is almost out of disk space, so the file was not saved.")
    partial = path.with_suffix(".part")
    digest = hashlib.sha256()
    size = 0
    try:
        with partial.open("wb") as out:
            async for chunk in content:
                size += len(chunk)
                if size > limit:
                    raise PayloadTooLargeError(f"A file can be {limit // 1024**2} MB at most.")
                digest.update(chunk)
                out.write(chunk)
            out.flush()
            os.fsync(out.fileno())
        if size == 0:
            raise ValidationDomainError("The file is empty.")
        partial.replace(path)
    finally:
        partial.unlink(missing_ok=True)
    attachment.size_bytes = size
    attachment.checksum_sha256 = digest.hexdigest()
    attachment.storage_key = f"{STORED_PREFIX}{attachment.id}"


def stored_file(attachment: IncidentAttachment) -> Path:
    path = attachment_path(attachment)
    if not attachment.storage_key.startswith(STORED_PREFIX) or not path.is_file():
        raise NotFoundError("Only the details of this file were saved, not the file itself.")
    return path
