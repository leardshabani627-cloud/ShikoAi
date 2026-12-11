// Videos ShikoAi really made, shown on the welcome screen. Files live in public/showcase/<id>.mp4 (540×960 with
// sound), <id>-preview.mp4 (a silent 6 s montage of its best shots) and <id>.jpg (the poster).

export interface ShowcaseVideo {
  id: string;
  /** The title the script got. */
  title: string;
  /** The prompt it was made from, word for word. */
  prompt: string;
  seconds: number;
}

export const SHOWCASE: readonly ShowcaseVideo[] = [
  { id: "kosovo-2008", title: "17 February 2008: Kosovo Declares Independence", prompt: "Kosovo's independence, 17 February 2008: Prishtina celebrates", seconds: 20 },
  { id: "kosovo-1389", title: "The Field of Blackbirds, 1389", prompt: "The Battle of Kosovo, 1389: two armies on the Field of Blackbirds. Epic, dark, cinematic.", seconds: 24 },
  { id: "skanderbeg", title: "Skanderbeg's Defiance", prompt: "Skanderbeg", seconds: 28 },
];

export const showcaseFile = (video: ShowcaseVideo, kind: "video" | "preview" | "poster"): string =>
  `/showcase/${video.id}${kind === "preview" ? "-preview.mp4" : kind === "poster" ? ".jpg" : ".mp4"}`;
