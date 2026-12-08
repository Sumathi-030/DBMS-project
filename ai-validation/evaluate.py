"""Batch evaluation of the real LLM + validator (for the report's results section).

    python evaluate.py --dry-run     # offline check that the script works (no API key)
    python evaluate.py               # real run: needs ANTHROPIC_API_KEY and `pip install anthropic`

Writes: evaluation_results.csv, evaluation_summary.md, eval_patterns/<n>.txt
"""
import argparse, csv, json, os, statistics, sys
from pathlib import Path
from stitchcraft_ai.generator import generate_pattern
from stitchcraft_ai.render import render_pattern

PROMPTS = [
    "a small amigurumi ball",
    "a round coaster about 10 cm wide",
    "a flat rectangular dishcloth, beginner friendly",
    "a simple granny-style square, 15 cm",
    "a small amigurumi mouse",
    "a basic beanie hat for an adult",
    "a heart-shaped keychain",
    "a cube for a baby toy",
    "a simple scarf in half double crochet",
    "a mini amigurumi mushroom",
    "a bookmark with straight edges",
    "a small flat circle motif to use as a flower centre",
    "a phone sock / cosy for a standard smartphone",
    "an amigurumi bunny head",
    "a pot holder, square, 18 cm",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry-run", action="store_true", help="use a fake LLM (offline)")
    ap.add_argument("--max-attempts", type=int, default=3)
    args = ap.parse_args()

    if args.dry_run:
        from tests.helpers import FakeLLM, good_dict
        bad = good_dict(); bad["rows"][2]["total_stitches"] = 17
        client = FakeLLM([json.dumps(good_dict()), json.dumps(bad), json.dumps(good_dict())])
        prompts = PROMPTS[:3]
    else:
        if not os.environ.get("ANTHROPIC_API_KEY"):
            sys.exit("ANTHROPIC_API_KEY is not set. See the guide, step 4.")
        from stitchcraft_ai.generator import AnthropicClient
        client, prompts = AnthropicClient(), PROMPTS

    Path("eval_patterns").mkdir(exist_ok=True)
    rows = []
    for n, prompt in enumerate(prompts, 1):
        try:
            r = generate_pattern(client, prompt, max_attempts=args.max_attempts)
            status = "pass" if r.success else "fail"
            first = r.success and r.attempts == 1
            issues = "; ".join(str(i) for i in r.report.errors) if r.report and not r.success else "; ".join(r.last_problems)
            if r.pattern:
                Path(f"eval_patterns/{n:02d}.txt").write_text(
                    f"{r.pattern.title} ({r.pattern.difficulty}, {r.pattern.hook_size_mm} mm)\n\n"
                    + render_pattern(r.pattern) + "\n", encoding="utf-8")
            rows.append([n, prompt, status, r.attempts, first, issues])
        except Exception as e:                      # network / API errors
            rows.append([n, prompt, "error", 0, False, f"{type(e).__name__}: {e}"])
        print(f"[{n}/{len(prompts)}] {rows[-1][2]:5} attempts={rows[-1][3]}  {prompt}")

    with open("evaluation_results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id", "prompt", "status", "attempts", "first_attempt_pass", "issues"])
        w.writerows(rows)

    ok = [r for r in rows if r[2] != "error"]
    first = sum(1 for r in ok if r[4])
    final = sum(1 for r in ok if r[2] == "pass")
    avg = statistics.mean(r[3] for r in ok) if ok else 0
    summary = (
        f"# Evaluation summary\n\n"
        f"| Metric | Result |\n|---|---|\n"
        f"| Prompts run | {len(rows)} (API errors: {len(rows) - len(ok)}) |\n"
        f"| Passed validator on first attempt | {first}/{len(ok)} ({100 * first / max(len(ok), 1):.0f}%) |\n"
        f"| Passed after repair loop (max {args.max_attempts} attempts) | {final}/{len(ok)} ({100 * final / max(len(ok), 1):.0f}%) |\n"
        f"| Average attempts | {avg:.2f} |\n\n"
        "| # | Prompt | Result | Attempts |\n|---|---|---|---|\n"
        + "\n".join(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} |" for r in rows) + "\n")
    Path("evaluation_summary.md").write_text(summary, encoding="utf-8")
    print("\n" + summary)


if __name__ == "__main__":
    main()
