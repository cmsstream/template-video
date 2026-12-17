"use client";
import { useEffect, useRef, useState } from "react";
import { progressOf, saveProgress } from "@/lib/local";
import type { Ad, Stream, Title } from "@/lib/site";
import { allowed, useAds } from "./ads";
import { VideoAd } from "./video-ad";
import type { Words } from "@/lib/text";

type Props = { t: Words; streams: Stream[]; title: Title; episode: number; ads?: Ad[] };

export function Player({ t, streams, title, episode, ads }: Props) {
  const videoAds = useAds(ads, ["video_start"]);
  const [adDone, setAdDone] = useState(false);
  const [adToShow, setAdToShow] = useState<Ad | null | undefined>(undefined);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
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

  // The episode goes into "Continue to watch" now. The position is saved each 15 seconds and at a pause.
  useEffect(() => {
    const old = progressOf(title.id);
    saveProgress(title, episode, old?.episode === episode ? old.position : 0);
    const player = video.current;
    if (!player || !isVideo) return;
    let last = Date.now();
    const save = () => { last = Date.now(); saveProgress(title, episode, Math.floor(player.currentTime)); };
    const tick = () => { if (Date.now() - last > 15_000) save(); };
    if (old?.episode === episode && old.position > 5) {
      const go = () => { if (!player.duration || old.position < player.duration - 30) player.currentTime = old.position; };
      if (player.readyState) go();
      else player.addEventListener("loadedmetadata", go, { once: true });
    }
    player.addEventListener("timeupdate", tick);
    player.addEventListener("pause", save);
    return () => { player.removeEventListener("timeupdate", tick); player.removeEventListener("pause", save); };
  }, [title, episode, isVideo]);

  // One video ad before the episode, if the limits of the visitor permit it.
  useEffect(() => {
    if (adToShow !== undefined || !videoAds.length) return;
    setAdToShow(videoAds.find((ad) => allowed(ad)) ?? null);
  }, [videoAds, adToShow]);

  if (!stream) return <div className="screen"><p>{t.noVideo}</p></div>;
  if (isVideo && adToShow && !adDone) {
    return <div className="screen"><VideoAd t={t} ad={adToShow} onDone={() => setAdDone(true)} /></div>;
  }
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
