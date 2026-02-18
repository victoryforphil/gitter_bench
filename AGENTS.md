# gitter_bench - Agent Guide

This guide intentionally keeps only git, OpenCode, and Bun script guidance.

## 1) Purpose

- `gitter_bench` benchmarks OpenCode commit performance in a deterministic fixture repository.
- Primary workflow: generate fixture -> run `/commit_all` with a model -> collect timing report.

## 2) Git Workflow

- Commit message title format:
  - `{Component/Meta} // {Optional Addition} // {Short Description} (Optional,Tags)`
- Commit body should include a short rationale and signature when possible.
- Do not push as part of benchmark runs.
- Never include likely secrets in commits.

## 3) OpenCode Integration

- `.opencode/agents/gitter.md` is the git-focused subagent.
- `.opencode/skills/gitter-commit/SKILL.md` defines when to route to `@gitter`.
- `.opencode/commands/commit_all.md` is the benchmark command entrypoint.

## 4) Script Conventions

- Scripts are shebanged Bun TypeScript files: `#!/usr/bin/env bun`.
- Script filenames use `*.sh.ts`.
- Scripts should remain practical and readable over strict type complexity.

## 5) Reports

- Write benchmark outputs to `reports/` as markdown files.
- Include model, elapsed time, resulting commits, and final `git status` state.
