import assert from "node:assert/strict";
import { join } from "node:path";
import { rmSync } from "node:fs";
import { writeJsonAtomic } from "../src/persistence.mjs";
import { runOrResumeWorkflow } from "../src/workflow-execution.mjs";
import test from "node:test";
import { writeFileSync } from "node:fs";

import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";

function createTestDirectory() {
  const directory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

test("a saved checkpoint resumes with its original input instead of starting over", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    writeJsonAtomic(checkpointFile, { phase: "after_superstep", state: { input: { value: 42 } } });
    const calls = [];
    const runner = {
      run: async (...args) => calls.push({ method: "run", args }),
      resume: async (...args) => {
        calls.push({ method: "resume", args });
        return { status: "succeeded" };
      }
    };
    const input = { input: { value: 7 } };
    const result = await runOrResumeWorkflow({
      runner,
      workflow: { name: "review" },
      checkpointFile,
      input
    });
    assert.deepEqual(result, { resumed: true, run: { status: "succeeded" } });
    assert.deepEqual(calls, [
      { method: "resume", args: [ { name: "review" }, { input: { value: 42 } }, { checkpoint: { phase: "after_superstep", state: { input: { value: 42 } } } } ] }
    ]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a new workflow starts when no checkpoint exists", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    const runner = {
      run: async (...args) => {
        return { status: "succeeded" };
      },
      resume: async () => {
        throw new Error("Should not call resume");
      }
    };
    rmSync(directory, { recursive: true, force: true });
    const input = { input: { value: 7 } };
    const result = await runOrResumeWorkflow({
      runner,
      workflow: { name: "review" },
      checkpointFile,
      input
    });
    assert.deepEqual(result, { resumed: false, run: { status: "succeeded" } });
  } finally {
    // Directory already cleaned up above
  }
});

test("malformed checkpoint JSON raises error without calling runner", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    // Write malformed JSON
    writeFileSync(checkpointFile, '{ this is not: valid json }');
    const calls = [];
    const runner = {
      run: async (...args) => calls.push({ method: "run", args }),
      resume: async (...args) => calls.push({ method: "resume", args })
    };
    await assert.rejects(
      runOrResumeWorkflow({
        runner,
        workflow: { name: "review" },
        checkpointFile,
        input: { input: { value: 7 } }
      }),
      err => err instanceof SyntaxError && /property name/.test(err.message)
    );
    assert.deepEqual(calls, []);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("workflow resumes correctly after process restart with checkpoint", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    // Simulate a checkpoint with valid data
    const checkpoint = {
      phase: "after_superstep",
      state: { input: { snapshotText: "valid snapshot" } }
    };
    writeJsonAtomic(checkpointFile, checkpoint);
    const calls = [];
    const runner = {
      run: async (...args) => calls.push({ method: "run", args }),
      resume: async (...args) => {
        calls.push({ method: "resume", args });
        return { status: "succeeded" };
      }
    };

    // Simulate a "restart" of the workflow execution
    const result = await runOrResumeWorkflow({
      runner,
      workflow: { name: "review" },
      checkpointFile,
      input: { input: { snapshotText: "new snapshot" } }
    });

    // Ensure the correct behavior after "restart"
    assert.equal(result.resumed, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, "resume");
    assert.deepEqual(calls[0].args[1], { input: { snapshotText: "valid snapshot" } });
    assert.deepEqual(calls[0].args[2], { checkpoint });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
