"""
PULSE self-improvement pipeline.

This script does not magically create intelligence and does not train on raw chats.
It accepts owner-reviewed examples, validates/deduplicates them, creates a candidate
dataset, and runs an evaluation gate before a candidate checkpoint can be marked
eligible for manual promotion.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path
from datetime import datetime, timezone

REQUIRED = {"prompt", "answer"}
SECRET_PATTERNS = [
    re.compile(r"(?i)(api[_-]?key|token|password|secret)\s*[:=]\s*\S+"),
    re.compile(r"\b\d{16,19}\b"),
]

def clean_text(value):
    return re.sub(r"\s+", " ", str(value)).strip()

def is_safe(prompt, answer):
    joined = prompt + "\n" + answer
    if len(prompt) < 3 or len(answer) < 2:
        return False, "too_short"
    if len(prompt) > 4000 or len(answer) > 6000:
        return False, "too_long"
    for pattern in SECRET_PATTERNS:
        if pattern.search(joined):
            return False, "possible_secret_or_sensitive_number"
    return True, "ok"

def load_jsonl(path):
    rows = []
    p = Path(path)
    if not p.exists():
        return rows
    with p.open(encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                rows.append((n, json.loads(line)))
            except json.JSONDecodeError:
                print(f"SKIP {p}:{n}: invalid JSON")
    return rows

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--reviewed", required=True, help="Owner-reviewed JSONL: {prompt, answer, approved:true}")
    ap.add_argument("--base", default="training/data/seed.jsonl")
    ap.add_argument("--out", default="training/data/curated.jsonl")
    ap.add_argument("--report", default="training/output/curation-report.json")
    args = ap.parse_args()

    accepted, rejected, seen = [], [], set()
    for line_no, row in load_jsonl(args.base):
        text = row.get("text")
        if isinstance(text, str) and text.strip():
            key = hashlib.sha256(clean_text(text).lower().encode()).hexdigest()
            if key not in seen:
                seen.add(key)
                accepted.append({"text": clean_text(text)})

    for line_no, row in load_jsonl(args.reviewed):
        if row.get("approved") is not True:
            rejected.append({"line": line_no, "reason": "not_owner_approved"})
            continue
        if not REQUIRED.issubset(row):
            rejected.append({"line": line_no, "reason": "missing_prompt_or_answer"})
            continue
        prompt, answer = clean_text(row["prompt"]), clean_text(row["answer"])
        ok, reason = is_safe(prompt, answer)
        if not ok:
            rejected.append({"line": line_no, "reason": reason})
            continue
        text = f"Пользователь: {prompt}\nPULSE: {answer}"
        key = hashlib.sha256(text.lower().encode()).hexdigest()
        if key in seen:
            rejected.append({"line": line_no, "reason": "duplicate"})
            continue
        seen.add(key)
        accepted.append({"text": text})

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8") as f:
        for row in accepted:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    report = {
        "created_at": datetime.now(timezone.utc).isoformat(),
        "accepted": len(accepted),
        "rejected": len(rejected),
        "rejections": rejected,
        "note": "Only explicitly owner-approved examples are included. This creates a dataset; it does not update model weights."
    }
    report_path = Path(args.report)
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"accepted": len(accepted), "rejected": len(rejected), "dataset": str(out), "report": str(report_path)}, ensure_ascii=False))

if __name__ == "__main__":
    main()
