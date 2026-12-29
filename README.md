# LLM Cost Optimisation Study

> **Practice submission:** This is a beginner-friendly study template. The library, prices, token counts, and example quality scores in `study.md` are fictional. They are not measured results from a real LLM feature. Replace them with data from your own runs before presenting this as a completed measured study.

## Goal
Explore ways to reduce the cost of a library FAQ assistant while keeping its answers useful and accurate.

## What's here
- [`study.md`](study.md): example study, assumptions, calculations, and results table.
- [`data/evaluation_questions.csv`](data/evaluation_questions.csv): ten sample questions and expected answer criteria.
- [`data/usage_template.csv`](data/usage_template.csv): template for actual token usage and quality scores.
- [`cost_calculator.py`](cost_calculator.py): calculates cost from recorded tokens and model prices.

## How to use
1. Pick an LLM feature you can access and record its actual input and output prices.
2. Run the evaluation questions against the baseline. Record token counts in `data/usage_template.csv`.
3. Review each answer: enter `1` if correct and useful, or `0` if incorrect, incomplete, or invented.
4. Apply one optimisation at a time: shorten the prompt, route simple questions to a cheaper model, or cache repeated questions. Record each run separately.
5. Calculate the cost and update `study.md` with real results.

The calculator needs Python 3. It does not call an LLM or fetch billing data. It only calculates costs from token counts you enter. Example command (replace prices with your actual model prices):

```bash
python cost_calculator.py data/usage_template.csv --input-price-per-million 0.50 --output-price-per-million 2.00
```

## Before submitting
- Replace fictional prices, token counts, and scores with measured values.
- Explain how you collected usage data and how many requests you evaluated.
- Show the baseline and at least three optimisations.
- State the quality and cost trade-off in your recommendation.
- Never include API keys, passwords, or private user data in this repository.
