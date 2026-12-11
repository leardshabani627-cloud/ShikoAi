/** A front page section heading: heavy uppercase, centred, in the hero's gradient. */
export function SectionTitle({ id, children }: { id?: string; children: string }) {
  return (
    <h2
      id={id}
      className="bg-[linear-gradient(180deg,#ffffff_30%,#b9c2dc)] bg-clip-text pt-1 text-center text-[clamp(1.9rem,5vw,3.25rem)] font-black uppercase leading-[1.05] tracking-[-0.03em] text-transparent [text-wrap:balance]"
    >
      {children}
    </h2>
  );
}
