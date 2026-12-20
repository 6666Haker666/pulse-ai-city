import argparse
import json
from pathlib import Path
from tokenizers import ByteLevelBPETokenizer

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--vocab-size", type=int, default=16000)
    args = parser.parse_args()

    data_path = Path(args.data)
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)

    def corpus():
        with data_path.open("r", encoding="utf-8") as f:
            for line_no, line in enumerate(f, 1):
                if not line.strip():
                    continue
                try:
                    row = json.loads(line)
                except json.JSONDecodeError as exc:
                    raise ValueError(f"Invalid JSON on line {line_no}: {exc}") from exc
                text = row.get("text")
                if isinstance(text, str) and text.strip():
                    yield text

    tokenizer = ByteLevelBPETokenizer()
    tokenizer.train_from_iterator(
        corpus(),
        vocab_size=args.vocab_size,
        min_frequency=2,
        special_tokens=["<s>", "<pad>", "</s>", "<unk>", "<|user|>", "<|assistant|>"],
    )
    tokenizer.save_model(str(out))
    print(f"Tokenizer saved to {out}")

if __name__ == "__main__":
    main()
