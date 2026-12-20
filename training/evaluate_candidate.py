"""Compare a candidate checkpoint's held-out loss against a baseline."""
import argparse
import json
from pathlib import Path
import math
import torch
from datasets import Dataset
from transformers import AutoTokenizer, AutoModelForCausalLM

def evaluate(model_path, data_path, block_size, device):
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForCausalLM.from_pretrained(model_path).to(device)
    model.eval()
    losses = []
    with Path(data_path).open(encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            row = json.loads(line)
            text = row.get("text", "")
            if not text:
                continue
            batch = tokenizer(text, return_tensors="pt", truncation=True, max_length=block_size)
            batch = {k: v.to(device) for k, v in batch.items()}
            if batch["input_ids"].shape[1] < 2:
                continue
            with torch.no_grad():
                loss = model(**batch, labels=batch["input_ids"]).loss
            losses.append(float(loss.cpu()))
    if not losses:
        raise ValueError("No usable evaluation examples")
    mean_loss = sum(losses) / len(losses)
    return {"examples": len(losses), "mean_loss": mean_loss, "perplexity": math.exp(min(mean_loss, 20))}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--candidate", required=True)
    ap.add_argument("--baseline", required=True)
    ap.add_argument("--eval-data", required=True, help="Held-out evaluation JSONL, never used for training")
    ap.add_argument("--out", default="training/output/evaluation-gate.json")
    ap.add_argument("--block-size", type=int, default=256)
    args = ap.parse_args()
    device = "cuda" if torch.cuda.is_available() else "cpu"
    candidate = evaluate(args.candidate, args.eval_data, args.block_size, device)
    baseline = evaluate(args.baseline, args.eval_data, args.block_size, device)
    # Loss must improve by at least 1%; promotion remains a separate human-reviewed action.
    passed = candidate["mean_loss"] <= baseline["mean_loss"] * 0.99
    result = {
        "candidate": args.candidate,
        "baseline": args.baseline,
        "candidate_metrics": candidate,
        "baseline_metrics": baseline,
        "gate_passed": passed,
        "promotion": "eligible_for_owner_review" if passed else "rejected_keep_baseline",
        "warning": "Lower token loss does not prove factuality, safety, or helpfulness. Run behavioral and safety evaluations too."
    }
    Path(args.out).parent.mkdir(parents=True, exist_ok=True)
    Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
