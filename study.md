# LLM Cost Optimisation Study

## Status: benchmark prepared; measured results pending

This study uses **My Study Buddy**, a personal study chatbot connected to the OpenAI Responses API. The benchmark and reporting tools are prepared in this repository. No API key was available in this workspace, and no API calls were run. Cost and quality results are therefore blank until someone runs the benchmark with an approved OpenAI project.

## Research question

Can shorter instructions, a lower output limit, and exact-repeat caching reduce the cost of a study chatbot while keeping its answers correct and useful?

## Baseline and optimizations

The baseline mode uses the same configured model as the optimized mode, a longer study-helper instruction, a 300-token output limit, and no application cache.

The optimized mode applies three changes:

1. **Shorter instruction:** uses a concise system instruction while preserving the bot's main accuracy and clarity requirements.
2. **Lower output cap:** lowers `max_output_tokens` from 300 to 120 to limit long replies.
3. **Exact-repeat cache:** returns the first optimized answer for an identical question during the current server session without making another model call.

`benchmark.py` sends the ten questions in `data/evaluation_questions.csv` twice in each mode. That is 20 baseline app requests and 20 optimized app requests. Cache hits still count as user requests, but have zero additional model tokens/cost. The benchmark is intentionally small; results should be described as a sample, not as production-wide performance.

## Measurement method

The chatbot records provider-reported `input_tokens` and `output_tokens` per model call. It logs cache hits with zero new tokens. The cost calculator applies the selected model's actual input and output price per million tokens to each mode's recorded token totals and normalizes to 1,000 app requests.

For quality, review each answer against the expected criteria in the evaluation CSV. Enter `1` for an answer that is correct, useful, and does not invent unsupported facts; enter `0` otherwise. Use the same questions for both modes. Record whether both repeated answers were scored or only the first answer per question.

## Results

Fill this table after running `python benchmark.py`, scoring answers, and running `cost_calculator.py`. Keep measured results separate from assumptions.

| Mode | App requests | Model calls | Cost per 1,000 app requests | Quality score | Notes/errors |
|---|---:|---:|---:|---:|---|
| Baseline | pending | pending | pending | pending | pending |
| Optimized | pending | pending | pending | pending | pending |

## Recommendation

Pending measured results. Recommend the optimized mode only if the measured savings are meaningful and the quality score stays within an acceptable range. State the measured cost reduction and quality change here after the run.

## Limitations

- The current workspace has no OpenAI credentials, so no requests or results are available yet.
- API prices can change; use the official OpenAI pricing page on the run date.
- Ten unique questions and repeated requests are a small sample.
- The quality score is a simple manual binary review and may miss subtle issues.
- The in-memory cache is lost when the server restarts and only matches exact repeated messages.
