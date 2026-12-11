import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Runs one of this package's Python scripts with a JSON job on stdin; resolves with its stdout. */
export type PythonRunner = (script: string, job: unknown) => Promise<string>;

/** Where the package's Python scripts live. Plain path math, so it also works inside Next. */
export function pythonScript(name: string): string {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "python", name);
}

/** A runner for one Python interpreter (the venv that has kokoro_onnx, numpy and soundfile). */
export function createPythonRunner(python: string): PythonRunner {
  return (script, job) =>
    new Promise((resolve, reject) => {
      const child = spawn(python, [pythonScript(script)], {
        shell: false,
        windowsHide: true,
        env: { ...process.env, PYTHONIOENCODING: "utf-8" },
      });
      let stdout = "";
      let stderr = "";
      child.stdout.on("data", (chunk: Buffer) => (stdout += chunk.toString()));
      child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
      child.on("error", reject);
      child.on("close", (code) => {
        if (code === 0) return resolve(stdout);
        reject(new Error(`${script} failed (exit ${code}):\n${stderr.trim().split(/\r?\n/).slice(-8).join("\n")}`));
      });
      child.stdin.end(JSON.stringify(job));
    });
}

/** The last non-empty stdout line, parsed as JSON. */
export function lastJsonLine(stdout: string): unknown {
  const line = stdout.trim().split(/\r?\n/).pop() ?? "";
  return JSON.parse(line);
}
