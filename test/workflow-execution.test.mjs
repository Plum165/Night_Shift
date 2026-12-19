import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { writeJsonAtomic } from "../src/persistence.mjs";
import { runOrResumeWorkflow } from "../src/workflow-execution.mjs";

function createTestDirectory() {
  const directory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

test("a saved checkpoint resumes with its original input instead of starting over", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    const checkpoint = { phase: "after_superstep", state: { input: { snapshotText: "saved snapshot" } } };
    writeJsonAtomic(checkpointFile, checkpoint);
    const calls = [];
    const runner = {
      run: async (...args) => calls.push({ method: "run", args }),
      resume: async (...args) => {
        calls.push({ method: "resume", args });
        return { status: "succeeded" };
      }
    };

    const result = await runOrResumeWorkflow({
      runner,
      workflow: { name: "review" },
      checkpointFile,
      input: { input: { snapshotText: "new snapshot" } }
    });

    assert.equal(result.resumed, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].method, "resume");
    assert.deepEqual(calls[0].args[1], { input: { snapshotText: "saved snapshot" } });
    assert.deepEqual(calls[0].args[2], { checkpoint });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a saved checkpoint without workflow input fails without calling the runner", async () => {
  const directory = createTestDirectory();
  try {
    const checkpointFile = join(directory, "checkpoint.json");
    writeJsonAtomic(checkpointFile, { phase: "after_superstep", state: {} });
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
        input: { input: { snapshotText: "new snapshot" } }
      }),
      { message: `Saved Omega checkpoint has no workflow input: ${checkpointFile}` }
    );

    assert.deepEqual(calls, []);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("a new workflow starts when no checkpoint exists", async () => {
  const directory = createTestDirectory();
  try {
    const calls = [];
    const runner = {
      run: async (...args) => {
        calls.push({ method: "run", args });
        return { status: "succeeded" };
      },
      resume: async (...args) => calls.push({ method: "resume", args })
    };
    const input = { input: { snapshotText: "fresh snapshot" } };

    const result = await runOrResumeWorkflow({
      runner,
      workflow: { name: "review" },
      checkpointFile: join(directory, "missing.json"),
      input
    });

    assert.equal(result.resumed, false);
    assert.equal(calls[0].method, "run");
    assert.deepEqual(calls[0].args, [{ name: "review" }, input]);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});