# gitter_bench plan

## Goal

Create a deterministic benchmark harness that measures how long OpenCode takes to execute `/commit_all` against a reproducible dirty git fixture, then writes a markdown report.

## In Scope

- Minimal OpenCode setup focused on git workflows:
  - `.opencode/agents/gitter.md`
  - `.opencode/skills/gitter-commit/SKILL.md`
  - `.opencode/commands/commit_all.md`
- Bun-scripted benchmark workflow:
  - `scripts/generate_fixture.sh.ts`
  - `scripts/run_benchmark.sh.ts`
- Documentation and handoff prompt for another agent.

## Out of Scope

- Product-specific app logic from `dark-factory`.
- Non-git subagents and unrelated skills.
- CI integration.

## Benchmark Flow

1. Recreate fixture repo at `work/fixture_repo` (clean start every run).
2. Seed deterministic baseline commit.
3. Apply deterministic dirty changes (tracked + untracked).
4. Run `opencode run /commit_all --model <model>` inside fixture repo.
5. Measure elapsed wall time.
6. Capture resulting commit list and final `git status`.
7. Write report to `reports/benchmark_<timestamp>.md`.

## Deliverables

- Minimal repo docs: `README.md`, `AGENTS.md`.
- Minimal OpenCode config: `opencode.jsonc`.
- Benchmark scripts under `scripts/`.
- Launch prompt for execution handoff: `plans/agent_launch_prompt.md`.

## Benchmark Engine

- Use `hyperfine` as the required timing engine for benchmark execution.
- Keep run path simple and deterministic (`--runs 1`, fixture regenerated via prepare command).
