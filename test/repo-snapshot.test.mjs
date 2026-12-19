import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { formatSnapshot, scanRepository } from "../src/repo-snapshot.mjs";

function createTestDirectory() {
  const directory = join(process.cwd(), `.nightshift-test-${randomUUID()}`);
  mkdirSync(directory, { recursive: true });
  return directory;
}

test("repository snapshot includes text sources but excludes secrets and generated folders", () => {
  const root = createTestDirectory();
  try {
    mkdirSync(join(root, "src"));
    mkdirSync(join(root, "node_modules"));
    writeFileSync(join(root, "README.md"), "Project overview");
    writeFileSync(join(root, ".env"), "PRIVATE_KEY=not-for-agents");
    writeFileSync(join(root, "src", "main.mjs"), 'const apiKey = "sensitive-value";\nconst authorization = "Bearer bearer-secret";');
    writeFileSync(join(root, "node_modules", "dependency.js"), "not project code");

    const snapshot = scanRepository(root);
    const formatted = formatSnapshot(snapshot);

    assert.deepEqual(snapshot.files.map((file) => file.path), ["README.md", "src/main.mjs"]);
    assert.match(formatted, /Project overview/);
    assert.doesNotMatch(formatted, /PRIVATE_KEY|not-for-agents|not project code|sensitive-value|bearer-secret/);
    assert.match(formatted, /\[REDACTED\]/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("repository snapshot reports truncation and omitted files", () => {
  const root = createTestDirectory();
  try {
    writeFileSync(join(root, "README.md"), "0123456789");
    writeFileSync(join(root, "setup.md"), "setup");
    const snapshot = scanRepository(root, { maxFiles: 1, maxFileBytes: 4 });

    assert.equal(snapshot.files.length, 1);
    assert.equal(snapshot.files[0].truncated, true);
    assert.equal(snapshot.omittedFileCount, 1);
    assert.match(formatSnapshot(snapshot), /additional text files omitted/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});