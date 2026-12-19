import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { appendJsonLine, readJson, writeJsonAtomic } from "./persistence.mjs";
import { formatSnapshot, scanRepository } from "./repo-snapshot.mjs";
import { runOrResumeWorkflow } from "./workflow-execution.mjs";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUNS_DIRECTORY = join(PROJECT_ROOT, "runs");
const ACTIVE_SHIFT_FILE = join(RUNS_DIRECTORY, "active-shift.json");

function readOption(name, fallback) {
  const prefix = `--${name}=`;
  const inline = process.argv.find((argument) => argument.startsWith(prefix));
  if (inline) return inline.slice(prefix.length);

  const index = process.argv.indexOf(`--${name}`);
  return index < 0 ? fallback : process.argv[index + 1] ?? fallback;
}

function hasOption(name) {
  return process.argv.includes(`--${name}`) || process.argv.some((argument) => argument.startsWith(`--${name}=`));
}

function shiftId(now = new Date()) {
  return now.toISOString().replaceAll(":", "-").replaceAll(".", "-");
}

function newShiftState({ durationHours, intervalMinutes, repositoryRoot, once }) {
  const startedAt = Date.now();
  return {
    version: 1,
    id: shiftId(new Date(startedAt)),
    status: "running",
    repositoryRoot,
    startedAt: new Date(startedAt).toISOString(),
    endsAt: new Date(startedAt + durationHours * 60 * 60 * 1000).toISOString(),
    intervalMinutes,
    once,
    cycle: 1,
    completedCycles: 0,
    currentRunId: null,
    currentInput: null
  };
}

function logEvent(state, event, details = {}) {
  appendJsonLine(join(RUNS_DIRECTORY, `${state.id}.jsonl`), {
    timestamp: new Date().toISOString(),
    shiftId: state.id,
    cycle: state.cycle,
    event,
    ...details
  });
}

function writeReport(state, runId, run) {
  const steps = Array.isArray(run.steps) ? run.steps : [];
  const audit = run.output?.audit ?? steps.find((step) => step.nodeId === "audit")?.output?.content;
  const documentation = run.output?.documentation ?? steps.find((step) => step.nodeId === "documentation")?.output?.content;
  const reportPath = join(RUNS_DIRECTORY, `${runId}-morning-report.md`);
  const handoffPath = join(RUNS_DIRECTORY, `${runId}-tirion-handoff.md`);
  const auditText = formatAgentOutput(audit);
  const documentationText = formatAgentOutput(documentation);

  writeFileSync(reportPath, [
    "# Night Shift morning report",
    "",
    `- Shift: ${state.id}`,
    `- Cycle: ${state.cycle}`,
    `- Completed: ${new Date().toISOString()}`,
    `- Repository: ${state.repositoryRoot}`,
    "- Status: Agent-generated review; findings are unverified until a human checks them.",
    "",
    "## Repository health audit",
    "",
    auditText,
    "",
    "## Documentation drift review",
    "",
    documentationText,
    "",
    "## Human attention required",
    "",
    "Review cited files, run the relevant checks, and decide whether to hand a confirmed change to Tirion. No repository files were modified by this run."
  ].join("\n"), "utf8");

  writeFileSync(handoffPath, [
    "# Tirion handoff",
    "",
    "Use this prompt only after independently confirming the report findings.",
    "",
    `Repository: ${state.repositoryRoot}`,
    `Morning report: ${reportPath}`,
    "",
    "Review the verified findings below and propose the smallest safe change. Modify only files explicitly justified by the evidence. Do not change application behavior unless requested. Run the repository tests and summarize the exact diff and checks. Do not commit or merge; a human must review the diff and SonarQube Cloud quality gate.",
    "",
    "## Repository audit",
    "",
    auditText,
    "",
    "## Documentation drift",
    "",
    documentationText
  ].join("\n"), "utf8");

  return { reportPath, handoffPath };
}

function formatAgentOutput(value) {
  if (value === undefined || value === null) return "No agent output was recorded for this step.";
  if (typeof value === "string") return value;
  return JSON.stringify(value, null, 2);
}

