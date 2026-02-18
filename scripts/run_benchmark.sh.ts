#!/usr/bin/env bun

import { $ } from "bun";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

type RunSummary = {
  runId: string;
  model: string;
  fixtureDir: string;
  elapsedSeconds: number;
  exitCode: number;
  errorSummary: string;
  commitLines: string[];
  finalStatus: string;
};

const rootDir = process.cwd();
const reportsDir = join(rootDir, "reports");
const tmpDir = join(rootDir, "tmp");
const args = Bun.argv.slice(2);

const DEFAULT_MODEL = "openrouter/google/gemini-2.5-flash";

let watchTuiInTmux = false;
let showHelp = false;
const modelCandidates: string[] = [];

for (let index = 0; index < args.length; index += 1) {
  const arg = args[index];

  if (arg === "--watch" || arg === "--tui" || arg === "--tmux") {
    watchTuiInTmux = true;
    continue;
  }

  if (arg === "--help" || arg === "-h") {
    showHelp = true;
    continue;
  }

  if (arg === "--models" || arg === "-m") {
    const value = args[index + 1];
    if (!value) {
      throw new Error(`${arg} requires a comma-separated model list`);
    }

    const parsed = value
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => Boolean(entry));

    modelCandidates.push(...parsed);
    index += 1;
    continue;
  }

  if (arg.startsWith("-")) {
    throw new Error(`Unknown flag: ${arg}`);
  }

  modelCandidates.push(arg);
}

if (showHelp) {
  console.log("Usage:");
  console.log("  bun scripts/run_benchmark.sh.ts <model>");
  console.log("  bun scripts/run_benchmark.sh.ts <model-a> <model-b> ...");
  console.log("  bun scripts/run_benchmark.sh.ts --models model-a,model-b,model-c");
  console.log("");
  console.log("Flags:");
  console.log("  --watch | --tui | --tmux  Run interactive single-model benchmark in tmux");
  console.log("  --models | -m             Comma-separated model list for drag race");
  console.log("  --help | -h               Show this help");
  process.exit(0);
}

const models = Array.from(new Set(modelCandidates.length > 0 ? modelCandidates : [DEFAULT_MODEL]));

if (watchTuiInTmux && models.length !== 1) {
  throw new Error("--watch mode supports exactly one model.");
}

mkdirSync(reportsDir, { recursive: true });
mkdirSync(tmpDir, { recursive: true });

const startedAt = new Date();
const stamp = startedAt.toISOString().replace(/[:.]/g, "-");
const hyperfineJsonPath = join(tmpDir, `hyperfine_${stamp}.json`);
const hyperfineMdPath = join(tmpDir, `hyperfine_${stamp}.md`);
const runRootDir = join(rootDir, "work", `fixture_runs_${stamp}`);

const commitPromptRaw = readFileSync(join(rootDir, ".opencode", "commands", "commit_all.md"), "utf8");
const commitPrompt = commitPromptRaw.replace(/^---[\s\S]*?---\s*/m, "").trim();

function sanitizeForPath(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 72) || "model";
}

const runIds = models.map((_, modelIndex) => `run-${String(modelIndex + 1).padStart(2, "0")}`);
const fixtureDirs = models.map((model, modelIndex) => {
  const runId = runIds[modelIndex];
  return join(runRootDir, `${runId}_${sanitizeForPath(model)}`);
});

async function prepareFixtureRepo(fixtureDir: string): Promise<void> {
  await $`bun scripts/generate_fixture.sh.ts ${fixtureDir}`.cwd(rootDir);
}

async function collectGitState(fixtureDir: string): Promise<{ commitLines: string[]; finalStatus: string }> {
  const commitLines = (
    await $`git -C ${fixtureDir} log --format=%h%x09%s --reverse`.text()
  )
    .trim()
    .split("\n")
    .filter((line) => Boolean(line) && !line.includes("Meta // Fixture // Seed deterministic baseline"));

  const finalStatus = (await $`git -C ${fixtureDir} status --short`.text()).trim();
  return { commitLines, finalStatus };
}

