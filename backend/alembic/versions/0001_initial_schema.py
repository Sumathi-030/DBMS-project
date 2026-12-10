
"""Initial schema matching current StitchCraft AI ORM models.

Revision ID: 0001
Revises:
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tutorials",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("title", sa.String(150), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("difficulty", sa.String(30), nullable=False),
        sa.Column("category", sa.String(80), nullable=True),
        sa.Column("video_url", sa.Text(), nullable=True),
        sa.Column("thumbnail_url", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint(
            "difficulty IN ('Beginner', 'Intermediate', 'Advanced')",
            name="ck_tutorials_difficulty",
        ),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("username", sa.String(50), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("email"),
    )

    op.create_table(
        "yarn_types",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("yarn_name", sa.String(100), nullable=False),
        sa.Column("yarn_weight", sa.String(50), nullable=False),
        sa.Column("yards_per_skein", sa.Numeric(10, 2), nullable=False),
        sa.Column("price_per_skein", sa.Numeric(10, 2), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint("yards_per_skein > 0", name="ck_yarn_yards_positive"),
        sa.CheckConstraint("price_per_skein >= 0", name="ck_yarn_price_nonnegative"),
    )

    op.create_table(
        "projects",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("project_name", sa.String(100), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("difficulty", sa.String(30), nullable=True),
        sa.Column("status", sa.String(30), server_default="planning", nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_projects_user_id", "projects", ["user_id"], unique=False)

    op.create_table(
        "saved_tutorials",
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("tutorial_id", sa.Uuid(), nullable=False),
        sa.Column("saved_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["tutorial_id"], ["tutorials.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id", "tutorial_id"),
    )
    op.create_index(
        "ix_saved_tutorials_tutorial_id",
        "saved_tutorials",
        ["tutorial_id"],
        unique=False,
    )

    op.create_table(
        "patterns",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("project_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.Integer(), server_default=sa.text("1"), nullable=False),
        sa.Column("pattern_name", sa.String(150), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("pattern_json", postgresql.JSONB(), nullable=False),
        sa.Column("validation_status", sa.String(20), server_default="pending", nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("project_id", "version", name="uq_pattern_project_version"),
        sa.CheckConstraint("version > 0", name="ck_patterns_version_positive"),
        sa.CheckConstraint(
            "validation_status IN ('pending', 'valid', 'invalid')",
            name="ck_patterns_validation_status",
        ),
    )
    op.create_index("ix_patterns_project_id", "patterns", ["project_id"], unique=False)

    op.create_table(
        "pattern_rounds",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("pattern_id", sa.Uuid(), nullable=False),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column("instruction", sa.Text(), nullable=False),
        sa.Column("stitch_count", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["pattern_id"], ["patterns.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("pattern_id", "round_number", name="uq_pattern_round_number"),
        sa.CheckConstraint("round_number > 0", name="ck_pattern_rounds_number_positive"),
        sa.CheckConstraint("stitch_count >= 0", name="ck_pattern_rounds_stitch_count_nonnegative"),
    )
    op.create_index(
        "ix_pattern_rounds_pattern_id",
        "pattern_rounds",
        ["pattern_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_pattern_rounds_pattern_id", table_name="pattern_rounds")
    op.drop_table("pattern_rounds")

    op.drop_index("ix_patterns_project_id", table_name="patterns")
    op.drop_table("patterns")

    op.drop_index("ix_saved_tutorials_tutorial_id", table_name="saved_tutorials")
    op.drop_table("saved_tutorials")

    op.drop_index("ix_projects_user_id", table_name="projects")
    op.drop_table("projects")

    op.drop_table("yarn_types")
    op.drop_table("users")
    op.drop_table("tutorials")
