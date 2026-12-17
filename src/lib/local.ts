"use client";
import { useSyncExternalStore } from "react";
import type { Title } from "./site";

/** The lists of the visitor stay in this browser. No account and no server. */
export type Saved = Pick<Title, "id" | "name" | "cover" | "color" | "year"> & { time: number };
export type Watched = Saved & { episode: number; position: number };
type Lists = { saved: Record<number, Saved>; watched: Record<number, Watched> };

const KEY = "lists";
const MAX = 200;
const empty: Lists = { saved: {}, watched: {} };
let cache: { text: string | null; lists: Lists } = { text: null, lists: empty };
const listeners = new Set<() => void>();

function read(): Lists {
  let text: string | null = null;
  try { text = localStorage.getItem(KEY); } catch { return empty; }
  if (text !== cache.text) {
    try { cache = { text, lists: { ...empty, ...JSON.parse(text ?? "{}") } }; } catch { cache = { text, lists: empty }; }
  }
  return cache.lists;
}

function write(change: (lists: Lists) => Lists) {
  const lists = change(read());
  for (const name of ["saved", "watched"] as const) { // keep the newest
    const items = Object.values(lists[name]).sort((a, b) => b.time - a.time);
    if (items.length > MAX) lists[name] = Object.fromEntries(items.slice(0, MAX).map((item) => [item.id, item])) as never;
  }
  try { localStorage.setItem(KEY, JSON.stringify(lists)); } catch { /* the browser is full or blocks storage */ }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const other = (event: StorageEvent) => { if (event.key === KEY) listener(); }; // a different tab
  window.addEventListener("storage", other);
  return () => { listeners.delete(listener); window.removeEventListener("storage", other); };
}

export const useLists = () => useSyncExternalStore(subscribe, read, () => empty);

const short = (title: Title) => ({ id: title.id, name: title.name, cover: title.cover, color: title.color, year: title.year });

export function toggleSaved(title: Title) {
  write((lists) => {
    const saved = { ...lists.saved };
    if (saved[title.id]) delete saved[title.id];
    else saved[title.id] = { ...short(title), time: Date.now() };
    return { ...lists, saved };
  });
}

export function saveProgress(title: Title, episode: number, position: number) {
  write((lists) => ({
    ...lists, watched: { ...lists.watched, [title.id]: { ...short(title), episode, position, time: Date.now() } },
  }));
}

export const progressOf = (id: number) => read().watched[id];
