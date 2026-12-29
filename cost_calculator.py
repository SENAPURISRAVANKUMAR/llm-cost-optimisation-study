#!/usr/bin/env python3
"""Calculate LLM request costs from a CSV of recorded token counts.

This tool does not call a model. Enter actual input/output token counts in the
CSV, then pass the model's actual prices per million tokens as command options.
"""

import argparse
import csv
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_file", type=Path, help="CSV containing input_tokens and output_tokens")
    parser.add_argument("--input-price-per-million", type=float, required=True)
    parser.add_argument("--output-price-per-million", type=float, required=True)
    args = parser.parse_args()

    totals = {}

    with args.csv_file.open("r", newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        required = {"input_tokens", "output_tokens"}
        if not reader.fieldnames or not required.issubset(reader.fieldnames):
            raise SystemExit("CSV must have input_tokens and output_tokens columns.")

        for line_number, row in enumerate(reader, start=2):
            if not row.get("input_tokens", "").strip() and not row.get("output_tokens", "").strip():
                continue
            try:
                input_tokens = int(row["input_tokens"])
                output_tokens = int(row["output_tokens"])
            except (TypeError, ValueError):
                raise SystemExit(f"Line {line_number}: enter whole-number token counts.")
            if input_tokens < 0 or output_tokens < 0:
                raise SystemExit(f"Line {line_number}: token counts cannot be negative.")
            run = row.get("run_name", "all").strip() or "all"
            current = totals.setdefault(run, {"input": 0, "output": 0, "requests": 0})
            current["input"] += input_tokens
            current["output"] += output_tokens
            current["requests"] += 1

    if not totals:
        raise SystemExit("No completed requests found. Add token counts to the CSV first.")

    for run, values in sorted(totals.items()):
        cost = (values["input"] * args.input_price_per_million + values["output"] * args.output_price_per_million) / 1_000_000
        per_1000 = cost / values["requests"] * 1000
        print(f"Run: {run}")
        print(f"Requests counted: {values['requests']}")
        print(f"Input tokens: {values['input']}")
        print(f"Output tokens: {values['output']}")
        print(f"Cost for these requests: ${cost:.6f}")
        print(f"Cost per 1,000 requests: ${per_1000:.6f}")
    print("Use actual provider prices and usage records for a measured result.")


if __name__ == "__main__":
    main()
