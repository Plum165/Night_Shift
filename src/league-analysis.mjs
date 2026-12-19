import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readExternalLeagueSummary, validateExternalLeagueReportPath, writeExternalLeagueReport } from "./league-summary.mjs";

const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function parseOptions(argumentsList) {
  const options = new Map();
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index];
    const separatorIndex = argument.indexOf("=");
    const name = separatorIndex < 0 ? argument : argument.slice(0, separatorIndex);
    if (!["--summary", "--output"].includes(name)) throw new Error("Supported options are --summary and --output.");
    if (options.has(name)) throw new Error(`Option ${name} can only be supplied once.`);
    const value = separatorIndex < 0 ? argumentsList[++index] : argument.slice(separatorIndex + 1);
    if (!value || value.startsWith("--")) throw new Error(`Option ${name} requires a path.`);
    options.set(name, value);
  }

  if (!options.has("--summary") || !options.has("--output")) {
    throw new Error("Usage: npm run analyze:league -- --summary <external-json> --output <external-report>");
  }
  return { summaryPath: options.get("--summary"), outputPath: options.get("--output") };
}

function analysisText(run) {
  const directOutput = run.output?.analysis;
  if (typeof directOutput === "string") return directOutput;
  if (typeof directOutput?.content === "string") return directOutput.content;
  const analysisStep = run.steps?.find((step) => step.nodeId === "analysis");
  if (typeof analysisStep?.output?.content === "string") return analysisStep.output.content;
  throw new Error("Omega completed without returning a League analysis report.");
}

export async function runLeagueAnalysis({ summaryPath, outputPath, projectRoot = PROJECT_ROOT, model, workflowFactory }) {
  const summary = readExternalLeagueSummary(summaryPath, projectRoot);
  const safeOutputPath = validateExternalLeagueReportPath(outputPath, projectRoot);
  const { createLeagueAnalysisWorkflow } = workflowFactory
    ? { createLeagueAnalysisWorkflow: workflowFactory }
    : await import("./agents.mjs");
  const { workflow, runner } = await createLeagueAnalysisWorkflow(model);
  const run = await runner.run(workflow.workflow, {
    input: { summaryJson: JSON.stringify(summary) }
  });
  if (run.status !== "succeeded") throw new Error(`League analysis did not complete successfully (status: ${run.status}).`);

  writeExternalLeagueReport(safeOutputPath, analysisText(run), projectRoot);
}

async function main() {
  try {
    const { summaryPath, outputPath } = parseOptions(process.argv.slice(2));
    const model = process.env.OMEGA_MODEL ?? "openai:gpt-4o-mini";
    if (model.startsWith("openai:") && !process.env.OPENAI_API_KEY?.trim()) {
      throw new Error("Set OPENAI_API_KEY in .env or choose another OMEGA_MODEL before starting analysis.");
    }

    await runLeagueAnalysis({ summaryPath, outputPath, model });
    console.log("League analysis report written to the requested external destination.");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "League analysis failed.");
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}