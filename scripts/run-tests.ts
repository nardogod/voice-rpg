import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { availableParallelism } from "node:os";

/** Runs every scripts/test-*.ts in its own process and lists all that failed, not only the first. */
const files = readdirSync(new URL(".", import.meta.url)).filter((name) => /^test-.*\.ts$/.test(name)).sort();
const failed: string[] = [];
const queue = [...files];

function run(name: string): Promise<void> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["--import", "tsx", `scripts/${name}`]);
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (code) => {
      console.log(`${code === 0 ? "ok  " : "FAIL"}  ${name}`);
      if (code !== 0) {
        failed.push(name);
        console.log(output.split("\n").filter((line) => !line.startsWith("PASS")).join("\n"));
      }
      resolve();
    });
  });
}

await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  for (let next = queue.shift(); next; next = queue.shift()) await run(next);
}));
console.log(failed.length > 0 ? `\n${failed.length} of ${files.length} suites failed: ${failed.join(", ")}` : `\nAll ${files.length} suites passed`);
process.exit(failed.length > 0 ? 1 : 0);
