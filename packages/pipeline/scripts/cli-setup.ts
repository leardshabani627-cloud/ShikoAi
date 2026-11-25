// Shared by the pipeline's commands: the repo root, the API keys from the root .env, and flags.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));

export interface ApiKeys {
  firecrawl: string;
  gemini: string;
  /** From GEMINI_MODEL="a,b"; undefined means the copywriter's default free models. */
  geminiModels?: string[];
}

/** Both keys from the root .env (or the environment), or a message naming the missing ones. Never prints values. */
export function readApiKeys(): ApiKeys | string {
  const envFile = path.join(repoRoot, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const firecrawl = process.env.FIRECRAWL_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();
  if (!firecrawl || !gemini) {
    const missing = [firecrawl ? "" : "FIRECRAWL_API_KEY", gemini ? "" : "GEMINI_API_KEY"].filter(Boolean);
    const verb = missing.length > 1 ? "are" : "is";
    return `${missing.join(" and ")} ${verb} not set. Add the key to .env at the repo root (see .env.example).`;
  }

  const models = (process.env.GEMINI_MODEL ?? "").split(",").map((model) => model.trim()).filter(Boolean);
  return { firecrawl, gemini, geminiModels: models.length > 0 ? models : undefined };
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
