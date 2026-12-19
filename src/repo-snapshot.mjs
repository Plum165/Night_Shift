import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";

const IGNORED_DIRECTORIES = new Set([
  ".git",
  ".next",
  ".omega",
  ".vscode",
  "build",
  "coverage",
  "dist",
  "node_modules",
  "runs",
  "target",
  "vendor"
]);

const ALLOWED_EXTENSIONS = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".properties",
  ".ps1",
  ".sh",
  ".toml",
  ".ts",
  ".yaml",
  ".yml"
]);

const ALLOWED_EXTENSIONLESS_FILES = new Set(["Dockerfile", ".editorconfig", ".gitignore"]);
const SECRET_ASSIGNMENT = /((?:["']?\b(?:api[_-]?key|token|secret|password|passwd|client[_-]?secret|access[_-]?key|private[_-]?key|credential|authorization)\b["']?)\s*[:=]\s*)(?:"[^"\r\n]*(?:"|$)|'[^'\r\n]*(?:'|$)|[^\s,;]+)/gi;
const BEARER_CREDENTIAL = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi;
const MAX_FILES = 35;
const MAX_FILE_BYTES = 5000;

function isEnvironmentFile(name) {
  return name === ".env" || name.startsWith(".env.");
}

function isTextFile(name) {
  return ALLOWED_EXTENSIONS.has(extname(name).toLowerCase()) || ALLOWED_EXTENSIONLESS_FILES.has(name);
}

function collectFiles(directory, root, files) {
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name))) {
    if (entry.isSymbolicLink() || IGNORED_DIRECTORIES.has(entry.name) || isEnvironmentFile(entry.name)) continue;

    const absolutePath = join(directory, entry.name);
    if (entry.isDirectory()) {
      collectFiles(absolutePath, root, files);
    } else if (entry.isFile() && isTextFile(entry.name)) {
      files.push({ absolutePath, relativePath: relative(root, absolutePath).split(sep).join("/") });
    }
  }
}

export function scanRepository(rootDirectory, { maxFiles = MAX_FILES, maxFileBytes = MAX_FILE_BYTES } = {}) {
  const root = resolve(rootDirectory);
  const candidates = [];

  if (!lstatSync(root).isDirectory()) throw new Error(`Repository path is not a directory: ${root}`);
  collectFiles(root, root, candidates);
  candidates.sort((left, right) => left.relativePath.localeCompare(right.relativePath));

  const selected = candidates.slice(0, maxFiles);
  const files = selected.map(({ absolutePath, relativePath }) => {
    const contents = readFileSync(absolutePath);
    const wasTruncated = contents.length > maxFileBytes;
    const text = contents.subarray(0, maxFileBytes).toString("utf8");
    const redactedText = text
      .replace(SECRET_ASSIGNMENT, "$1[REDACTED]")
      .replace(BEARER_CREDENTIAL, "Bearer [REDACTED]");

    return {
      path: relativePath,
      truncated: wasTruncated,
      content: wasTruncated ? `${redactedText}\n[File truncated by Night Shift snapshot limits.]` : redactedText
    };
  });

  return {
    root,
    capturedAt: new Date().toISOString(),
    files,
    omittedFileCount: Math.max(0, candidates.length - selected.length)
  };
}

export function formatSnapshot(snapshot) {
  const sections = snapshot.files.map(({ path, truncated, content }) => {
    const marker = truncated ? " (truncated)" : "";
    return `--- ${path}${marker} ---\n${content}`;
  });

  if (snapshot.omittedFileCount > 0) {
    sections.push(`[${snapshot.omittedFileCount} additional text files omitted by the snapshot limit.]`);
  }

  return sections.join("\n\n");
}