
import time
from collections import defaultdict, deque
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import decode_access_token
from app.database import get_db
from app.models import Pattern, Project, User

settings = get_settings()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db),
) -> User:
    user_id = decode_access_token(token)
    user = db.get(User, user_id) if user_id else None

    if user is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            "Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


def get_owned_project(db: Session, project_id: UUID, user: User) -> Project:
    """Return 404 for projects not owned by the current user."""
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.user_id == user.id,
        )
    )

    if project is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")

    return project


def get_owned_pattern(db: Session, pattern_id: UUID, user: User) -> Pattern:
    pattern = db.scalar(
        select(Pattern)
        .join(Project, Pattern.project_id == Project.id)
        .where(
            Pattern.id == pattern_id,
            Project.user_id == user.id,
        )
    )

    if pattern is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pattern not found")

    return pattern


class SlidingWindowLimiter:
    """Per-user, in-memory limiter. Fine for one server process."""

    def __init__(self, limit: int, window_seconds: int = 3600):
        self.limit, self.window = limit, window_seconds
        self.hits: dict[UUID, deque] = defaultdict(deque)

    def check(self, user_id: UUID) -> None:
        now = time.monotonic()
        q = self.hits[user_id]

        while q and now - q[0] > self.window:
            q.popleft()

        if len(q) >= self.limit:
            raise HTTPException(
                status.HTTP_429_TOO_MANY_REQUESTS,
                "Generation limit reached. Try again later.",
            )

        q.append(now)

    def clear(self) -> None:
        self.hits.clear()


generate_limiter = SlidingWindowLimiter(settings.generate_limit_per_hour)


def rate_limit_generate(user: User = Depends(get_current_user)) -> User:
    generate_limiter.check(user.id)
    return user
