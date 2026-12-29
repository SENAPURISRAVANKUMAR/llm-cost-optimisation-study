#!/usr/bin/env python3
"""Run a small baseline/optimized comparison against the local chatbot."""
import csv
import json
import os
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent
QUESTIONS = ROOT / "data" / "evaluation_questions.csv"
OUTPUT = ROOT / "benchmark_results.csv"
URL = "http://localhost:3000/api/chat"


def ask(question, mode):
    body = json.dumps({"message": question, "mode": mode, "access": os.environ.get("DEMO_PASSWORD", "")}).encode()
    request = urllib.request.Request(URL, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=90) as response:
            return json.loads(response.read().decode())
    except urllib.error.HTTPError as error:
        message = error.read().decode(errors="replace")
        raise SystemExit(f"Chatbot returned HTTP {error.code}: {message}")
    except urllib.error.URLError as error:
        raise SystemExit(f"Could not reach {URL}. Start my_chatbot.mjs first. Details: {error}")


with QUESTIONS.open(newline="", encoding="utf-8-sig") as file:
    questions = list(csv.DictReader(file))
if not questions:
    raise SystemExit("No questions found in data/evaluation_questions.csv.")

rows = []
request_id = 0
for mode in ("baseline", "optimized"):
    for question in questions:
        for repeat in (1, 2):
            request_id += 1
            result = ask(question["question"], mode)
            rows.append({
                "run_name": mode,
                "request_id": request_id,
                "input_tokens": result.get("input_tokens", 0),
                "output_tokens": result.get("output_tokens", 0),
                "quality_score": "",
                "model": result.get("model", ""),
                "cached": result.get("cached", False),
                "case_id": question["id"],
                "repeat": repeat,
                "question": question["question"],
                "expected_answer_criteria": question["expected_answer_criteria"],
                "answer": result.get("answer", ""),
            })
            print(f"{mode}: question {question['id']} repeat {repeat} (cache={result.get('cached', False)})")

with OUTPUT.open("w", newline="", encoding="utf-8") as file:
    fields = ["run_name", "request_id", "input_tokens", "output_tokens", "quality_score", "model", "cached", "case_id", "repeat", "question", "expected_answer_criteria", "answer"]
    writer = csv.DictWriter(file, fieldnames=fields)
    writer.writeheader()
    writer.writerows(rows)
print(f"Saved {len(rows)} rows to {OUTPUT.name}. Review answers and fill quality_score with 1 or 0.")
print("This run sends API requests and may incur charges. Check current model prices and usage limits first.")
