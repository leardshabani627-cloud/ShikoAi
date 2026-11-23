import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { z } from "zod";
import { outputTail, runProcess, type ProcessResult } from "./process-runner";

const CliManifestSchema = z.object({
  version: z.string(),
  bin: z.object({ hyperframes: z.string() }),
});

export interface HyperframesCli {
  /** Absolute path of the CLI's entry script. */
  entry: string;
  version: string;
}

/** Finds the HyperFrames CLI installed as this package's dependency (pinned in the pnpm catalog). */
export function locateHyperframesCli(): HyperframesCli {
  const require = createRequire(import.meta.url);
  const manifestPath = require.resolve("hyperframes/package.json");
  const manifest = CliManifestSchema.parse(
    JSON.parse(readFileSync(manifestPath, "utf8")),
  );

  return {
    entry: path.join(path.dirname(manifestPath), manifest.bin.hyperframes),
    version: manifest.version,
  };
}

/** Runs one HyperFrames CLI command with the current Node binary and returns how it ended. */
export function runHyperframesProcess(
  args: readonly string[],
  options: { quiet?: boolean } = {},
): Promise<ProcessResult> {
  const cli = locateHyperframesCli();
  return runProcess(process.execPath, [cli.entry, ...args], { forwardOutput: !options.quiet });
}

/**
 * Runs one HyperFrames CLI command and returns its stdout.
 * Throws with the end of the CLI's output when the command fails.
 */
export async function runHyperframes(
  args: readonly string[],
  options: { quiet?: boolean } = {},
): Promise<string> {
  const result = await runHyperframesProcess(args, options);
  if (result.exitCode === 0) return result.stdout;

  const details = outputTail(result.stderr || result.stdout);
  throw new Error(
    `hyperframes ${args[0] ?? ""} failed with exit code ${result.exitCode} (CLI ${locateHyperframesCli().version}):\n${details}`,
  );
}
