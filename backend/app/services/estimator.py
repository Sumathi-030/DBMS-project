"""Yarn and cost estimator. Simple formulas, documented assumptions."""
import math

# Approximate yards of yarn used per single crochet stitch (amigurumi-tight gauge).
# These are assumptions for a student project, not measured values.
YARDS_PER_STITCH: dict[str, float] = {
    "lace": 0.03,
    "fingering": 0.04,
    "sport": 0.05,
    "dk": 0.06,
    "worsted": 0.08,
    "bulky": 0.11,
    "super_bulky": 0.15,
}


def normalize_weight(weight: str) -> str:
    return weight.strip().lower().replace(" ", "_").replace("-", "_")


def estimate(
    total_stitches: int,
    yarn_weight: str,
    yards_per_skein: int | None = None,
    price_per_skein: float | None = None,
    waste_buffer: float = 0.15,
) -> dict:
    """yards = stitches * yards_per_stitch * (1 + waste); skeins = ceil(yards / yards_per_skein)."""
    key = normalize_weight(yarn_weight)
    if key not in YARDS_PER_STITCH:
        raise ValueError(f"Unknown yarn weight '{yarn_weight}'.")

    yards = round(total_stitches * YARDS_PER_STITCH[key] * (1 + waste_buffer), 2)
    skeins = math.ceil(yards / yards_per_skein) if yards_per_skein else None
    cost = round(skeins * float(price_per_skein), 2) if skeins and price_per_skein is not None else None

    return {
        "total_stitches": total_stitches,
        "yarn_weight": key,
        "yards_needed": yards,
        "skeins_needed": skeins,
        "total_cost": cost,
        "waste_buffer": waste_buffer,
    }
