
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models import SavedTutorial, Tutorial, User, YarnType
from app.schemas.catalog import TutorialOut, YarnOut

router = APIRouter(tags=["yarns & tutorials"])


def _saved_ids(db: Session, user: User) -> set[UUID]:
    """Return tutorial IDs saved by the current user."""

    return set(
        db.scalars(
            select(SavedTutorial.tutorial_id).where(
                SavedTutorial.user_id == user.id
            )
        ).all()
    )


def _tutorial_out(
    tutorial: Tutorial,
    saved: set[UUID],
) -> TutorialOut:
    """Build a tutorial response using the actual database columns."""

    return TutorialOut(
        id=tutorial.id,
        title=tutorial.title,
        description=tutorial.description,
        difficulty=tutorial.difficulty,
        category=tutorial.category,
        video_url=tutorial.video_url,
        thumbnail_url=tutorial.thumbnail_url,
        is_saved=tutorial.id in saved,
    )


@router.get("/yarns", response_model=list[YarnOut])
def list_yarns(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    return db.scalars(
        select(YarnType).order_by(
            YarnType.yarn_weight,
            YarnType.yarn_name,
        )
    ).all()


@router.get("/tutorials", response_model=list[TutorialOut])
def list_tutorials(
    saved_only: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    saved = _saved_ids(db, user)

    query = select(Tutorial).order_by(Tutorial.id)
    tutorials = db.scalars(query).all()

    return [
        _tutorial_out(tutorial, saved)
        for tutorial in tutorials
        if not saved_only or tutorial.id in saved
    ]


@router.get(
    "/tutorials/{tutorial_id}",
    response_model=TutorialOut,
)
def get_tutorial(
    tutorial_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tutorial = db.get(Tutorial, tutorial_id)

    if tutorial is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Tutorial not found",
        )

    return _tutorial_out(tutorial, _saved_ids(db, user))


@router.post(
    "/tutorials/{tutorial_id}/save",
    status_code=status.HTTP_204_NO_CONTENT,
)
def save_tutorial(
    tutorial_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    tutorial = db.get(Tutorial, tutorial_id)

    if tutorial is None:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Tutorial not found",
        )

    # Avoid inserting a duplicate composite primary key.
    existing = db.get(
        SavedTutorial,
        (user.id, tutorial_id),
    )

    if existing is None:
        db.add(
            SavedTutorial(
                user_id=user.id,
                tutorial_id=tutorial_id,
            )
        )
        db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete(
    "/tutorials/{tutorial_id}/save",
    status_code=status.HTTP_204_NO_CONTENT,
)
def unsave_tutorial(
    tutorial_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = db.get(
        SavedTutorial,
        (user.id, tutorial_id),
    )

    if row is not None:
        db.delete(row)
        db.commit()

    return Response(status_code=status.HTTP_204_NO_CONTENT)