async function runOpenCodeRun(runId: string, model: string, fixtureDir: string): Promise<RunSummary> {
  const runStartedAt = Date.now();
  const runResult = await $`opencode run --model ${model} -- ${commitPrompt}`
    .cwd(fixtureDir)
    .nothrow()
    .quiet();
  const elapsedSeconds = (Date.now() - runStartedAt) / 1000;
  const gitState = await collectGitState(fixtureDir);

  const stderr = runResult.stderr.toString().trim();
  const stdout = runResult.stdout.toString().trim();
  const mergedOutput = stderr || stdout;
  const errorSummary = mergedOutput
    ? mergedOutput.split("\n").slice(-8).join("\n")
    : "(no process output captured)";

  return {
    runId,
    model,
    fixtureDir,
    elapsedSeconds,
    exitCode: runResult.exitCode,
    errorSummary,
    commitLines: gitState.commitLines,
    finalStatus: gitState.finalStatus,
  };
}

let modeLabel = "hyperfine";
let elapsedSummary = "unknown";
let timingSummary = "";
let runSummaries: RunSummary[] = [];

if (watchTuiInTmux) {
  modeLabel = "watch-tui-tmux";
  const fixtureDir = fixtureDirs[0];
  const model = models[0];

  await prepareFixtureRepo(fixtureDir);

  const tmuxCheck = await $`tmux -V`.cwd(rootDir).nothrow().quiet();
  if (tmuxCheck.exitCode !== 0) {
    throw new Error("tmux is required for --watch mode. Install tmux and try again.");
  }

  const sessionName = `gitter_bench_${Date.now().toString(36)}`;
  const tuiCmd = `opencode --model ${JSON.stringify(model)}`;

  await $`tmux new-session -d -s ${sessionName} -c ${fixtureDir} ${tuiCmd}`.cwd(rootDir);
  console.log(`Opened tmux session '${sessionName}' in ${fixtureDir}`);
  console.log("Run /commit_all in the TUI, then exit OpenCode to finish the benchmark report.");
  await $`tmux attach-session -t ${sessionName}`.cwd(rootDir);

  const elapsedSeconds = (Date.now() - startedAt.getTime()) / 1000;
  elapsedSummary = elapsedSeconds.toFixed(3);
  timingSummary = "_Skipped (interactive watch mode)_";

  const gitState = await collectGitState(fixtureDir);
  runSummaries = [
    {
      runId: runIds[0],
      model,
      fixtureDir,
      elapsedSeconds,
      exitCode: 0,
      errorSummary: "",
      commitLines: gitState.commitLines,
      finalStatus: gitState.finalStatus,
    },
  ];
} else if (models.length === 1) {
  modeLabel = "hyperfine";
  const fixtureDir = fixtureDirs[0];
  const model = models[0];
  const prepareCmd = `bun scripts/generate_fixture.sh.ts ${fixtureDir} >/dev/null`;
  const benchCmd = `cd ${fixtureDir} && opencode run --model ${model} -- ${JSON.stringify(commitPrompt)}`;
  const protoCheck = await $`proto run hyperfine -- --version`.cwd(rootDir).nothrow().quiet();

  let hyperfineCmd: string | null = null;
  if (protoCheck.exitCode === 0) {
    hyperfineCmd = "proto-run";
  } else {
    const toolRoot = join(homedir(), ".proto", "tools", "hyperfine");
    if (existsSync(toolRoot)) {
      const versions = readdirSync(toolRoot).sort().reverse();
      for (const version of versions) {
        const versionDir = join(toolRoot, version);
        const entries = readdirSync(versionDir);
        for (const entry of entries) {
          const candidate = join(versionDir, entry, "hyperfine");
          if (existsSync(candidate)) {
            hyperfineCmd = candidate;
            break;
          }
        }
        if (hyperfineCmd) {
          break;
        }
      }
    }
  }

  if (!hyperfineCmd) {
    throw new Error("Unable to locate hyperfine. Run: proto install hyperfine");
  }

  if (hyperfineCmd === "proto-run") {
    await $`proto run hyperfine -- --runs 1 --warmup 0 --prepare ${prepareCmd} --export-json ${hyperfineJsonPath} --export-markdown ${hyperfineMdPath} ${benchCmd}`.cwd(rootDir);
  } else {
    await $`${hyperfineCmd} --runs 1 --warmup 0 --prepare ${prepareCmd} --export-json ${hyperfineJsonPath} --export-markdown ${hyperfineMdPath} ${benchCmd}`.cwd(rootDir);
  }

  const hyperfine = JSON.parse(readFileSync(hyperfineJsonPath, "utf8"));
  const result = hyperfine.results?.[0] ?? null;
  elapsedSummary = typeof result?.mean === "number" ? result.mean.toFixed(3) : "unknown";
  timingSummary = readFileSync(hyperfineMdPath, "utf8").trim();

  const gitState = await collectGitState(fixtureDir);
  runSummaries = [
    {
      runId: runIds[0],
      model,
      fixtureDir,
      elapsedSeconds: Number.parseFloat(elapsedSummary) || 0,
      exitCode: 0,
      errorSummary: "",
      commitLines: gitState.commitLines,
      finalStatus: gitState.finalStatus,
    },
  ];
} else {
  modeLabel = "parallel-model-drag-race";
  await Promise.all(fixtureDirs.map((fixtureDir) => prepareFixtureRepo(fixtureDir)));

  const wallStartedAt = Date.now();
  runSummaries = await Promise.all(
    models.map((model, modelIndex) => runOpenCodeRun(runIds[modelIndex], model, fixtureDirs[modelIndex])),
  );

  const wallElapsed = (Date.now() - wallStartedAt) / 1000;
  elapsedSummary = wallElapsed.toFixed(3);

  const averageRunElapsed =
    runSummaries.reduce((sum, runSummary) => sum + runSummary.elapsedSeconds, 0) / runSummaries.length;

  const rankedRuns = [...runSummaries].sort((left, right) => left.elapsedSeconds - right.elapsedSeconds);

  const timingLines = [
    "| Rank | Run | Model | Elapsed (s) | Exit Code |",
    "| ---: | --- | --- | ---: | ---: |",
    ...rankedRuns.map(
      (runSummary, rankIndex) =>
        `| ${rankIndex + 1} | ${runSummary.runId} | ${runSummary.model} | ${runSummary.elapsedSeconds.toFixed(3)} | ${runSummary.exitCode} |`,
    ),
    "",
    `- Wall elapsed seconds: ${wallElapsed.toFixed(3)}`,
    `- Mean per-run elapsed seconds: ${averageRunElapsed.toFixed(3)}`,
  ];

  timingSummary = timingLines.join("\n");
}

