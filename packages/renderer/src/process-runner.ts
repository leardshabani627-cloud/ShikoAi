import { spawn } from "node:child_process";

export interface ProcessResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

export interface RunProcessOptions {
  /** Also stream the child's output to this process's stdout/stderr. */
  forwardOutput?: boolean;
}

/**
 * Runs a program directly (no shell, so arguments are never re-parsed) and collects its output.
 * Resolves on any exit code; rejects only when the program cannot be started.
 */
export function runProcess(
  command: string,
  args: readonly string[],
  options: RunProcessOptions = {},
): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { shell: false, windowsHide: true });
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
      if (options.forwardOutput) process.stdout.write(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
      if (options.forwardOutput) process.stderr.write(chunk);
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ exitCode: code ?? 1, stdout, stderr }));
  });
}

/** The last lines of a program's output, for error messages. */
export function outputTail(output: string, lineCount = 12): string {
  return output.trim().split(/\r?\n/).slice(-lineCount).join("\n");
}
