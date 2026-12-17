import Link from "next/link";
import { label } from "@/lib/color";
import type { Title } from "@/lib/site";

type Card = Pick<Title, "id" | "name" | "cover" | "color" | "year">;

export const Cover = ({ title, first = false }: { title: Card; first?: boolean }) =>
  title.cover ? (
    <img className="cover" src={title.cover} alt="" width={230} height={320} loading={first ? "eager" : "lazy"} />
  ) : (
    <div className="cover" />
  );

type ShelfProps = { titles: Card[]; brand: string; link?: (id: number) => string };
export const Shelf = ({ titles, brand, link = (id) => `/title/${id}` }: ShelfProps) => (
  <ul className="shelf">
    {titles.map((title) => (
      <li key={title.id}>
        <Link href={link(title.id)} prefetch={false} style={label(title.color, brand)}>
          <Cover title={title} />
          <strong dir="auto">{title.name}</strong>
          <span>{title.year ?? ""}</span>
        </Link>
      </li>
    ))}
  </ul>
);

type PagesProps = { page: number; more: boolean; path: string; next: string; previous: string };
export const Pages = ({ page, more, path, next, previous }: PagesProps) => (
  <nav className="pages">
    {page > 1 && <Link className="button quiet" href={`${path}page=${page - 1}`} prefetch={false}>{previous}</Link>}
    {more && page < 100 && <Link className="button quiet" href={`${path}page=${page + 1}`} prefetch={false}>{next}</Link>}
  </nav>
);
