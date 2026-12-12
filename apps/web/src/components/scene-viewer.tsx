"use client";
import Image from "next/image";
import { nextScene } from "@/lib/scene-viewer";
import { useMessages } from "@/lib/ui-language";
import { useModalDialog } from "@/lib/use-modal-dialog";
import { CloseButton } from "./close-button";

interface SceneViewerProps {
  urls: string[];
  /** The scene shown, or undefined when the viewer is closed. */
  index?: number;
  onIndex: (index: number) => void;
  onClose: () => void;
}

/** One scene still, big, in a modal: arrows (buttons or keys) go through the scenes, Escape or a click outside closes. */
export function SceneViewer({ urls, index, onIndex, onClose }: SceneViewerProps) {
  const t = useMessages();
  const dialog = useModalDialog(index !== undefined, onClose);
  const url = index === undefined ? undefined : urls[index];
  const step = (by: 1 | -1) => index !== undefined && onIndex(nextScene(index, urls.length, by));

  return (
    <dialog
      ref={dialog}
      aria-label={index === undefined ? undefined : t.progress.scene(index + 1, urls.length)}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") step(1);
        if (event.key === "ArrowLeft") step(-1);
      }}
      className="m-auto max-h-[94dvh] max-w-[94vw] overflow-visible bg-transparent p-0 text-ink backdrop:bg-deep/85 backdrop:backdrop-blur-md open:flex"
    >
      {index !== undefined && url && (
        <div className="player-in relative flex flex-col items-center gap-3 rounded-[28px] border border-white/10 bg-panel/95 p-3 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.95)] sm:p-4">
          <div className="relative aspect-[9/16] h-[min(74dvh,44rem)] overflow-hidden rounded-[20px] bg-black">
            <Image key={url} src={url} alt={t.progress.scene(index + 1, urls.length)} fill sizes="(max-width: 640px) 80vw, 400px" className="object-cover" />
          </div>
          <div className="flex w-full items-center justify-between gap-3 px-1">
            <StepButton label={t.progress.previousScene} direction={-1} onStep={step} disabled={urls.length < 2} />
            <p className="text-sm font-medium tabular-nums text-muted" aria-live="polite">
              {t.progress.scene(index + 1, urls.length)}
            </p>
            <StepButton label={t.progress.nextScene} direction={1} onStep={step} disabled={urls.length < 2} />
          </div>
          <CloseButton label={t.showcase.close} onClose={onClose} />
        </div>
      )}
    </dialog>
  );
}

function StepButton({ label, direction, onStep, disabled }: { label: string; direction: 1 | -1; onStep: (by: 1 | -1) => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onStep(direction)}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-30"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d={direction === 1 ? "M8 4.5l5.5 5.5L8 15.5" : "M12 4.5L6.5 10l5.5 5.5"} />
      </svg>
    </button>
  );
}
