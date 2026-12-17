"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toggleSaved, useLists } from "@/lib/local";
import type { Title } from "@/lib/site";
import type { Words } from "@/lib/text";
import { Shelf } from "./shelf";

const nothing = () => () => {};
const cookie = (name: string) => document.cookie.split("; ").some((part) => part === `${name}=1`);
const useCookie = (name: string) => useSyncExternalStore(nothing, () => cookie(name), () => false);

export function AgeGate({ t }: { t: Words }) {
  const known = useCookie("adult");
  const [open, setOpen] = useState(true);
  const button = useRef<HTMLButtonElement>(null);
  const shown = open && !known;
  useEffect(() => {
    if (!shown) return;
    const page = [...document.body.children].filter((part) => !part.classList.contains("gate"));
    page.forEach((part) => part.setAttribute("inert", ""));
    button.current?.focus();
    return () => page.forEach((part) => part.removeAttribute("inert"));
  }, [shown]);
  if (!shown) return null;
  function enter() {
    document.cookie = "adult=1; path=/; max-age=2592000; samesite=lax";
    setOpen(false);
  }
  return (
    <div className="gate" role="dialog" aria-modal="true" aria-labelledby="gate">
      <div>
        <h1 id="gate">{t.adultTitle}</h1>
        <p>{t.adultText}</p>
        <div className="actions">
          <button ref={button} className="button" onClick={enter}>{t.enter}</button>
          <a className="button quiet" href="https://www.google.com">{t.leave}</a>
        </div>
      </div>
    </div>
  );
}

/** Watch or continue, and save. The lists stay in this browser. */
export function TitleActions({ t, title }: { t: Words; title: Title }) {
  const lists = useLists();
  const watched = lists.watched[title.id];
  const saved = !!lists.saved[title.id];
  return (
    <div className="actions">
      <Link className="button" href={`/watch/${title.id}/${watched?.episode ?? 1}`} prefetch={false}>
        {watched ? `${t.continue} ${watched.episode}` : t.watch}
      </Link>
      <button className="button quiet" aria-pressed={saved} onClick={() => toggleSaved(title)}>
        {saved ? t.saved : t.save}
      </button>
    </div>
  );
}

export function MyList({ t, brand }: { t: Words; brand: string }) {
  const lists = useLists();
  const newest = <T extends { time: number }>(items: Record<number, T>) => Object.values(items).sort((a, b) => b.time - a.time);
  const parts = [
    { key: "watched", title: t.recent, empty: t.emptyRecent, items: newest(lists.watched) },
    { key: "saved", title: t.savedTitles, empty: t.emptySaved, items: newest(lists.saved) },
  ];
  return (
    <div className="body">
      <header className="stack">
        <h1>{t.account}</h1>
        <p className="soft">{t.localNote}</p>
      </header>
      {parts.map((part) => (
        <section key={part.key}>
          <h2>{part.title}</h2>
          {part.items.length ? <Shelf titles={part.items} brand={brand} /> : <p className="soft">{part.empty}</p>}
        </section>
      ))}
    </div>
  );
}

export function ReportForm({ t, title }: { t: Words; title: number | null }) {
  const [state, setState] = useState<"" | "busy" | "sent" | "bad" | "many">("");
  const [kind, setKind] = useState(title ? "broken" : "other");
  if (state === "sent") return <p className="notice" role="status">{t.sent}</p>;
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = { ...Object.fromEntries(new FormData(event.currentTarget)), title };
    setState("busy");
    const response = await fetch("/api/report", {
      method: "POST", body: JSON.stringify(data), headers: { "Content-Type": "application/json" },
    }).catch(() => null);
    setState(response?.ok ? "sent" : response?.status === 429 ? "many" : "bad");
  }
  return (
    <form className="form wide" method="post" onSubmit={send}>
      <h1>{t.report}</h1>
      <p>{t.reportHelp}</p>
      {(state === "bad" || state === "many") && (
        <p className="notice bad" role="alert">{state === "many" ? t.too_many_attempts : t.failed}</p>
      )}
      <label>{t.kind}
        <select name="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="broken">{t.broken}</option>
          <option value="complaint">{t.complaint}</option>
          <option value="other">{t.other}</option>
        </select>
      </label>
      {kind === "complaint" && (
        <label>{t.contactHelp}<input name="contact" type="email" autoComplete="email" maxLength={200} required /></label>
      )}
      <label>{t.message}<textarea name="message" rows={6} maxLength={2000} required /></label>
      <button className="button" disabled={state === "busy"}>{t.send}</button>
    </form>
  );
}

