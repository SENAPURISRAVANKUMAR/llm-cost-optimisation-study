#!/usr/bin/env python3
import argparse, csv
from pathlib import Path

p=argparse.ArgumentParser(description="Calculate cost from recorded token counts.")
p.add_argument("csv_file",type=Path)
p.add_argument("--input-price-per-million",type=float,required=True)
p.add_argument("--output-price-per-million",type=float,required=True)
a=p.parse_args()
ins=outs=n=0
with a.csv_file.open(newline="",encoding="utf-8-sig") as f:
 r=csv.DictReader(f)
 if not r.fieldnames or not {"input_tokens","output_tokens"}.issubset(r.fieldnames): raise SystemExit("CSV needs input_tokens and output_tokens columns.")
 for line,row in enumerate(r,2):
  if not row.get("input_tokens","").strip() and not row.get("output_tokens","").strip(): continue
  try: i,o=int(row["input_tokens"]),int(row["output_tokens"])
  except (TypeError,ValueError): raise SystemExit(f"Line {line}: enter whole-number token counts.")
  if i<0 or o<0: raise SystemExit(f"Line {line}: token counts cannot be negative.")
  ins+=i; outs+=o; n+=1
if not n: raise SystemExit("No completed requests found. Fill in token counts first.")
cost=(ins*a.input_price_per_million+outs*a.output_price_per_million)/1_000_000
print(f"Requests counted: {n}")
print(f"Input tokens: {ins}")
print(f"Output tokens: {outs}")
print(f"Cost for these requests: ${cost:.6f}")
print(f"Cost per 1,000 requests: ${cost/n*1000:.6f}")
print("Use actual provider prices and usage records for measured results.")
