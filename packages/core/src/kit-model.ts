import { z } from "zod";

/** What an animated person in a place can be doing; the kit plays the matching clip from the shot's start. */
export const MODEL_ACTIONS = ["idle", "walk", "run", "sit", "jump", "crouch", "drive", "nod", "reach", "fight", "fall"] as const;
export type ModelAction = (typeof MODEL_ACTIONS)[number];

/** Per place: copies of real models in all, and of animated people (each one has its own skeleton, so they cost more). */
export const MODEL_LIMITS = { copies: 400, people: 40 } as const;

/**
 * A real 3D model from the kit's library (`packages/scenes/kit/models/`). `files` are its looks (a repeat mixes
 * them), `scale` brings the files to real metres, `turn` (degrees) makes it face +z, `animated` people can act.
 */
export const KitModelSchema = z.object({
  name: z.string().regex(/^[a-z0-9-]+$/),
  about: z.string().min(1),
  files: z.array(z.string().regex(/^[a-z]+\/[A-Za-z0-9_-]+\.glb$/)).min(1),
  scale: z.number().positive(),
  turn: z.number().default(0),
  animated: z.boolean().default(false),
});
export type KitModel = z.infer<typeof KitModelSchema>;

interface ModelItem {
  kind: string;
  name: string;
  repeat?: { count: number } | undefined;
}

/** What in one place's model items the catalogue doesn't have or the limits don't allow. */
export function modelProblems(items: readonly ModelItem[], models: readonly KitModel[]): string[] {
  const problems: string[] = [];
  let copies = 0;
  let people = 0;
  for (const item of items) {
    if (item.kind !== "model") continue;
    const model = models.find((entry) => entry.name === item.name);
    if (!model) {
      problems.push(`unknown model "${item.name}"`);
      continue;
    }
    const count = item.repeat?.count ?? 1;
    copies += count;
    if (model.animated) people += count;
  }
  if (copies > MODEL_LIMITS.copies) problems.push(`${copies} model copies (max ${MODEL_LIMITS.copies})`);
  if (people > MODEL_LIMITS.people) problems.push(`${people} animated people (max ${MODEL_LIMITS.people})`);
  return problems;
}
