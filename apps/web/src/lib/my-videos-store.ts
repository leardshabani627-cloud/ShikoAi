"use client";
// The "Your videos" list in localStorage, as a store React can follow (also across tabs).
import { useSyncExternalStore } from "react";
import { parseMyVideos, patchVideo, withoutVideo, withVideo, type MyVideo } from "./my-videos";

const STORAGE_KEY = "shikoai.videos";
const NONE: readonly MyVideo[] = [];
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: readonly MyVideo[] } = { raw: null, list: NONE };

function read(): readonly MyVideo[] {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw !== cache.raw) cache = { raw, list: parseMyVideos(raw) };
  return cache.list;
}

function write(list: readonly MyVideo[]): void {
  if (list === read()) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => event.key === STORAGE_KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const useMyVideos = (): readonly MyVideo[] => useSyncExternalStore(subscribe, read, () => NONE);
export const readMyVideos = (): readonly MyVideo[] => read();
export const saveMyVideo = (video: MyVideo): void => write(withVideo(read(), video));
export const updateMyVideo = (jobId: string, patch: Partial<Pick<MyVideo, "title" | "status">>): void => write(patchVideo(read(), jobId, patch));
export const removeMyVideo = (jobId: string): void => write(withoutVideo(read(), jobId));
