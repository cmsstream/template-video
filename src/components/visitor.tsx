"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Title } from "@/lib/site";
import type { Words } from "@/lib/text";
import { Shelf } from "./shelf";

export const api = (path: string, method = "GET", data?: object) =>
  fetch(`/api/user/${path}`, {
    method,
    ...(data && { body: JSON.stringify(data), headers: { "Content-Type": "application/json" } }),
  });

// Public pages are the same for all visitors. The browser adds what is personal.
const nothing = () => () => {};
const cookie = (name: string) => document.cookie.split("; ").some((part) => part === `${name}=1`);
export const useCookie = (name: string) => useSyncExternalStore(nothing, () => cookie(name), () => false);

export function AccountLink({ t }: { t: Words }) {
  const user = useCookie("user");
  return <Link href={user ? "/me" : "/login"} prefetch={false}>{user ? t.account : t.login}</Link>;
}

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

export function AccountForm({ t, kind }: { t: Words; kind: "login" | "register" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await api(kind, "POST", data);
      if (response.ok) return location.assign("/me");
      const { detail } = await response.json();
      setError(typeof detail === "string" && detail in t ? t[detail as keyof Words] : t.failed);
    } catch {
      setError(t.failed);
    }
    setBusy(false);
  }
  const create = kind === "register";
  return (
    <form className="form" method="post" onSubmit={send}>
      <h1>{t[kind]}</h1>
      {error && <p className="notice bad" role="alert">{error}</p>}
      <label>{t.username}
        <input name="username" autoComplete="username" required minLength={3} maxLength={30} autoCapitalize="none" />
        {create && <small>{t.usernameHelp}</small>}
      </label>
      <label>{t.password}
        <input name="password" type="password" autoComplete={create ? "new-password" : "current-password"} required minLength={8} maxLength={200} />
        {create && <small>{t.passwordHelp}</small>}
      </label>
      <button className="button" disabled={busy}>{t[kind]}</button>
      <p>{create ? t.haveAccount : t.noAccount} <Link href={create ? "/login" : "/register"} prefetch={false}>{create ? t.login : t.register}</Link></p>
    </form>
  );
}

type Mine = { favorite: boolean; score: number | null; episode: number | null };

/** Save, rating and "continue" on the page of a title. */
export function TitleActions({ t, id }: { t: Words; id: number }) {
  const user = useCookie("user");
  const [mine, setMine] = useState<Mine | null>(null);
  const [votes, setVotes] = useState<{ score: number | null; votes: number } | null>(null);
  const [changes, setChanges] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    api(`titles/${id}/rating`).then((r) => (r.ok ? r.json() : null)).then(setVotes).catch(() => {});
  }, [id, changes]);
  useEffect(() => {
    if (user) api(`titles/${id}/mine`).then((r) => (r.ok ? r.json() : null)).then(setMine).catch(() => {});
  }, [id, user]);
  async function change(path: string, method: string, next: Partial<Mine>, data?: object) {
    const response = await api(path, method, data).catch(() => null);
    setError(!response?.ok);
    if (!response?.ok) return;
    setMine((old) => old && { ...old, ...next });
    setChanges((n) => n + 1);
  }
  return (
    <div className="stack">
      <div className="actions">
        <Link className="button" href={`/watch/${id}/${mine?.episode ?? 1}`} prefetch={false}>
          {mine?.episode ? `${t.continue} ${mine.episode}` : t.watch}
        </Link>
        {mine && (
          <button className="button quiet" onClick={() => change(`favorites/${id}`, mine.favorite ? "DELETE" : "PUT", { favorite: !mine.favorite })}>
            {mine.favorite ? t.saved : t.save}
          </button>
        )}
        {votes && <p>{votes.votes ? `${t.rating}: ${votes.score}/10 (${votes.votes} ${t.votes})` : t.noVotes}</p>}
      </div>
      {error && <p className="notice bad" role="alert">{t.failed}</p>}
      {mine && (
        <fieldset className="stars">
          <legend>{t.yourRating}</legend>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((score) => (
            <button key={score} aria-pressed={mine.score === score} onClick={() => change(`ratings/${id}`, "PUT", { score }, { score })}>{score}</button>
          ))}
        </fieldset>
      )}
      {!user && <p className="soft"><Link href="/login" prefetch={false}>{t.loginFirst}</Link></p>}
    </div>
  );
}

export function MyList({ t, brand }: { t: Words; brand: string }) {
  const [data, setData] = useState<{ name: string; recent: Title[]; saved: Title[] } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    (async () => {
      const response = await fetch("/me/data");
      if (response.status === 401) {
        await api("logout", "POST");
        return location.assign("/login");
      }
      if (!response.ok) throw new Error();
      setData(await response.json());
    })().catch(() => setError(true));
  }, []);
  if (error) return <p className="notice bad" role="alert">{t.failed}</p>;
  const lists = data ? ([["recent", t.recent, t.emptyRecent], ["saved", t.savedTitles, t.emptySaved]] as const) : [];
  return (
    <div className="body" aria-busy={!data}>
      <div className="actions">
        <h1>{data?.name ?? t.account}</h1>
        <button className="button quiet" onClick={() => api("logout", "POST").then(() => location.assign("/"))}>{t.logout}</button>
      </div>
      {lists.map(([key, title, empty]) => (
        <section key={key}>
          <h2>{title}</h2>
          {data?.[key].length ? <Shelf titles={data[key]} brand={brand} /> : <p className="soft">{empty}</p>}
        </section>
      ))}
    </div>
  );
}

export function ReportForm({ t, title }: { t: Words; title: number | null }) {
  const [state, setState] = useState<"" | "busy" | "sent" | "bad">("");
  const [kind, setKind] = useState(title ? "broken" : "other");
  if (state === "sent") return <p className="notice" role="status">{t.sent}</p>;
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = { ...Object.fromEntries(new FormData(event.currentTarget)), title };
    setState("busy");
    const response = await api("reports", "POST", data).catch(() => null);
    setState(response?.ok ? "sent" : "bad");
  }
  return (
    <form className="form wide" method="post" onSubmit={send}>
      <h1>{t.report}</h1>
      <p>{t.reportHelp}</p>
      {state === "bad" && <p className="notice bad" role="alert">{t.failed}</p>}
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
