// One command from a prompt to a finished video, printing each step:
//   pnpm make-video "The Battle of Torvioll" --seconds 30 [--verbose]
// Writes output/<jobId>.mp4, output/<jobId>-caption.txt, output/<jobId>.json and the work folder output/<jobId>/.
import { VideoRequestSchema, type VideoJobEvent } from "@shikoai/core";
import path from "node:path";
import { createShikoVideoMaker } from "../src/index";
import { flagValue, positionalArgs, readMakerSettings, repoRoot } from "./cli-setup";

const STEP_LABELS: Record<string, string> = {
  researching: "Facts",
  writing: "Script",
  voicing: "Voice",
  designing: "Places",
  directing: "Shots",
  building: "Scenes",
  checking: "Check",
  rendering: "Render",
};

function printEvent(event: VideoJobEvent, started: number): void {
  const at = `${((Date.now() - started) / 1000).toFixed(0).padStart(4)} s`;
  if (event.type === "done") return console.log(`${at}  Done`);
  if (event.type === "failed") return console.log(`${at}  Failed (${event.error.code ?? event.error.step}): ${event.error.message}`);
  console.log(`${at}  ${STEP_LABELS[event.type] ?? event.type}${event.note ? ` (${event.note})` : ""}`);
}

const args = process.argv.slice(2);
const prompt = positionalArgs(args, ["seconds"]).join(" ").trim();
const parsed = VideoRequestSchema.safeParse({ prompt, seconds: Number(flagValue(args, "seconds") ?? 30) });
if (!parsed.success) {
  console.error('Usage: pnpm make-video "<what the video is about>" [--seconds 10–30]');
  process.exit(1);
}

const settings = readMakerSettings();
if (typeof settings === "string") {
  console.error(settings);
  process.exit(1);
}
if (!settings.firecrawl) console.log("FIRECRAWL_API_KEY is not set: no research, facts only as legend.");

const outputDir = path.join(repoRoot, "output");
const maker = createShikoVideoMaker({
  geminiApiKey: settings.gemini,
  firecrawlApiKey: settings.firecrawl,
  kokoroPython: settings.kokoroPython,
  geminiModels: settings.geminiModels,
  outputDir,
  cacheDir: path.join(repoRoot, ".cache"),
  log: args.includes("--verbose") ? (line) => console.log(`        ${line}`) : undefined,
});

const started = Date.now();
console.log(`"${parsed.data.prompt}", up to ${parsed.data.seconds} s`);
const made = await maker.makeVideo(parsed.data, { onEvent: (event) => printEvent(event, started) });
if (!made.ok) process.exit(1);

const { job } = made;
console.log(`\n${job.script?.title}\nHook: ${job.script?.hook}`);
if (job.fixes?.length) console.log(`Still check fixed: ${job.fixes.join("; ")}`);
console.log(`\nVideo:   ${made.videoPath} (${job.video?.durationSeconds.toFixed(1)} s)\nCaption: ${made.captionPath}\nRecord:  ${made.jobPath}`);
