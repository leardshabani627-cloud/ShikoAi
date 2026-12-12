/** The round white × in the corner of a modal (the showcase player, the scene viewer). */
export function CloseButton({ label, onClose }: { label: string; onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      className="absolute right-5 top-5 z-10 grid size-10 place-items-center rounded-full bg-white text-night shadow-lg transition hover:scale-105 sm:-right-3 sm:-top-3"
    >
      <svg aria-hidden viewBox="0 0 20 20" className="size-4 fill-none stroke-current" strokeWidth={2.2} strokeLinecap="round">
        <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" />
      </svg>
    </button>
  );
}
