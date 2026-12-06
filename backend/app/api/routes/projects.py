from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_owned_project
from app.database import get_db
from app.models import Pattern, Project, User, YarnType
from app.schemas.project import ProjectCreate, ProjectDetail, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/projects", tags=["projects"])


def _check_yarn(db: Session, yarn_type_id: int | None) -> None:
    """A bad yarn id would otherwise surface as a database foreign-key error (HTTP 500)."""
    if yarn_type_id is not None and db.get(YarnType, yarn_type_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Yarn type not found")


def _out(project: Project, pattern_count: int) -> ProjectOut:
    return ProjectOut.model_validate(project).model_copy(update={"pattern_count": pattern_count})


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    projects = db.scalars(
        select(Project).where(Project.user_id == user.id).order_by(Project.created_at.desc(), Project.id.desc())
    ).all()
    counts = dict(
        db.execute(
            select(Pattern.project_id, func.count(Pattern.id))
            .where(Pattern.project_id.in_([p.id for p in projects]))
            .group_by(Pattern.project_id)
        ).all()
    )
    return [_out(p, counts.get(p.id, 0)) for p in projects]


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    _check_yarn(db, payload.yarn_type_id)
    project = Project(user_id=user.id, **payload.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return _out(project, 0)


@router.get("/{project_id}", response_model=ProjectDetail)
def get_project(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    project = get_owned_project(db, project_id, user)
    return ProjectDetail.model_validate(project).model_copy(update={"pattern_count": len(project.patterns)})


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int, payload: ProjectUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    project = get_owned_project(db, project_id, user)
    changes = payload.model_dump(exclude_unset=True)
    for field in ("title", "status"):  # these columns are NOT NULL, so an explicit null is a client error
        if field in changes and changes[field] is None:
            raise HTTPException(422, f"{field} cannot be null")
    _check_yarn(db, changes.get("yarn_type_id"))
    for field, value in changes.items():
        setattr(project, field, value)
    db.commit()
    db.refresh(project)
    return _out(project, len(project.patterns))


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(get_owned_project(db, project_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
