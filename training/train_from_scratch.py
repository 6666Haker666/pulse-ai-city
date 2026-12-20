import argparse
import json
from pathlib import Path

import torch
from datasets import Dataset
from transformers import GPT2Config, GPT2LMHeadModel, GPT2TokenizerFast, Trainer, TrainingArguments, DataCollatorForLanguageModeling


def read_rows(path: str, min_examples: int):
    rows = []
    with Path(path).open("r", encoding="utf-8") as f:
        for line_no, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                item = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on line {line_no}: {exc}") from exc
            value = item.get("text")
            if isinstance(value, str) and value.strip():
                rows.append({"text": value.strip()})
    if len(rows) < min_examples:
        raise ValueError(
            f"Only {len(rows)} usable examples found; need at least {min_examples}. "
            "Do not train on the tiny smoke-test seed file. Prepare a large, licensed, cleaned corpus first."
        )
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--steps", type=int, default=5000)
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--block-size", type=int, default=512)
    parser.add_argument("--min-examples", type=int, default=10000)
    parser.add_argument("--layers", type=int, default=6)
    parser.add_argument("--width", type=int, default=384)
    parser.add_argument("--heads", type=int, default=6)
    args = parser.parse_args()

    if args.width % args.heads:
        raise ValueError("--width must be divisible by --heads")
    if args.steps < 1 or args.batch_size < 1:
        raise ValueError("--steps and --batch-size must be positive")

    rows = read_rows(args.data, args.min_examples)
    print(f"Validated {len(rows):,} training documents.")

    tokenizer_dir = Path(args.tokenizer)
    tokenizer = GPT2TokenizerFast(
        vocab_file=str(tokenizer_dir / "vocab.json"),
        merges_file=str(tokenizer_dir / "merges.txt"),
        bos_token="<s>",
        eos_token="</s>",
        unk_token="<unk>",
        pad_token="<pad>",
    )

    config = GPT2Config(
        vocab_size=len(tokenizer),
        n_positions=args.block_size,
        n_ctx=args.block_size,
        n_embd=args.width,
        n_layer=args.layers,
        n_head=args.heads,
        bos_token_id=tokenizer.bos_token_id,
        eos_token_id=tokenizer.eos_token_id,
        pad_token_id=tokenizer.pad_token_id,
    )

    # All weights start from random initialization. No pretrained model is loaded.
    torch.manual_seed(42)
    model = GPT2LMHeadModel(config)
    parameter_count = sum(p.numel() for p in model.parameters())
    print(f"PULSE initialized from scratch: {parameter_count:,} parameters")

    dataset = Dataset.from_list(rows)

    def tokenize(batch):
        return tokenizer(batch["text"], truncation=True, max_length=args.block_size, add_special_tokens=True)

    tokenized = dataset.map(tokenize, batched=True, remove_columns=["text"])
    split = tokenized.train_test_split(test_size=0.02, seed=42)
    collator = DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False)

    if not torch.cuda.is_available():
        raise RuntimeError(
            "No CUDA GPU detected. Select a GPU runtime in Google Colab. CPU training is not the intended path."
        )

    training_args = TrainingArguments(
        output_dir=args.out,
        max_steps=args.steps,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        gradient_accumulation_steps=4,
        learning_rate=3e-4,
        warmup_steps=min(200, max(10, args.steps // 20)),
        weight_decay=0.1,
        logging_steps=25,
        eval_strategy="steps",
        eval_steps=max(100, min(500, args.steps // 5)),
        save_strategy="steps",
        save_steps=max(100, min(500, args.steps // 5)),
        save_total_limit=2,
        report_to="none",
        fp16=True,
        dataloader_pin_memory=True,
        gradient_checkpointing=True,
        seed=42,
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=split["train"],
        eval_dataset=split["test"],
        data_collator=collator,
        tokenizer=tokenizer,
    )
    trainer.train()
    metrics = trainer.evaluate()
    trainer.save_model(args.out)
    tokenizer.save_pretrained(args.out)
    Path(args.out, "pulse_training_metrics.json").write_text(
        json.dumps(
            {
                "parameters": parameter_count,
                "documents": len(rows),
                "train_steps": args.steps,
                "eval_metrics": metrics,
                "initialized_from_scratch": True,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"Training finished. Checkpoint: {args.out}")
    print("This is an experimental base model; it still needs instruction tuning and safety evaluation.")


if __name__ == "__main__":
    main()
