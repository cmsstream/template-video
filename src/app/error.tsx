"use client";
import { words } from "@/lib/text";

export default function Failed() {
  const language = typeof document === "undefined" ? "en" : document.documentElement.lang;
  const t = words[language as keyof typeof words] ?? words.en;
  return (
    <div className="stack start">
      <h1>{t.broke}</h1>
      <button className="button" onClick={() => location.reload()}>{t.retry}</button>
    </div>
  );
}
