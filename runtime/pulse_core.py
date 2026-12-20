#!/usr/bin/env python3
"""PULSE Core: local-only inference runtime for an owner-trained checkpoint.

This server never downloads a model and never calls a third-party inference API.
Set PULSE_MODEL_DIR to a completed local checkpoint and PULSE_CORE_TOKEN to a
long random secret before starting it.
"""
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer

MODEL_DIR = Path(os.environ.get("PULSE_MODEL_DIR", "training/output/pulse-small"))
TOKEN = os.environ.get("PULSE_CORE_TOKEN", "")
HOST = os.environ.get("PULSE_CORE_HOST", "127.0.0.1")
PORT = int(os.environ.get("PULSE_CORE_PORT", "8787"))
MAX_BODY = 32_000
MAX_NEW_TOKENS = 256

if not TOKEN or len(TOKEN) < 32:
    raise SystemExit("Set PULSE_CORE_TOKEN to a random secret of at least 32 characters.")
if not MODEL_DIR.is_dir():
    raise SystemExit(f"Checkpoint directory not found: {MODEL_DIR}")

device = "cuda" if torch.cuda.is_available() else "cpu"
tokenizer = AutoTokenizer.from_pretrained(str(MODEL_DIR), local_files_only=True)
model = AutoModelForCausalLM.from_pretrained(str(MODEL_DIR), local_files_only=True)
model.to(device)
model.eval()
generation_lock = threading.Lock()


class Handler(BaseHTTPRequestHandler):
    server_version = "PULSE-Core/0.1"

    def send_json(self, status, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path != "/health":
            return self.send_json(404, {"ok": False, "error": "NOT_FOUND"})
        self.send_json(200, {
            "ok": True, "service": "PULSE Core", "model_loaded": True,
            "model_source": "local_checkpoint", "device": device,
        })

    def do_POST(self):
        if self.path != "/v1/generate":
            return self.send_json(404, {"ok": False, "error": "NOT_FOUND"})
        if self.headers.get("Authorization", "") != f"Bearer {TOKEN}":
            return self.send_json(401, {"ok": False, "error": "UNAUTHORIZED"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return self.send_json(400, {"ok": False, "error": "BAD_LENGTH"})
        if length < 1 or length > MAX_BODY:
            return self.send_json(413, {"ok": False, "error": "BODY_TOO_LARGE"})
        try:
            data = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            return self.send_json(400, {"ok": False, "error": "INVALID_JSON"})
        prompt = data.get("prompt") if isinstance(data, dict) else None
        if not isinstance(prompt, str) or not prompt.strip() or len(prompt) > 12000:
            return self.send_json(400, {"ok": False, "error": "INVALID_PROMPT"})
        try:
            requested = int(data.get("max_new_tokens", 128))
        except (TypeError, ValueError):
            requested = 128
        new_tokens = max(1, min(requested, MAX_NEW_TOKENS))
        encoded = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=1024)
        encoded = {key: value.to(device) for key, value in encoded.items()}
        with generation_lock, torch.inference_mode():
            output = model.generate(
                **encoded, max_new_tokens=new_tokens, do_sample=True,
                temperature=0.8, top_p=0.9, repetition_penalty=1.12,
                pad_token_id=tokenizer.eos_token_id,
            )
        generated = output[0][encoded["input_ids"].shape[1]:]
        answer = tokenizer.decode(generated, skip_special_tokens=True).strip()
        self.send_json(200, {
            "ok": True, "model": "PULSE-local-checkpoint", "answer": answer,
            "tokens_generated": int(generated.shape[0]),
        })

    def log_message(self, fmt, *args):
        print("PULSE Core:", fmt % args)


if __name__ == "__main__":
    print(f"PULSE Core ready on {HOST}:{PORT} ({device})")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
