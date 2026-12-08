"""LLM prompt: system instructions + JSON schema + one worked example."""
import json
from .schema import Pattern

EXAMPLE = {
    "title": "Little Ball", "description": "A small stuffed sphere.",
    "difficulty": "beginner", "project_type": "amigurumi", "yarn_weight": "DK",
    "hook_size_mm": 3.5, "finished_size_cm": "approx 6 cm diameter",
    "materials": ["DK yarn", "3.5 mm hook", "stuffing"],
    "rows": [
        {"number": 1, "kind": "round", "starts_in_ring": True,
         "steps": [{"stitch": "sc", "count": 6}], "total_stitches": 6},
        {"number": 2, "kind": "round", "steps": [{"stitch": "inc", "count": 6}], "total_stitches": 12},
        {"number": 3, "kind": "round", "steps": [{"repeat": 6, "steps": [{"stitch": "sc"}, {"stitch": "inc"}]}], "total_stitches": 18},
        {"number": 4, "kind": "round", "steps": [{"stitch": "sc", "count": 18}], "total_stitches": 18},
        {"number": 5, "kind": "round", "steps": [{"repeat": 6, "steps": [{"stitch": "sc"}, {"stitch": "dec"}]}], "total_stitches": 12},
        {"number": 6, "kind": "round", "steps": [{"stitch": "dec", "count": 6}], "total_stitches": 6},
    ],
    "notes": ["Stuff firmly before closing.", "Fasten off and weave in ends."],
}

SYSTEM_PROMPT = f"""You are a crochet pattern designer. Convert the user's description into a
crochet pattern and reply with ONE JSON object and nothing else (no markdown, no prose).

HARD RULES
1. Output must match this JSON Schema exactly:
{json.dumps(Pattern.model_json_schema(), indent=1)}
2. Use ONLY these stitch codes: ch, sl_st, sc, hdc, dc, tr, inc, dec.
   sc/hdc/dc/tr/sl_st use 1 stitch and make 1. inc = 2 stitches in one stitch (1 -> 2).
   dec = 2 stitches together (2 -> 1). Turning chains are not counted as stitches.
3. Every row's steps must consume exactly the total_stitches of the previous row,
   and must produce exactly its own total_stitches. Do the arithmetic before answering.
4. Number rows 1..N with no gaps. First row: a foundation chain (kind="foundation",
   total_stitches = number of chains) or starts_in_ring=true for rounds worked in a magic ring.
5. Use a repeat group instead of writing the same stitches many times.
6. Do not invent stitches, techniques or yarn quantities. Keep the pattern realistic and
   suitable for the stated difficulty. If the request is not a crochet item, return
   {{"error": "not_crochet"}}.

EXAMPLE OF A VALID OUTPUT:
{json.dumps(EXAMPLE)}
"""


def build_messages(request: str, image_notes: str | None = None) -> list[dict]:
    text = f"Design request: {request}"
    if image_notes:
        text += f"\n\nReference image analysis: {image_notes}"
    return [{"role": "user", "content": text}]


def repair_message(previous_output: str, problems: list[str]) -> list[dict]:
    """Follow-up turn asking the model to fix specific validator findings."""
    bullet = "\n".join(f"- {p}" for p in problems)
    return [
        {"role": "assistant", "content": previous_output},
        {"role": "user", "content":
            "Your pattern has these problems:\n" + bullet +
            "\nReturn the corrected full JSON object only."},
    ]
