#!/usr/bin/env bun

import { $ } from "bun";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";

const rootDir = process.cwd();
const targetDirArg = Bun.argv[2];
const fixtureDir = targetDirArg
  ? (isAbsolute(targetDirArg) ? targetDirArg : join(rootDir, targetDirArg))
  : join(rootDir, "work", "fixture_repo");

rmSync(fixtureDir, { recursive: true, force: true });
mkdirSync(fixtureDir, { recursive: true });

await $`git init ${fixtureDir}`;
await $`git -C ${fixtureDir} config user.name gitter-bench`;
await $`git -C ${fixtureDir} config user.email gitter-bench@example.local`;

writeFileSync(join(fixtureDir, "README.md"), "# Fixture Repo\n\nDeterministic benchmark fixture.\n");
writeFileSync(
  join(fixtureDir, "src_app.ts"),
  [
    "export function appName(): string {",
    "  return \"fixture-app\";",
    "}",
    "",
  ].join("\n"),
);
await $`git -C ${fixtureDir} add README.md src_app.ts`;
await $`git -C ${fixtureDir} commit -m "Meta // Fixture // Seed deterministic baseline"`;

writeFileSync(
  join(fixtureDir, "README.md"),
  [
    "# Fixture Repo",
    "",
    "Deterministic benchmark fixture.",
    "",
    "## Change Log",
    "",
    "- Added benchmark notes.",
    "",
  ].join("\n"),
);

writeFileSync(
  join(fixtureDir, "src_app.ts"),
  [
    "export function appName(): string {",
    "  return \"fixture-app-v2\";",
    "}",
    "",
    "export function featureFlag(): boolean {",
    "  return true;",
    "}",
    "",
  ].join("\n"),
);

writeFileSync(
  join(fixtureDir, "notes.md"),
  [
    "# Notes",
    "",
    "- This file is intentionally untracked at generation time.",
    "",
  ].join("\n"),
);

console.log(`Fixture ready at: ${fixtureDir}`);
console.log("Working tree now contains deterministic tracked + untracked changes.");
