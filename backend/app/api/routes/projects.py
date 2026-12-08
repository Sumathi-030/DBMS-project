
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_owned_project
from app.database import get_db
from app.models import Pattern, Project, User
from app.schemas.pattern import PatternSummary
from app.schemas.project import (
    ProjectCreate,
    ProjectDetail,
    ProjectOut,
    ProjectUpdate,
)

router = APIRouter(prefix="/projects", tags=["projects"])


def _pattern_summary(pattern: Pattern) -> PatternSummary:
    """Build a pattern summary from database columns and JSON data."""

    meta = pattern.pattern_json or {}

    return PatternSummary(
        id=pattern.id,
        version=pattern.version,
        total_stitches=meta.get("total_stitches"),
        is_valid=pattern.validation_status == "valid",
        created_at=pattern.created_at,
    )


def _out(project: Project, pattern_count: int) -> ProjectOut:
    """Build a project response with its pattern count."""

    return ProjectOut.model_validate(project).model_copy(
        update={"pattern_count": pattern_count}
    )


@router.get("", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    projects = db.scalars(
        select(Project)
        .where(Project.user_id == user.id)
        .order_by(Project.created_at.desc(), Project.id.desc())
    ).all()

    if not projects:
        return []

    counts = dict(
        db.execute(
            select(Pattern.project_id, func.count(Pattern.id))
            .where(Pattern.project_id.in_([project.id for project in projects]))
            .group_by(Pattern.project_id)
        ).all()
    )

    return [
        _out(project, counts.get(project.id, 0))
        for project in projects
    ]


@router.post(
    "",
    response_model=ProjectOut,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = Project(
        user_id=user.id,
        **payload.model_dump(),
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return _out(project, 0)


@router.get("/{project_id}", response_model=ProjectDetail)
def get_project(
    project_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = get_owned_project(db, project_id, user)

    pattern_summaries = [
        _pattern_summary(pattern)
        for pattern in project.patterns
    ]

    project_data = ProjectOut.model_validate(project).model_dump()
    project_data["pattern_count"] = len(pattern_summaries)

    return ProjectDetail(
        **project_data,
        patterns=pattern_summaries,
    )


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = get_owned_project(db, project_id, user)

    changes = payload.model_dump(exclude_unset=True)

    for field in ("project_name", "status"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_ENTITY,
                f"{field} cannot be null",
            )

    for field, value in changes.items():
        setattr(project, field, value)

    project.updated_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(project)

    return _out(project, len(project.patterns))


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_project(
    project_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    project = get_owned_project(db, project_id, user)

    db.delete(project)
    db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
