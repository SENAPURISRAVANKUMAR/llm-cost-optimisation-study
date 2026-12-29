# LLM Cost Optimisation Study

## Status: practice example, not measured

This report demonstrates a study for a fictional library FAQ assistant. All prices, token counts, quality scores, and results below are invented. No real LLM requests or provider billing records were used. Replace them with actual measurements before calling this a completed study.

## Baseline calculation (fictional)
Assume 1,200 input tokens and 250 output tokens per request. Example prices are $0.50 per million input tokens and $2.00 per million output tokens. For 1,000 requests, input costs $0.60 and output costs $0.50, so the fictional baseline is **$1.10 per 1,000 requests**.

## Optimisations to test
1. Shorten the prompt and remove repeated instructions or irrelevant FAQ text.
2. Route simple questions to a lower-cost model and keep the stronger model for harder questions.
3. Cache identical repeated questions, clearing saved answers when the FAQ changes.

Use the same evaluation questions in `data/evaluation_questions.csv` for baseline and optimised runs.

## Fictional example results (not measured)
| Configuration | Example cost per 1,000 requests | Example quality |
|---|---:|---:|
| Baseline | $1.10 | 92% |
| Shorter prompt | $0.90 | 91% |
| Shorter prompt + routing | $0.424 | 90% |
| All three optimisations | $0.339 | 90% |

In this invented scenario, cost is about 69% lower and quality is 2 percentage points lower. These values do not support a real recommendation.

## How to make this a real study
Record actual input and output tokens from provider usage data, model names and prices, test dates and request count, and review scores. Score each answer 1 if correct and useful or 0 otherwise. Quality score = points / questions x 100. State failures and limitations.

## Recommendation
Practice-only: test prompt shortening, routing, and caching. Recommend a real configuration only after measuring actual usage and quality on the same evaluation set.
