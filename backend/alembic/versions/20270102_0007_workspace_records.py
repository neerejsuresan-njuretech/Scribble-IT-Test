"""Workspace records: tasks, projects, calendar, wiki, war rooms and the other workspace pages, with RLS.

Revision ID: 20270102_0007
Revises: 20270101_0006
Create Date: 2027-01-02 06:00:00+00:00
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "20270102_0007"
down_revision = "20270101_0006"
branch_labels = None
depends_on = None

TABLE = "workspace_records"


def _uuid(name: str, target: str | None = None, ondelete: str = "SET NULL", **kwargs: object) -> sa.Column:
    args = [sa.ForeignKey(target, ondelete=ondelete)] if target else []
    return sa.Column(name, postgresql.UUID(as_uuid=True), *args, **kwargs)  # type: ignore[arg-type]


def upgrade() -> None:
    op.create_table(
        TABLE,
        _uuid("id", primary_key=True, nullable=False, server_default=sa.text("gen_random_uuid()")),
        _uuid("organization_id", "organizations.id", "CASCADE", nullable=False),
        sa.Column("collection", sa.String(32), nullable=False),
        sa.Column("record_id", sa.String(64), nullable=False),
        _uuid("owner_user_id", "users.id", "CASCADE", nullable=True),
        sa.Column("data", postgresql.JSONB(), nullable=False, server_default=sa.text("'{}'::jsonb")),
        sa.Column("version", sa.Integer(), nullable=False, server_default=sa.text("1")),
        _uuid("created_by_user_id", "users.id", nullable=True),
        _uuid("updated_by_user_id", "users.id", nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.UniqueConstraint(
            "organization_id",
            "collection",
            "owner_user_id",
            "record_id",
            name="uq_workspace_records_key",
            postgresql_nulls_not_distinct=True,
        ),
    )
    op.create_index("ix_workspace_records_org_updated", TABLE, ["organization_id", "updated_at"])
    op.create_index("ix_workspace_records_deleted_at", TABLE, ["deleted_at"])

    op.execute(
        f"""
        CREATE TRIGGER trg_{TABLE}_updated_at
        BEFORE UPDATE ON {TABLE}
        FOR EACH ROW
        EXECUTE FUNCTION app.set_updated_at();
        """
    )
    op.execute(f"ALTER TABLE {TABLE} ENABLE ROW LEVEL SECURITY;")
    op.execute(f"ALTER TABLE {TABLE} FORCE ROW LEVEL SECURITY;")
    op.execute(
        f"""
        CREATE POLICY {TABLE}_tenant_isolation ON {TABLE}
        USING (
            app.is_rls_bypassed()
            OR organization_id = app.current_organization_id()
        )
        WITH CHECK (
            app.is_rls_bypassed()
            OR organization_id = app.current_organization_id()
        );
        """
    )
    op.execute(
        f"""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'scribble_app') THEN
                GRANT SELECT, INSERT, UPDATE, DELETE ON {TABLE} TO scribble_app;
            END IF;
        END $$;
        """
    )


def downgrade() -> None:
    op.execute(f"DROP POLICY IF EXISTS {TABLE}_tenant_isolation ON {TABLE};")
    op.execute(f"DROP TRIGGER IF EXISTS trg_{TABLE}_updated_at ON {TABLE};")
    op.drop_table(TABLE)
