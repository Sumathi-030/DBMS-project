from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database import get_db
from app.models import SavedTutorial, Tutorial, User, YarnType
from app.schemas.catalog import TutorialOut, YarnOut

router = APIRouter(tags=["yarns & tutorials"])


def _saved_ids(db: Session, user: User) -> set[int]:
    return set(db.scalars(select(SavedTutorial.tutorial_id).where(SavedTutorial.user_id == user.id)))


def _tutorial_out(t: Tutorial, saved: set[int]) -> TutorialOut:
    return TutorialOut(id=t.id, title=t.title, content=t.content, difficulty=t.difficulty, is_saved=t.id in saved)


@router.get("/yarns", response_model=list[YarnOut])
def list_yarns(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.scalars(select(YarnType).order_by(YarnType.weight, YarnType.name)).all()


@router.get("/tutorials", response_model=list[TutorialOut])
def list_tutorials(
    saved_only: bool = False, db: Session = Depends(get_db), user: User = Depends(get_current_user)
):
    saved = _saved_ids(db, user)
    tutorials = db.scalars(select(Tutorial).order_by(Tutorial.id)).all()
    return [_tutorial_out(t, saved) for t in tutorials if not saved_only or t.id in saved]


@router.get("/tutorials/{tutorial_id}", response_model=TutorialOut)
def get_tutorial(tutorial_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = db.get(Tutorial, tutorial_id)
    if t is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tutorial not found")
    return _tutorial_out(t, _saved_ids(db, user))


@router.post("/tutorials/{tutorial_id}/save", status_code=status.HTTP_204_NO_CONTENT)
def save_tutorial(tutorial_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if db.get(Tutorial, tutorial_id) is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Tutorial not found")
    if db.get(SavedTutorial, (user.id, tutorial_id)) is None:  # idempotent
        db.add(SavedTutorial(user_id=user.id, tutorial_id=tutorial_id))
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.delete("/tutorials/{tutorial_id}/save", status_code=status.HTTP_204_NO_CONTENT)
def unsave_tutorial(tutorial_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    row = db.get(SavedTutorial, (user.id, tutorial_id))
    if row is not None:
        db.delete(row)
        db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
