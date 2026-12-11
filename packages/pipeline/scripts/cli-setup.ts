// Shared by the pipeline's commands: the repo root, the API keys from the root .env, and flags.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

export interface MakerSettings {
  gemini: string;
  firecrawl?: string;
  kokoroPython: string;
  /** From GEMINI_MODEL="a,b"; undefined means the director's default free models. */
  geminiModels?: string[];
}

/** The keys and paths from the root .env (or the environment), or a message naming what is missing. Never prints values. */
export function readMakerSettings(): MakerSettings | string {
  const envFile = path.join(repoRoot, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (!gemini) return "GEMINI_API_KEY is not set. Add it to .env at the repo root (see .env.example).";
  const kokoroPython = process.env.KOKORO_PYTHON?.trim() || path.join(repoRoot, "videos", ".venv-tts", "Scripts", "python.exe");
  if (!existsSync(kokoroPython)) return `No Kokoro Python at ${kokoroPython}. Set KOKORO_PYTHON in .env to a Python with kokoro-onnx.`;

  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((model) => model.trim()).filter(Boolean);
  return { gemini, firecrawl: process.env.FIRECRAWL_API_KEY?.trim() || undefined, kokoroPython, geminiModels: models.length > 0 ? models : undefined };
}

/** The value of `--name value` or `--name=value`, if given. */
export function flagValue(args: readonly string[], name: string): string | undefined {
  const index = args.indexOf(`--${name}`);
  if (index >= 0) return args[index + 1];
  return args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
}

/** Arguments that are neither flags nor the values of the named flags. */
export function positionalArgs(args: readonly string[], flagsWithValues: readonly string[]): string[] {
  const valueIndexes = new Set(flagsWithValues.map((name) => args.indexOf(`--${name}`) + 1).filter((index) => index > 0));
  return args.filter((arg, index) => !arg.startsWith("--") && !valueIndexes.has(index));
}
