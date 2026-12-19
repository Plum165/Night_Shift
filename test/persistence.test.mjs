import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { appendJsonLine, readJson, writeJsonAtomic } from "../src/persistence.mjs";

function createTestDirectory() {
  const directory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

test("atomic JSON writes can be read back and replaced", () => {
  const directory = createTestDirectory();
  try {
    const file = join(directory, "state.json");
    writeJsonAtomic(file, { phase: "audit", count: 1 });
    writeJsonAtomic(file, { phase: "docs", count: 2 });
    assert.deepEqual(readJson(file), { phase: "docs", count: 2 });
    assert.equal(readJson(join(directory, "missing.json")), null);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("JSONL events append as independent timestampable records", () => {
  const directory = createTestDirectory();
  try {
    const file = join(directory, "runs", "events.jsonl");
    appendJsonLine(file, { event: "started" });
    appendJsonLine(file, { event: "checkpointed" });
    assert.deepEqual(readFileSync(file, "utf8").trim().split("\n").map(JSON.parse), [
      { event: "started" },
      { event: "checkpointed" }
    ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});