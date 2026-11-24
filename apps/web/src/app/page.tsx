import {
  PLATFORM_LABELS,
  PLATFORMS,
  VIDEO_DURATION_SECONDS,
} from "@shikoai/core";

export default function HomePage() {
  const { min, max } = VIDEO_DURATION_SECONDS;

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">ShikoAi</h1>
      <p className="text-lg text-neutral-600">
        Paste a product link. Get a {min}–{max} second promo video, vertical or square.
      </p>
      <ul className="flex flex-wrap gap-2" aria-label="Supported platforms">
        {PLATFORMS.map((platform) => (
          <li
            key={platform}
            className="rounded-full border border-neutral-300 px-3 py-1 text-sm"
          >
            {PLATFORM_LABELS[platform]}
          </li>
        ))}
      </ul>
      <p className="text-sm text-neutral-500">Coming soon.</p>
    </main>
  );
}