const endedAt = new Date();
const reportPath = join(reportsDir, `benchmark_${stamp}.md`);

const report = [
  "# gitter_bench report",
  "",
  `- Mode: \`${modeLabel}\``,
  `- Models: ${models.map((model) => `\`${model}\``).join(", ")}`,
  `- Start: ${startedAt.toISOString()}`,
  `- End: ${endedAt.toISOString()}`,
  `- Elapsed seconds: ${elapsedSummary}`,
  "",
  "## Resulting commits",
  "",
  ...runSummaries.flatMap((runSummary) => {
    const lines = [`### ${runSummary.runId} (${runSummary.model})`];
    if (runSummary.commitLines.length > 0) {
      lines.push(...runSummary.commitLines.map((line) => `- ${line}`));
    } else {
      lines.push("- (none)");
    }
    lines.push("");
    return lines;
  }),
  "## Final git status",
  "",
  ...runSummaries.flatMap((runSummary) => [
    `### ${runSummary.runId} (${runSummary.model})`,
    "```text",
    runSummary.finalStatus || "clean",
    "```",
    "",
  ]),
  "## Timing summary",
  "",
  timingSummary,
  "",
  "## Run diagnostics",
  "",
  ...runSummaries.flatMap((runSummary) => {
    if (runSummary.exitCode === 0) {
      return [`- ${runSummary.runId} (${runSummary.model}): ok`];
    }

    return [
      `- ${runSummary.runId} (${runSummary.model}): failed (exit ${runSummary.exitCode})`,
      "```text",
      runSummary.errorSummary,
      "```",
    ];
  }),
  "",
].join("\n");

writeFileSync(reportPath, report);

const failedRuns = runSummaries.filter((runSummary) => runSummary.exitCode !== 0);

if (failedRuns.length > 0) {
  console.log(`Benchmark finished with failures (${failedRuns.length}/${runSummaries.length} runs failed)`);
  console.log(`Mode: ${modeLabel}`);
  console.log(`Report: ${reportPath}`);
  throw new Error(
    `Benchmark failed for: ${failedRuns.map((runSummary) => `${runSummary.runId}:${runSummary.model}`).join(", ")}`,
  );
}

console.log(`Benchmark done (elapsed ${elapsedSummary}s)`);
console.log(`Mode: ${modeLabel}`);
console.log(`Report: ${reportPath}`);
