#!/usr/bin/env bun

import { $ } from "bun";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const rootDir = process.cwd();
const promptPath = join(rootDir, "plans", "model_matrix_benchmark.prompt.md");
const model = Bun.argv[2] ?? "openrouter/google/gemini-2.5-flash";
const prompt = readFileSync(promptPath, "utf8");

await $`opencode run --model ${model} -- ${prompt}`.cwd(rootDir);
