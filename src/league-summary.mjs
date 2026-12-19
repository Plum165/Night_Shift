import { closeSync, existsSync, lstatSync, openSync, realpathSync, readSync, writeFileSync } from "node:fs";
import { basename, dirname, isAbsolute, relative, resolve, sep } from "node:path";

export const MAX_LEAGUE_SUMMARY_BYTES = 128 * 1024;

const SUMMARY_SECTIONS = new Set([
  "validation",
  "draftReconstruction",
  "sourceActionComparison",
  "gameValidity",
  "winnerValidation",
  "boundedSampleCheck"
]);
const SECTION_STATUSES = new Set(["pass", "warning", "fail", "inconclusive", "not_run"]);
const SUMMARY_FIELDS = new Set(["schemaVersion", "competition", "generatedAt", "scope", "sections"]);
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateText(value, field, maxLength) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maxLength) {
    throw new Error(`League summary field "${field}" must be a non-empty string of at most ${maxLength} characters.`);
  }
}

function validateSection(section, name) {
  if (!isRecord(section)) throw new Error(`League summary section "${name}" must be an object.`);
  const unexpectedFields = Object.keys(section).filter((field) => !["status", "summary", "evidence"].includes(field));
  if (unexpectedFields.length > 0) throw new Error(`League summary section "${name}" contains unsupported fields.`);
  if (!SECTION_STATUSES.has(section.status)) throw new Error(`League summary section "${name}" has an unsupported status.`);
  validateText(section.summary, `${name}.summary`, 4000);

  if (section.evidence !== undefined) {
    if (!Array.isArray(section.evidence) || section.evidence.length > 10) {
      throw new Error(`League summary section "${name}" evidence must contain at most 10 strings.`);
    }
    section.evidence.forEach((value, index) => validateText(value, `${name}.evidence[${index}]`, 1000));
  }
}

export function validateLeagueSummary(summary) {
  if (!isRecord(summary)) throw new Error("League summary must be a JSON object.");
  if (summary.schemaVersion !== 1) throw new Error("League summary schemaVersion must be 1.");

  const unexpectedFields = Object.keys(summary).filter((field) => !SUMMARY_FIELDS.has(field));
  if (unexpectedFields.length > 0) throw new Error("League summary contains unsupported top-level fields.");

  validateText(summary.competition, "competition", 120);
  validateText(summary.generatedAt, "generatedAt", 64);
  if (!ISO_TIMESTAMP.test(summary.generatedAt) || !Number.isFinite(Date.parse(summary.generatedAt))) {
    throw new Error("League summary generatedAt must be an ISO 8601 timestamp.");
  }
  validateText(summary.scope, "scope", 1000);

  if (!isRecord(summary.sections)) throw new Error("League summary sections must be an object.");
  const sectionNames = Object.keys(summary.sections);
  if (sectionNames.length === 0) throw new Error("League summary must contain at least one pipeline section.");
  for (const sectionName of sectionNames) {
    if (!SUMMARY_SECTIONS.has(sectionName)) throw new Error(`Unsupported League summary section "${sectionName}".`);
    validateSection(summary.sections[sectionName], sectionName);
  }

  return summary;
}

function isWithinDirectory(directory, target) {
  const pathFromDirectory = relative(directory, target);
  return pathFromDirectory === "" || (!isAbsolute(pathFromDirectory) && pathFromDirectory !== ".." && !pathFromDirectory.startsWith(`..${sep}`));
}

function canonicalProjectRoot(projectRoot) {
  try {
    return realpathSync(projectRoot);
  } catch {
    throw new Error("The project root could not be resolved.");
  }
}

function assertExternalPath(target, projectRoot, kind) {
  if (typeof target !== "string" || target.trim().length === 0 || !isAbsolute(target)) {
    throw new Error(`The League ${kind} path must be an absolute path.`);
  }

  let canonicalTarget;
  try {
    const resolvedTarget = resolve(target);
    if (kind === "summary") {
      const entry = lstatSync(resolvedTarget);
      if (entry.isSymbolicLink() || !entry.isFile()) throw new Error("not a regular file");
      canonicalTarget = realpathSync(resolvedTarget);
    } else {
      const parent = realpathSync(dirname(resolvedTarget));
      canonicalTarget = resolve(parent, basename(resolvedTarget));
      if (existsSync(resolvedTarget)) {
        const entry = lstatSync(resolvedTarget);
        if (entry.isSymbolicLink() || !entry.isFile()) throw new Error("not a regular file");
        canonicalTarget = realpathSync(resolvedTarget);
      }
    }
  } catch {
    throw new Error(`The League ${kind} path must refer to an accessible ${kind === "summary" ? "regular file" : "file in an existing directory"}.`);
  }

  const root = canonicalProjectRoot(projectRoot);
  if (isWithinDirectory(root, canonicalTarget)) {
    throw new Error(`The League ${kind} path must be outside the repository.`);
  }

  return canonicalTarget;
}

export function readExternalLeagueSummary(summaryPath, projectRoot) {
  const canonicalPath = assertExternalPath(summaryPath, projectRoot, "summary");
  let descriptor;
  let summaryText;
  try {
    descriptor = openSync(canonicalPath, "r");
    const buffer = Buffer.alloc(MAX_LEAGUE_SUMMARY_BYTES + 1);
    let bytesRead = 0;
    while (bytesRead < buffer.length) {
      const currentRead = readSync(descriptor, buffer, bytesRead, buffer.length - bytesRead, bytesRead);
      if (currentRead === 0) break;
      bytesRead += currentRead;
    }
    if (bytesRead > MAX_LEAGUE_SUMMARY_BYTES) throw new Error("The League summary exceeds the size limit.");
    summaryText = buffer.subarray(0, bytesRead).toString("utf8");
  } catch (error) {
    if (error instanceof Error && error.message === "The League summary exceeds the size limit.") throw error;
    throw new Error("The League summary could not be read.");
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }

  let summary;
  try {
    summary = JSON.parse(summaryText);
  } catch {
    throw new Error("The League summary must contain valid JSON.");
  }
  return validateLeagueSummary(summary);
}

export function validateExternalLeagueReportPath(outputPath, projectRoot) {
  const canonicalPath = assertExternalPath(outputPath, projectRoot, "report");
  if (existsSync(canonicalPath)) throw new Error("The external League report destination must not already exist.");
  return canonicalPath;
}

export function writeExternalLeagueReport(outputPath, report, projectRoot) {
  if (typeof report !== "string" || report.trim().length === 0) {
    throw new Error("The League analysis report is empty.");
  }
  const canonicalPath = validateExternalLeagueReportPath(outputPath, projectRoot);
  try {
    writeFileSync(canonicalPath, report.endsWith("\n") ? report : `${report}\n`, { flag: "wx", encoding: "utf8" });
  } catch {
    throw new Error("The League analysis report could not be written to the external destination.");
  }
}