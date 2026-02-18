# Model matrix benchmark prompt

You are running a full benchmark sweep in `gitter_bench`.

Do not ask follow-up questions. Run the full plan end-to-end and return results.

## Objective

Benchmark commit performance (`/commit_all` behavior routed through `@gitter`) across:

1) Gemini Flash family (2.x vs 3.x)
2) Fast Grok models
3) Free models
4) Cheap/free models that are typically good at tool use
5) OpenAI-family models

## Requirements

1. Run `opencode models` first.
2. Use the exact model groups below when available; if a model is unavailable, skip it and note why.
3. For each model, run:
   - `bun scripts/run_benchmark.sh.ts <model>`
4. Collect from each generated report:
   - Model
   - Hyperfine mean seconds
   - Resulting commit titles/count
   - Final git status summary
   - Report path
5. Produce one consolidated markdown report in `reports/` named:
   - `reports/model_matrix_<timestamp>.md`
6. Include ranking by fastest mean seconds (ascending).

## Target model set

### Gemini Flash (2 vs 3)
- `openrouter/google/gemini-2.0-flash-001`
- `openrouter/google/gemini-2.5-flash`
- `openrouter/google/gemini-3-flash-preview`

### Fast Grok
- `openrouter/x-ai/grok-4.1-fast`
- `openrouter/x-ai/grok-code-fast-1`

### Free models
- `opencode/glm-5-free`
- `opencode/kimi-k2.5-free`
- `opencode/minimax-m2.5-free`
- `openrouter/qwen/qwen3-coder:free`

### Cheap/free tool-use candidates
- `openrouter/moonshotai/kimi-k2:free`
- `openrouter/google/gemini-2.5-flash-lite`
- `openrouter/openai/gpt-5-mini`

### OpenAI-family
- `openai/gpt-5.3-codex`
- `openai/gpt-5.2-codex`
- `openrouter/openai/gpt-5`

## Output format

Return:

1. A concise run summary.
2. A table with columns:
   - `Model`
   - `Group`
   - `Mean Seconds`
   - `Commit Count`
   - `Final Status`
   - `Report Path`
3. A short "fastest 3" list.
4. Any failures/skips and reasons.

## Guardrails

- Do not push.
- Keep benchmark path deterministic by using existing scripts.
- Continue running remaining models even if one fails.
