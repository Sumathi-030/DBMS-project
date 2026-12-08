
"""Seed sample yarn types and tutorials for local development and tests.

This function is idempotent: existing matching records are not duplicated.
Do not run this script against a populated production database.
"""

from sqlalchemy import select

from app.database import SessionLocal
from app.models import Tutorial, YarnType


YARNS = [
    ("Cotton DK (50g)", "dk", 125, 3.50),
    ("Acrylic Worsted (100g)", "worsted", 200, 4.00),
    ("Cotton Worsted (100g)", "worsted", 180, 5.50),
    ("Chunky Acrylic (100g)", "bulky", 110, 5.00),
    ("Fingering Wool (50g)", "fingering", 230, 6.50),
]

TUTORIALS = [
    (
        "Magic ring",
        "Beginner",
        "Wrap the yarn twice around two fingers, insert the hook, "
        "pull up a loop and chain 1. Work your first round of stitches "
        "into the ring, then pull the tail to close it.",
    ),
    (
        "Single crochet (sc)",
        "Beginner",
        "Insert the hook into the stitch, yarn over and pull up a loop, "
        "yarn over and pull through both loops.",
    ),
    (
        "Increase (inc)",
        "Beginner",
        "Work 2 single crochet stitches into the same stitch. "
        "This adds one stitch to the round.",
    ),
    (
        "Invisible decrease (dec)",
        "Beginner",
        "Insert the hook into the front loop of the next 2 stitches, "
        "yarn over, pull through both, then yarn over and pull through "
        "the 2 loops on the hook.",
    ),
    (
        "Reading a pattern: counting stitches",
        "Beginner",
        "The number in brackets at the end of each round is the stitch "
        "count. Check it after every round to catch mistakes early.",
    ),
]


def seed() -> None:
    """Insert missing sample catalog records without duplicating existing ones."""

    with SessionLocal() as db:
        for name, weight, yards, price in YARNS:
            existing = db.scalar(
                select(YarnType).where(YarnType.yarn_name == name)
            )

            if existing is None:
                db.add(
                    YarnType(
                        yarn_name=name,
                        yarn_weight=weight,
                        yards_per_skein=yards,
                        price_per_skein=price,
                    )
                )

        for title, difficulty, description in TUTORIALS:
            existing = db.scalar(
                select(Tutorial).where(Tutorial.title == title)
            )

            if existing is None:
                db.add(
                    Tutorial(
                        title=title,
                        difficulty=difficulty,
                        description=description,
                    )
                )

        db.commit()


if __name__ == "__main__":
    seed()
    print("Seeded yarn types and tutorials.")
