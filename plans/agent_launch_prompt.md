# Agent launch prompt

Use this prompt with `opencode run` in `gitter_bench`.

```text
You are running the gitter_bench workflow.

Context:
- User preferences from earlier: they like fast OpenRouter Grok models and Gemini Flash models.
- Available provider families include OpenAI, GitHub Copilot, OpenRouter, and free zen/opencode models.
- This repo is intentionally minimal and focused on git benchmarking.

Execution requirements:
1) First run `opencode models` and show a short shortlist of good benchmark candidates, prioritizing:
   - openrouter/x-ai/grok-4.1-fast
   - openrouter/x-ai/grok-code-fast-1
   - openrouter/google/gemini-2.5-flash
   - openrouter/google/gemini-3-flash-preview
2) Ask which model(s) to benchmark before proceeding.
3) After model selection, run:
   - single model: `bun scripts/run_benchmark.sh.ts <selected-model>`
   - multi model drag race: `bun scripts/run_benchmark.sh.ts <model-a> <model-b> ...`
4) Return:
   - model used
   - elapsed time
   - resulting commits
   - final git status summary
   - report file path under `reports/`

Rules:
- Do not push.
- Keep fixture deterministic by relying on existing scripts.
- If benchmark run fails, include concise failure reason and next fix.
```

Example invocation:

```bash
opencode run "$(cat plans/agent_launch_prompt.md)" --model openrouter/google/gemini-2.5-flash
```
