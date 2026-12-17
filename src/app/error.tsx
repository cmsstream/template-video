"use client";
import { wordsFor } from "@/lib/text";

export default function Failed() {
  const language = typeof document === "undefined" ? "en" : document.documentElement.lang;
  const t = wordsFor(language);
  return (
    <div className="stack start">
      <h1>{t.broke}</h1>
      <button className="button" onClick={() => location.reload()}>{t.retry}</button>
    </div>
  );
}
