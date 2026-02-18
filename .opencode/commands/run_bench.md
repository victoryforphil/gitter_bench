---
description: Run deterministic gitter benchmark workflow
agent: build
---

Before running any benchmark commands:

1. Run `opencode models`.
2. Propose a short model shortlist emphasizing fast OpenRouter Grok and Gemini Flash options.
3. Ask the user which model(s) to benchmark.

After model selection:

1. Run `bun scripts/run_benchmark.sh.ts <model>`.
2. Return elapsed time, resulting commits, final git status, and report path.

When multiple models are selected, run a drag race with a single command:

- `bun scripts/run_benchmark.sh.ts <model-a> <model-b> ...`

Rules:

- Do not push.
- Keep fixture deterministic by using `scripts/generate_fixture.sh.ts`.
