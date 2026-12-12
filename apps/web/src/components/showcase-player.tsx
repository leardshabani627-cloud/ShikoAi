"use client";
import { showcaseFile, type ShowcaseVideo } from "@/lib/showcase";
import { useMessages } from "@/lib/ui-language";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { CloseButton } from "./close-button";

interface ShowcasePlayerProps {
  video?: ShowcaseVideo;
  onClose: () => void;
  onUse: (prompt: string) => void;
}

/**
 * The full showcase video with sound, in a modal dialog (focus stays inside, Escape and a click outside close it),
 * with the prompt it was made from and a button that puts that prompt in the box.
 */
export function ShowcasePlayer({ video, onClose, onUse }: ShowcasePlayerProps) {
  const t = useMessages();
  const dialog = useModalDialog(video !== undefined, onClose);

  return (
    <dialog
      ref={dialog}
      aria-label={video?.title}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className="m-auto max-h-[94dvh] max-w-[94vw] overflow-visible bg-transparent p-0 text-ink backdrop:bg-deep/85 backdrop:backdrop-blur-md open:flex"
    >
      {video && (
        <div className="player-in relative flex flex-col gap-3 rounded-[28px] max-sm:max-h-[94dvh] max-sm:overflow-y-auto border border-white/10 bg-panel/95 p-3 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95)] sm:flex-row sm:items-end sm:gap-6 sm:p-4">
          <video
            key={video.id}
            src={showcaseFile(video, "video")}
            poster={showcaseFile(video, "poster")}
            autoPlay
            controls
            playsInline
            className="mx-auto aspect-[9/16] h-[min(56dvh,40rem)] shrink-0 rounded-[20px] bg-black object-cover sm:h-[min(84dvh,44rem)]"
          />
          <PlayerDetails video={video} onUse={() => onUse(video.prompt)} />
          <CloseButton label={t.showcase.close} onClose={onClose} />
        </div>
      )}
    </dialog>
  );
}

function PlayerDetails({ video, onUse }: { video: ShowcaseVideo; onUse: () => void }) {
  const t = useMessages();
  return (
    <div className="flex w-full flex-col gap-3 px-1 pb-1 sm:w-72 sm:gap-4">
      <div>
        <p className="text-xs font-medium tabular-nums text-muted">{video.seconds} s · 1080×1920</p>
        <h3 className="mt-1.5 text-lg font-semibold leading-snug text-white">{video.title}</h3>
      </div>
      <figure className="rounded-2xl border border-line bg-raise p-3.5">
        <figcaption className="text-xs font-medium text-muted">{t.showcase.prompt}</figcaption>
        <blockquote className="mt-1 text-sm leading-relaxed text-ink/90">“{video.prompt}”</blockquote>
      </figure>
      <button
        type="button"
        onClick={onUse}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[linear-gradient(135deg,#5b8def,#8b7cf6)] px-5 font-semibold text-white shadow-[0_12px_30px_-12px_rgb(139_124_246/0.8)] transition hover:brightness-110 active:scale-[0.99]"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-current">
          <path d="M10 1.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5Z" />
        </svg>
        {t.showcase.useIt}
      </button>
    </div>
  );
}
