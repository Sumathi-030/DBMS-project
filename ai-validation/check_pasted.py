"""Check LLM output that you copied by hand from a free chat (no API key needed).

1) python check_pasted.py --make-prompt "a small amigurumi ball"
      -> writes prompt_to_paste.txt ; paste its contents into a NEW chat
2) copy the chat's JSON reply into  manual_eval/01.json   (02.json, 03.json ...)
3) python check_pasted.py
      -> validates every file, prints problems, writes manual_eval/summary.md
4) if a file failed, a ready-made correction message is saved as manual_eval/01.repair.md ;
   paste it into the SAME chat, save the new reply as manual_eval/01_2.json (then 01_3.json ...)
"""
import argparse, json, re, statistics
from collections import defaultdict
from pathlib import Path
from pydantic import ValidationError
from stitchcraft_ai.generator import extract_json
from stitchcraft_ai.schema import Pattern
from stitchcraft_ai.validator import validate_pattern
from stitchcraft_ai.render import render_pattern
from stitchcraft_ai.prompts import SYSTEM_PROMPT, build_messages, repair_message


def check_text(raw: str) -> dict:
    """Run one pasted reply through parse -> schema -> stitch-count validator."""
    try:
        data = extract_json(raw)
    except json.JSONDecodeError as e:
        return {"status": "bad_json", "problems": [f"output was not valid JSON ({e})"], "pattern": None}
    try:
        pattern = Pattern.model_validate(data)
    except ValidationError as e:
        probs = [f"schema error at {'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors()[:10]]
        return {"status": "schema_error", "problems": probs, "pattern": None}
    report = validate_pattern(pattern)
    if report.ok:
        return {"status": "pass", "problems": [], "pattern": pattern}
    return {"status": "count_errors", "pattern": pattern,
            "problems": [f"{i} Suggestion: {i.suggestion}" for i in report.errors]}


def parse_name(path: Path):
    """01.json -> ('01', 1) ; 01_2.json -> ('01', 2)"""
    m = re.fullmatch(r"(\d+)(?:_(\d+))?", path.stem)
    return (m.group(1), int(m.group(2) or 1)) if m else (None, None)


def make_prompt(request: str):
    text = SYSTEM_PROMPT + "\n\n" + build_messages(request)[0]["content"] + "\n"
    Path("prompt_to_paste.txt").write_text(text, encoding="utf-8")
    print("Saved prompt_to_paste.txt - paste ALL of it into a new chat.")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--make-prompt", metavar="REQUEST")
    ap.add_argument("--dir", default="manual_eval")
    args = ap.parse_args()
    if args.make_prompt:
        return make_prompt(args.make_prompt)

    d = Path(args.dir)
    if not d.exists():
        d.mkdir()
        return print(f"Created folder '{d}'. Save each chat reply there as 01.json, 02.json ... then run again.")

    groups = defaultdict(dict)
    for f in sorted(d.iterdir()):
        if f.suffix in (".json", ".txt"):
            pid, attempt = parse_name(f)
            if pid:
                groups[pid][attempt] = f
    if not groups:
        return print(f"No files like 01.json found in '{d}'.")

    rows = []
    for pid, attempts in sorted(groups.items()):
        results = {}
        for n, f in sorted(attempts.items()):
            results[n] = check_text(f.read_text(encoding="utf-8"))
        last_n = max(results); last = results[last_n]
        print(f"\n=== Prompt {pid}: {len(results)} attempt(s) ===")
        for n, r in results.items():
            print(f"  attempt {n}: {r['status']}")
            for p in r["problems"]:
                print(f"     {p}")
        if last["status"] == "pass":
            print("  Final pattern:\n" + "\n".join("     " + l for l in render_pattern(last["pattern"]).splitlines()))
        else:
            raw = attempts[last_n].read_text(encoding="utf-8")
            msg = repair_message(raw, last["problems"])[-1]["content"]
            (d / f"{pid}.repair.md").write_text(msg, encoding="utf-8")
            print(f"  -> correction message saved: {d / (pid + '.repair.md')}")
        rows.append((pid, len(results), results[min(results)]["status"], last["status"]))

    n = len(rows)
    first = sum(1 for r in rows if r[2] == "pass")
    final = sum(1 for r in rows if r[3] == "pass")
    avg = statistics.mean(r[1] for r in rows)
    summary = (
        "# Manual evaluation summary (outputs copied from a chat, no API)\n\n"
        "| Metric | Result |\n|---|---|\n"
        f"| Prompts checked | {n} |\n"
        f"| Passed validator on first attempt | {first}/{n} ({100 * first / n:.0f}%) |\n"
        f"| Passed after correction rounds | {final}/{n} ({100 * final / n:.0f}%) |\n"
        f"| Average attempts | {avg:.2f} |\n\n"
        "| Prompt | Attempts | First attempt | Final |\n|---|---|---|---|\n"
        + "\n".join(f"| {r[0]} | {r[1]} | {r[2]} | {r[3]} |" for r in rows) + "\n")
    (d / "summary.md").write_text(summary, encoding="utf-8")
    print("\n" + summary)


if __name__ == "__main__":
    main()