async function runCycle(state) {
  const runId = state.currentRunId;
  const checkpointPath = join(RUNS_DIRECTORY, `${runId}-checkpoint.json`);
  const runLogPath = join(RUNS_DIRECTORY, `${state.id}.jsonl`);
  const onEvent = (event) => {
    if (event.kind === "workflow.checkpointed" && event.checkpoint.phase !== "finished") {
      writeJsonAtomic(checkpointPath, event.checkpoint);
      appendJsonLine(runLogPath, {
        timestamp: new Date().toISOString(),
        shiftId: state.id,
        cycle: state.cycle,
        event: "workflow.checkpointed",
        phase: event.checkpoint.phase,
        superstep: event.checkpoint.superstep,
        nextNodeIds: event.checkpoint.nextNodeIds
      });
    } else if (event.kind === "workflow.step.finished") {
      appendJsonLine(runLogPath, {
        timestamp: new Date().toISOString(),
        shiftId: state.id,
        cycle: state.cycle,
        event: "workflow.step.finished",
        nodeId: event.nodeId
      });
    }
  };

  try {
    const { createNightShiftWorkflow } = await import("./agents.mjs");
    const model = process.env.OMEGA_MODEL ?? "openai:gpt-4o-mini";
    const { workflow, runner } = await createNightShiftWorkflow(model, onEvent);
    const execution = await runOrResumeWorkflow({
      runner,
      workflow: workflow.workflow,
      checkpointFile: checkpointPath,
      input: { input: state.currentInput }
    });

    logEvent(state, execution.resumed ? "workflow.resume" : "workflow.start", { runId, model });
    const run = execution.run;

    if (run.status !== "succeeded") {
      logEvent(state, "workflow.incomplete", { runId, status: run.status });
      return false;
    }

    const artifacts = writeReport(state, runId, run);
    logEvent(state, "workflow.completed", { runId, ...artifacts });
    return true;
  } catch (error) {
    logEvent(state, "workflow.error", {
      runId,
      message: error instanceof Error ? error.message : String(error)
    });
    console.error(`Cycle ${state.cycle} failed; saved progress will be retried:`, error);
    return false;
  }
}

function validatePositiveNumber(value, optionName) {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new Error(`--${optionName} must be a positive number.`);
  return number;
}

async function main() {
  mkdirSync(RUNS_DIRECTORY, { recursive: true });
  const durationHours = validatePositiveNumber(readOption("duration-hours", process.env.SHIFT_DURATION_HOURS ?? "6"), "duration-hours");
  const intervalMinutes = validatePositiveNumber(readOption("interval-minutes", process.env.SHIFT_INTERVAL_MINUTES ?? "30"), "interval-minutes");
  const repositoryRoot = resolve(readOption("repo", PROJECT_ROOT));
  const once = hasOption("once");
  const model = process.env.OMEGA_MODEL ?? "openai:gpt-4o-mini";
  if (model.startsWith("openai:") && !process.env.OPENAI_API_KEY?.trim()) {
    throw new Error("Set OPENAI_API_KEY in .env or choose another OMEGA_MODEL before starting the shift.");
  }
  let state = readJson(ACTIVE_SHIFT_FILE);
  const failedShiftCanResume = state?.status === "failed" && state.currentRunId && Date.now() < Date.parse(state.endsAt);

  if (!state || state.status === "completed" || (state.status === "failed" && !failedShiftCanResume)) {
    state = newShiftState({ durationHours, intervalMinutes, repositoryRoot, once });
    writeJsonAtomic(ACTIVE_SHIFT_FILE, state);
    logEvent(state, "shift.started", { endsAt: state.endsAt, intervalMinutes, repositoryRoot });
  } else {
    if (failedShiftCanResume) state.status = "running";
    writeJsonAtomic(ACTIVE_SHIFT_FILE, state);
    logEvent(state, "shift.resumed", { repositoryRoot: state.repositoryRoot });
    console.log(`Resuming shift ${state.id}; its end time is ${state.endsAt}.`);
  }

  while (state.status === "running" && Date.now() < Date.parse(state.endsAt)) {
    if (!state.currentRunId) {
      const snapshot = scanRepository(state.repositoryRoot);
      state.currentRunId = `${state.id}-cycle-${String(state.cycle).padStart(3, "0")}`;
      state.currentInput = {
        repositoryRoot: state.repositoryRoot,
        capturedAt: snapshot.capturedAt,
        snapshotText: formatSnapshot(snapshot)
      };
      writeJsonAtomic(ACTIVE_SHIFT_FILE, state);
      logEvent(state, "snapshot.created", {
        runId: state.currentRunId,
        fileCount: snapshot.files.length,
        omittedFileCount: snapshot.omittedFileCount
      });
    }

    const succeeded = await runCycle(state);
    if (succeeded) {
      state.completedCycles += 1;
      state.cycle += 1;
      state.currentRunId = null;
      state.currentInput = null;
      writeJsonAtomic(ACTIVE_SHIFT_FILE, state);

      if (state.once) break;
    } else if (state.once) {
      break;
    }

    const sleepUntil = Math.min(Date.now() + intervalMinutes * 60 * 1000, Date.parse(state.endsAt));
    const waitMs = Math.max(0, sleepUntil - Date.now());
    if (waitMs > 0) await new Promise((resolveWait) => setTimeout(resolveWait, waitMs));
  }

  state.status = state.completedCycles > 0 ? "completed" : "failed";
  state.finishedAt = new Date().toISOString();
  writeJsonAtomic(ACTIVE_SHIFT_FILE, state);
  logEvent(state, `shift.${state.status}`, { completedCycles: state.completedCycles, finishedAt: state.finishedAt });
  console.log(`Shift ${state.id} ${state.status} after ${state.completedCycles} completed cycle(s).`);
  if (state.status === "failed") process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}