import Link from "next/link";
import type { Words } from "@/lib/text";

const GROUP = 100;

export function Episodes({ t, id, total, current = 1 }: { t: Words; id: number; total: number; current?: number }) {
  const groups = Array.from({ length: Math.ceil(total / GROUP) }, (_, i) => [i * GROUP + 1, Math.min((i + 1) * GROUP, total)]);
  const list = (from: number, to: number) => (
    <ol className="numbers">
      {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
        <li key={n}>
          <Link href={`/watch/${id}/${n}`} prefetch={false} aria-label={`${t.episode} ${n}`} aria-current={n === current ? "page" : undefined}>{n}</Link>
        </li>
      ))}
    </ol>
  );
  return (
    <section>
      <h2>{t.episodes}</h2>
      {groups.length === 1 ? list(1, total) : groups.map(([from, to]) => (
        <details key={from} open={current >= from && current <= to}>
          <summary><bdi>{from}–{to}</bdi></summary>
          {list(from, to)}
        </details>
      ))}
    </section>
  );
}
