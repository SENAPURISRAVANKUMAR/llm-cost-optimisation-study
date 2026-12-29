# My Study Buddy: LLM Cost Study

This repository now includes a small personal study chatbot and a benchmark that compares its baseline and optimized settings. **The measured study is not finished yet:** no OpenAI calls have been run from this workspace, so there are no real cost or quality results here. Do not present example values as measured data.

## Files

- [`my_chatbot.mjs`](my_chatbot.mjs): local chatbot server and web page.
- [`benchmark.py`](benchmark.py): asks the same ten questions in baseline and optimized modes, twice each, then saves answers and token counts to `benchmark_results.csv`.
- [`data/evaluation_questions.csv`](data/evaluation_questions.csv): evaluation questions and answer criteria.
- [`cost_calculator.py`](cost_calculator.py): calculates cost per 1,000 requests from recorded token counts.
- [`study.md`](study.md): study method and results table to fill in after the benchmark.

## Start the chatbot

You need Node.js 20.6 or newer, Python 3, and an OpenAI API project that you are allowed to use. API requests may cost money. Ask your teacher or parent/guardian for an approved project/key and spending limit if needed. Do not put a real key in GitHub or send it in chat.

1. Copy `.env.example` to `.env` in this folder.
2. In `.env`, set `OPENAI_API_KEY` and `OPENAI_MODEL` to values from your approved OpenAI project. Keep `.env` private; `.gitignore` excludes it.
3. Start the server from this folder:

```bash
node --env-file=.env my_chatbot.mjs
```

4. Open `http://localhost:3000` in your browser.

The chatbot supports two modes. **Baseline** uses a longer instruction and a 300-token output cap. **Optimized** uses a shorter instruction, a 120-token output cap, and an in-memory exact-repeat cache. These are three applied changes to compare. The same model is used in both modes.

The app writes only timestamps, mode, model name, token counts, and cache-hit status to `usage_log.csv`. It does not write message text or answers to that log. OpenAI's Responses API call uses `store: false`; see the [Responses API reference](https://developers.openai.com/api/reference/resources/responses/methods/create).

## Run the comparison

With the server running, open another terminal in this folder and run:

```bash
python benchmark.py
```

The benchmark makes 40 app requests: 20 baseline and 20 optimized. The optimized mode should make 10 model calls and serve 10 identical repeats from its cache. This makes about 30 OpenAI API calls total. **Check your account's current pricing and usage limits before running; calls may incur charges.**

Open `benchmark_results.csv`. Review each answer against `expected_answer_criteria`, and fill `quality_score` with `1` for correct/useful or `0` for incorrect, incomplete, or invented answers. Score both repeats, or score only the first answer per question and document that choice in `study.md`.

Use the actual model input and output prices shown for your account/model on [OpenAI API pricing](https://developers.openai.com/api/docs/pricing), then calculate costs:

```bash
python cost_calculator.py benchmark_results.csv --input-price-per-million INPUT_PRICE --output-price-per-million OUTPUT_PRICE
```

Replace `INPUT_PRICE` and `OUTPUT_PRICE` with the real prices as numbers. The calculator groups rows by baseline/optimized mode and reports cost per 1,000 requests.

## Study integrity

The benchmark is a runnable study setup, not proof of measured savings. Complete the results and recommendation in `study.md` only after running it and reviewing answers. Keep the request count, date, model, prices, scores, failures, and trade-off in the report. Prices change; use the official pricing page when you run the study.
