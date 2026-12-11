"use client";
import type { ApiError } from "@/lib/job-view";
import { useMessages } from "@/lib/ui-language";

/** A friendly explanation of what went wrong, in the page's language, with the technical detail folded away. */
export function ErrorNote({ error }: { error: ApiError }) {
  const t = useMessages();
  const friendly = t.errors[error.code];

  return (
    <div role="alert" className="rounded-2xl border border-danger/40 bg-danger/10 p-4 text-sm">
      <p className="font-semibold text-ink">{friendly.title}</p>
      <p className="mt-1 text-ink/80">{friendly.body}</p>
      {error.code === "REFUSED" && error.detail && <p className="mt-2 text-ink">{error.detail}</p>}
      {error.detail && error.code !== "REFUSED" && (
        <details className="mt-2 text-xs text-muted">
          <summary className="cursor-pointer select-none">{t.details}</summary>
          <p className="mt-1 break-words font-mono">{error.detail}</p>
        </details>
      )}
    </div>
  );
}
