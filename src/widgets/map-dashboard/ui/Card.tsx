// One of the frosted cards along the bottom of the wide-screen map: as wide
// as its content, with its last part (a status strip, the dark card) at the
// bottom when its neighbour is taller.
export function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="glass flex w-max flex-col gap-3 rounded-3xl px-[18px] py-4">
      {children}
    </section>
  );
}

// A coloured dot, a name and a count (the reference's stat list).
export function StatRow({
  color,
  label,
  count,
  muted = false,
}: {
  color: string;
  label: React.ReactNode;
  count: number;
  muted?: boolean;
}) {
  return (
    <li
      className={
        muted ? "flex items-center gap-2 text-muted-foreground" : "flex items-center gap-2"
      }
    >
      <i aria-hidden className="size-[9px] shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0 truncate">{label}</span>
      <b className="ml-auto pl-8 tabular-nums">{count}</b>
    </li>
  );
}
