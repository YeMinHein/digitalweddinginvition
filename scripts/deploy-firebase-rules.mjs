import { spawnSync } from "node:child_process";

const project = "ye-theingi-wedding";

function run(args) {
  const result = spawnSync("npx", ["firebase-tools", ...args], {
    stdio: "inherit",
    shell: true,
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

console.log("Deploying Realtime Database rules for", project);
run(["deploy", "--only", "database", "--project", project]);
console.log("Rules deployed.");
