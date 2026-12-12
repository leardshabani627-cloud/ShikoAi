/** The scene after (step 1) or before (step -1) this one; past the last comes the first again. */
export function nextScene(index: number, count: number, step: 1 | -1): number {
  return (index + step + count) % count;
}

/** The scene the viewer shows: none when nothing is picked or there are no stills, else the pick, kept in range. */
export function shownScene(picked: number | undefined, count: number): number | undefined {
  if (picked === undefined || count === 0) return undefined;
  return Math.min(picked, count - 1);
}
