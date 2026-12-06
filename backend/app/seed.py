"""Seed yarn types and tutorials. Safe to run repeatedly:  python -m app.seed"""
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
    ("Magic ring", "beginner", "Wrap the yarn twice around two fingers, insert the hook, pull up a loop and chain 1. Work your first round of stitches into the ring, then pull the tail to close it."),
    ("Single crochet (sc)", "beginner", "Insert the hook into the stitch, yarn over and pull up a loop, yarn over and pull through both loops."),
    ("Increase (inc)", "beginner", "Work 2 single crochet stitches into the same stitch. This adds one stitch to the round."),
    ("Invisible decrease (dec)", "beginner", "Insert the hook into the front loop of the next 2 stitches, yarn over, pull through both, then yarn over and pull through the 2 loops on the hook."),
    ("Reading a pattern: counting stitches", "beginner", "The number in brackets at the end of each round is the stitch count. Check it after every round to catch mistakes early."),
]


def seed() -> None:
    with SessionLocal() as db:
        for name, weight, yards, price in YARNS:
            if db.scalar(select(YarnType).where(YarnType.name == name)) is None:
                db.add(YarnType(name=name, weight=weight, yards_per_skein=yards, price=price))
        for title, difficulty, content in TUTORIALS:
            if db.scalar(select(Tutorial).where(Tutorial.title == title)) is None:
                db.add(Tutorial(title=title, difficulty=difficulty, content=content))
        db.commit()


if __name__ == "__main__":
    seed()
    print("Seeded yarn types and tutorials.")
