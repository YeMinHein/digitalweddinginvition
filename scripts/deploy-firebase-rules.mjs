import { spawnSync } from "node:child_process";

const project = "ye-theingi-wedding";

function run(cmd, args) {
  const result = spawnSync(cmd, args, { stdio: "inherit", shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("Deploying Firestore + Storage rules for", project);
run("npx", [
  "firebase-tools",
  "deploy",
  "--only",
  "firestore:rules,storage",
  "--project",
  project,
]);
console.log("Rules deployed.");
