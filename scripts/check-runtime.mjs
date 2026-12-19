const [major, minor] = process.versions.node.split(".").map(Number);

if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`Night Shift requires Node.js 22.18.0 or later; found ${process.versions.node}.`);
  process.exitCode = 1;
} else {
  console.log(`Node.js ${process.versions.node} satisfies the Omega runtime requirement.`);
}