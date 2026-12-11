// The videos made in this browser, newest first, so they can be found again in the rail. No account: localStorage only.
import { z } from "zod";

export const MyVideoSchema = z.object({
  jobId: z.uuid(),
  prompt: z.string(),
  seconds: z.number(),
  createdAt: z.iso.datetime(),
  title: z.string().optional(),
  status: z.enum(["making", "done", "failed"]),
});
export type MyVideo = z.infer<typeof MyVideoSchema>;
export type MyVideoStatus = MyVideo["status"];

/** The rail keeps this many; older ones drop off. */
export const MY_VIDEOS_MAX = 30;

/** The saved list; anything unreadable is dropped rather than breaking the page. */
export function parseMyVideos(raw: string | null): MyVideo[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      const video = MyVideoSchema.safeParse(item);
      return video.success ? [video.data] : [];
    });
  } catch {
    return [];
  }
}

/** The list with this video first (replacing an older entry for the same job), capped. */
export function withVideo(list: readonly MyVideo[], video: MyVideo): MyVideo[] {
  return [video, ...list.filter((item) => item.jobId !== video.jobId)].slice(0, MY_VIDEOS_MAX);
}

/** The list with one video's title or status changed; the same list when nothing changes. */
export function patchVideo(list: readonly MyVideo[], jobId: string, patch: Partial<Pick<MyVideo, "title" | "status">>): readonly MyVideo[] {
  const item = list.find((video) => video.jobId === jobId);
  if (!item || Object.entries(patch).every(([key, value]) => item[key as keyof MyVideo] === value)) return list;
  return list.map((video) => (video.jobId === jobId ? { ...video, ...patch } : video));
}

export const withoutVideo = (list: readonly MyVideo[], jobId: string): MyVideo[] => list.filter((video) => video.jobId !== jobId);

/** The newest video, if it was still being made when last seen: the page opens it again on return. */
export function resumable(list: readonly MyVideo[]): MyVideo | undefined {
  const latest = list[0];
  return latest?.status === "making" ? latest : undefined;
}
