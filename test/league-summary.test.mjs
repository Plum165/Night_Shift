import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { MAX_LEAGUE_SUMMARY_BYTES, readExternalLeagueSummary, validateLeagueSummary, writeExternalLeagueReport } from "../src/league-summary.mjs";

function createExternalDirectory() {
  const directory = join(tmpdir(), `nightshift-league-test-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

function validSummary() {
  return {
    schemaVersion: 1,
    competition: "League of Legends",
    generatedAt: "2026-12-19T10:00:00.000Z",
    scope: "Synthetic validation fixture; no licensed feed data.",
    sections: {
      boundedSampleCheck: {
        status: "inconclusive",
        summary: "Synthetic fixture only; no competitive conclusion.",
        evidence: ["sections.boundedSampleCheck.summary"]
      }
    }
  };
}

test("accepts and reads a valid versioned summary from outside the repository", () => {
  const directory = createExternalDirectory();
  try {
    const summaryPath = join(directory, "summary.json");
    const summary = validSummary();
    writeFileSync(summaryPath, JSON.stringify(summary), "utf8");

    assert.deepEqual(readExternalLeagueSummary(summaryPath, process.cwd()), summary);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("rejects unsupported schema versions and section names", () => {
  const unsupportedVersion = validSummary();
  unsupportedVersion.schemaVersion = 2;
  assert.throws(() => validateLeagueSummary(unsupportedVersion), /schemaVersion must be 1/);

  const unsupportedSection = validSummary();
  unsupportedSection.sections.unverifiedMetricDump = { status: "pass", summary: "not allowed" };
  assert.throws(() => validateLeagueSummary(unsupportedSection), /Unsupported League summary section/);

  const invalidTimestamp = validSummary();
  invalidTimestamp.generatedAt = "yesterday";
  assert.throws(() => validateLeagueSummary(invalidTimestamp), /ISO 8601 timestamp/);
});

test("rejects repository-local summaries and oversized external input", () => {
  const repositoryTestDirectory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  const externalDirectory = createExternalDirectory();
  mkdirSync(repositoryTestDirectory, { recursive: true });
  try {
    const repositorySummary = join(repositoryTestDirectory, "summary.json");
    writeFileSync(repositorySummary, JSON.stringify(validSummary()), "utf8");
    assert.throws(() => readExternalLeagueSummary(repositorySummary, process.cwd()), /outside the repository/);
    assert.throws(() => writeExternalLeagueReport(join(repositoryTestDirectory, "analysis.md"), "Not written.", process.cwd()), /outside the repository/);

    const oversizedSummary = join(externalDirectory, "oversized.json");
    writeFileSync(oversizedSummary, " ".repeat(MAX_LEAGUE_SUMMARY_BYTES + 1), "utf8");
    assert.throws(() => readExternalLeagueSummary(oversizedSummary, process.cwd()), /exceeds the size limit/);
  } finally {
    rmSync(repositoryTestDirectory, { recursive: true, force: true });
    rmSync(externalDirectory, { recursive: true, force: true });
  }
});

test("writes a report only to an external path and refuses to overwrite it", () => {
  const directory = createExternalDirectory();
  try {
    const reportPath = join(directory, "analysis.md");
    writeExternalLeagueReport(reportPath, "Synthetic report only.", process.cwd());
    assert.equal(readFileSync(reportPath, "utf8"), "Synthetic report only.\n");
    assert.throws(() => writeExternalLeagueReport(reportPath, "Replacement.", process.cwd()), /must not already exist/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});