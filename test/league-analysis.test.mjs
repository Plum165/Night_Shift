import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runLeagueAnalysis } from "../src/league-analysis.mjs";

function createExternalDirectory() {
  const directory = join(tmpdir(), `nightshift-league-run-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

function syntheticSummary() {
  return {
    schemaVersion: 1,
    competition: "League of Legends",
    generatedAt: "2026-12-19T10:00:00.000Z",
    scope: "Synthetic test fixture only.",
    sections: {
      boundedSampleCheck: {
        status: "inconclusive",
        summary: "Synthetic fixture; no real competition data or conclusions."
      }
    }
  };
}

test("runs the one-shot analyst with validated summary and writes only an external report", async () => {
  const directory = createExternalDirectory();
  try {
    const summaryPath = join(directory, "summary.json");
    const outputPath = join(directory, "analysis.md");
    const summary = syntheticSummary();
    const calls = [];
    writeFileSync(summaryPath, JSON.stringify(summary), "utf8");

    await runLeagueAnalysis({
      summaryPath,
      outputPath,
      projectRoot: process.cwd(),
      model: "test:synthetic",
      workflowFactory: async (model) => {
        assert.equal(model, "test:synthetic");
        return {
          workflow: { workflow: { name: "synthetic-analysis" } },
          runner: {
            run: async (...argumentsList) => {
              calls.push(argumentsList);
              return { status: "succeeded", output: { analysis: "Synthetic analysis; human review required." } };
            }
          }
        };
      }
    });

    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [
      { name: "synthetic-analysis" },
      { input: { summaryJson: JSON.stringify(summary) } }
    ]);
    assert.equal(readFileSync(outputPath, "utf8"), "Synthetic analysis; human review required.\n");
    assert.deepEqual(readdirSync(directory).sort(), ["analysis.md", "summary.json"]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects unsafe output paths before invoking the analyst", async () => {
  const externalDirectory = createExternalDirectory();
  const repositoryDirectory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  mkdirSync(repositoryDirectory, { recursive: true });
  try {
    const summaryPath = join(externalDirectory, "summary.json");
    writeFileSync(summaryPath, JSON.stringify(syntheticSummary()), "utf8");
    let invoked = false;

    await assert.rejects(() => runLeagueAnalysis({
      summaryPath,
      outputPath: join(repositoryDirectory, "analysis.md"),
      projectRoot: process.cwd(),
      model: "test:synthetic",
      workflowFactory: async () => {
        invoked = true;
        throw new Error("The workflow factory should not be called for an unsafe destination.");
      }
    }), /outside the repository/);
    assert.equal(invoked, false);
  } finally {
    rmSync(repositoryDirectory, { recursive: true, force: true });
    rmSync(externalDirectory, { recursive: true, force: true });
  }
});