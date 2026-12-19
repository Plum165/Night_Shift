import { readJson } from "./persistence.mjs";

export async function runOrResumeWorkflow({ runner, workflow, checkpointFile, input }) {
  const checkpoint = readJson(checkpointFile);

  if (!checkpoint) {
    return { run: await runner.run(workflow, input), resumed: false };
  }

  if (!checkpoint.state || checkpoint.state.input === undefined) {
    throw new Error(`Saved Omega checkpoint has no workflow input: ${checkpointFile}`);
  }

  return {
    run: await runner.resume(workflow, { input: checkpoint.state.input }, { checkpoint }),
    resumed: true
  };
}