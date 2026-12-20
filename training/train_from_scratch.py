import argparse
import json
from pathlib import Path

import torch
from datasets import Dataset
from tokenizers import ByteLevelBPETokenizer
from transformers import (
    GPT2Config,
    GPT2LMHeadModel,
    GPT2TokenizerFast,
    Trainer,
    TrainingArguments,
    DataCollatorForLanguageModeling,
)

def read_rows(path: str):
    rows = []
    with Path(path).open("r", encoding="utf-8") as f:
        for line_no, line in enumerate(f, 1):
            if not line.strip():
                continue
            try:
                item = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on line {line_no}: {exc}") from exc
            text = item.get("text")
            if isinstance(text, str) and text.strip():
                rows.append({"text": text.strip()})
    if len(rows) < 10:
        raise ValueError("Need at least 10 text examples to run the training pipeline.")
    return rows

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", required=True)
    parser.add_argument("--tokenizer", required=True)
    parser.add_argument("--out", required=True)
    parser.add_argument("--steps", type=int, default=1000)
    parser.add_argument("--batch-size", type=int, default=2)
    parser.add_argument("--block-size", type=int, default=256)
    args = parser.parse_args()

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
        n_embd=256,
        n_layer=4,
        n_head=4,
        bos_token_id=tokenizer.bos_token_id,
        eos_token_id=tokenizer.eos_token_id,
        pad_token_id=tokenizer.pad_token_id,
    )

    # IMPORTANT: weights are randomly initialized here. No pretrained checkpoint is loaded.
    model = GPT2LMHeadModel(config)
    print(f"Initialized PULSE from scratch: {sum(p.numel() for p in model.parameters()):,} parameters")

    dataset = Dataset.from_list(read_rows(args.data))
    def tokenize(batch):
        return tokenizer(batch["text"], truncation=True, max_length=args.block_size)
    tokenized = dataset.map(tokenize, batched=True, remove_columns=["text"])

    split = tokenized.train_test_split(test_size=0.1, seed=42)
    collator = DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False)
    use_cuda = torch.cuda.is_available()

    training_args = TrainingArguments(
        output_dir=args.out,
        max_steps=args.steps,
        per_device_train_batch_size=args.batch_size,
        per_device_eval_batch_size=args.batch_size,
        learning_rate=5e-4,
        warmup_steps=min(50, max(1, args.steps // 10)),
        weight_decay=0.1,
        logging_steps=10,
        eval_strategy="steps",
        eval_steps=max(10, min(100, args.steps // 5)),
        save_steps=max(10, min(200, args.steps // 5)),
        save_total_limit=2,
        report_to="none",
        fp16=use_cuda,
        dataloader_pin_memory=use_cuda,
    )

    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=split["train"],
        eval_dataset=split["test"],
        data_collator=collator,
        processing_class=tokenizer,
    )
    trainer.train()
    trainer.save_model(args.out)
    tokenizer.save_pretrained(args.out)
    print(f"Training run finished. Checkpoint: {args.out}")
    print("This is an experimental small model, not yet a capable assistant.")

if __name__ == "__main__":
    main()
