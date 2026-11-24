import path from "node:path";
import { runHyperframesProcess } from "./hyperframes-cli";
import { outputTail } from "./process-runner";

export type FindingSeverity = "error" | "warning" | "info";

export interface CheckFinding {
  rule: string;
  severity: FindingSeverity;
  message: string;
}

/** A platform zone `hyperframes check` tests text against; `standard` is the 80% title-safe box. */
export type SafeZone = "tiktok" | "reels" | "shorts" | "standard";

export interface SceneCheckReport {
  /** HyperFrames' own verdict: false when any error was found. */
  ok: boolean;
  findings: CheckFinding[];
}

/**
 * Runs `hyperframes check` on a scene folder: lint, runtime errors, layout (text overflow and
 * clipping, the TikTok/Reels/Shorts safe zone), motion and contrast, sampled in a real browser.
 */
export async function checkScene(sceneDir: string, options: { safeZone?: SafeZone } = {}): Promise<SceneCheckReport> {
  const zone = options.safeZone ? ["--safe-zone", options.safeZone] : [];
  const result = await runHyperframesProcess(["check", path.resolve(sceneDir), "--json", ...zone], { quiet: true });

  let report: unknown;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    throw new Error(`hyperframes check gave no JSON report (exit ${result.exitCode}):\n${outputTail(result.stderr)}`);
  }

  const ok = typeof report === "object" && report !== null && "ok" in report && report.ok === true;
  return { ok, findings: collectFindings(report) };
}

/** Every finding anywhere in a `check --json` report (the report nests them by audit). */
export function collectFindings(report: unknown): CheckFinding[] {
  const findings: CheckFinding[] = [];
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (typeof node !== "object" || node === null) return;

    const finding = asFinding(node as Record<string, unknown>);
    if (finding) findings.push(finding);
    Object.values(node).forEach(visit);
  };
  visit(report);
  return findings;
}

function asFinding(node: Record<string, unknown>): CheckFinding | null {
  const severity = node.severity ?? node.level;
  const rule = node.rule ?? node.code;
  if (severity !== "error" && severity !== "warning" && severity !== "info") return null;
  if (typeof rule !== "string") return null;

  const message = typeof node.message === "string" ? node.message : "";
  return { rule, severity, message };
}
