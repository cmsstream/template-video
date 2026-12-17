"use client";
import { useEffect, useRef, useState } from "react";
import type { Stream } from "@/lib/site";
import type { Words } from "@/lib/text";
import { api, useCookie } from "./visitor";

type Props = { t: Words; streams: Stream[]; title: number; episode: number };

export function Player({ t, streams, title, episode }: Props) {
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const user = useCookie("user");
  const stream = streams[index];
  const isVideo = stream?.format === "hls" || stream?.format === "mp4";

  useEffect(() => {
    const player = video.current;
    if (!player || !isVideo) return;
    if (stream.format === "mp4") {
      player.src = stream.url;
      return () => { player.removeAttribute("src"); player.load(); };
    }
    let stop = () => {};
    let gone = false;
    import("hls.js").then(({ default: Hls }) => {
      if (gone) return;
      if (!Hls.isSupported()) { // iPhone plays HLS without help
        if (player.canPlayType("application/vnd.apple.mpegurl")) player.src = stream.url;
        else setBroken(true);
        return;
      }
      const hls = new Hls({ capLevelToPlayerSize: true });
      hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) setBroken(true); });
      hls.loadSource(stream.url);
      hls.attachMedia(player);
      stop = () => hls.destroy();
    }).catch(() => setBroken(true));
    return () => { gone = true; stop(); };
  }, [stream, isVideo]);

  // Continue at the saved position, then save it each 15 seconds and at a pause.
  useEffect(() => {
    const player = video.current;
    if (!player || !user || !isVideo) return;
    let last = Date.now();
    const save = () => {
      last = Date.now();
      api(`history/${title}`, "PUT", { episode, position: Math.floor(player.currentTime) }).catch(() => {});
    };
    const tick = () => { if (Date.now() - last > 15_000) save(); };
    api(`titles/${title}/mine`).then((r) => (r.ok ? r.json() : null)).then((mine) => {
      if (mine?.episode !== episode || mine.position < 5 || player.currentTime > 5) return;
      const go = () => { if (!player.duration || mine.position < player.duration - 30) player.currentTime = mine.position; };
      if (player.readyState) go();
      else player.addEventListener("loadedmetadata", go, { once: true });
    }).catch(() => {});
    player.addEventListener("timeupdate", tick);
    player.addEventListener("pause", save);
    return () => { player.removeEventListener("timeupdate", tick); player.removeEventListener("pause", save); };
  }, [user, title, episode, isVideo]);

  if (!stream) return <div className="screen"><p>{t.noVideo}</p></div>;
  return (
    <>
      <div className="screen">
        {isVideo && (
          <video ref={video} controls playsInline preload="metadata" hidden={broken}
            onError={(event) => { if (event.currentTarget.getAttribute("src")) setBroken(true); }} />
        )}
        {isVideo && broken && <p role="alert">{t.broken}</p>}
        {stream.format === "embed" && (
          <iframe src={stream.url} title={`${t.episode} ${episode}`} allow="fullscreen; encrypted-media; picture-in-picture" allowFullScreen />
        )}
        {stream.format === "link" && <a className="button" href={stream.url} rel="noopener" target="_blank">{t.openService}</a>}
      </div>
      {stream.test && <p className="notice">{t.testVideo}</p>}
      {streams.length > 1 && (
        <label className="actions">{t.language}
          <select className="button quiet" value={index} onChange={(event) => { setBroken(false); setIndex(Number(event.target.value)); }}>
            {streams.map((item, i) => <option key={i} value={i}>{i + 1}: {item.language}</option>)}
          </select>
        </label>
      )}
    </>
  );
}
