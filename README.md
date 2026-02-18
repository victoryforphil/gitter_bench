# gitter_bench

`gitter_bench` is a deterministic benchmark harness for testing how well OpenCode agents execute `/commit_all` workflows.

It creates disposable fixture repositories, runs one or more models against the same dirty git state, and records timing plus cleanup quality.

## What is included

- `scripts/generate_fixture.sh.ts`: creates a deterministic dirty git repo fixture.
- `scripts/run_benchmark.sh.ts`: runs single-model timing or multi-model drag races.
- `.opencode/agents/gitter.md`: git-focused subagent prompt and commit behavior.
- `.opencode/commands/commit_all.md`: commit orchestration command used during benchmarks.
- `.opencode/commands/run_bench.md`: runbook-style command for interactive benchmark flow.
- `.opencode/skills/gitter-commit/SKILL.md`: skill guidance for routing commit work to `@gitter`.

## Gitter agent setup

The `gitter` subagent is configured in two places:

- `opencode.jsonc` (`agent.gitter.model`)
- `.opencode/agents/gitter.md` frontmatter (`model`)

Current default model: `openrouter/google/gemini-2.5-flash`.

## Benchmark modes

Single model benchmark (hyperfine mode):

```bash
bun scripts/run_benchmark.sh.ts openrouter/google/gemini-2.5-flash
```

Multi-model drag race (parallel isolated fixtures):

```bash
bun scripts/run_benchmark.sh.ts \
  openrouter/x-ai/grok-4.1-fast \
  openrouter/x-ai/grok-code-fast-1 \
  openrouter/google/gemini-2.5-flash
```

Interactive TUI watch mode:

```bash
bun scripts/run_benchmark.sh.ts openrouter/google/gemini-2.5-flash --watch
```

## Report output

Each run writes a markdown report under `reports/` with:

- models used
- elapsed timing
- resulting commits
- final `git status` per run
- diagnostics for failed runs

`reports/.gitkeep` is committed, while generated report files are ignored by default.

## Public-ready defaults

This repository is set up to avoid publishing machine-local artifacts:

- ignores generated fixture repos under `work/`
- ignores benchmark scratch files under `tmp/`
- ignores local logs and transient OpenCode node modules
- avoids hard-coded user home directory paths in tracked config

## Notes

- Benchmark fixture content is deterministic by design.
- Do not push from benchmark runs inside fixture repositories.
- Commit message format follows `AGENTS.md` for consistency.
- Repository default branch is `main`.
