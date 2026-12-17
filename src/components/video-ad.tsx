"use client";
import { VASTClient, VASTTracker } from "@dailymotion/vast-client";
import { useEffect, useRef, useState } from "react";
import type { Ad } from "@/lib/site";
import type { Words } from "@/lib/text";

/** A VAST video ad before the episode. Any problem: the episode starts. */
export function VideoAd({ t, ad, onDone }: { t: Words; ad: Ad; onDone: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const tracker = useRef<VASTTracker | null>(null);
  const [left, setLeft] = useState(ad.skip);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    let gone = false;
    const stop = setTimeout(() => done.current(), 15_000); // the ad did not load in time
    (async () => {
      const response = await new VASTClient().get(ad.url, { timeout: 8_000 });
      for (const item of response.ads) {
        for (const creative of item.creatives) {
          if (creative.type !== "linear") continue;
          const files = (creative as { mediaFiles: { fileURL: string; mimeType: string }[] }).mediaFiles;
          const file = files.find((f) => f.mimeType === "video/mp4" && f.fileURL?.startsWith("https://"));
          if (!file || gone || !video.current) continue;
          tracker.current = new VASTTracker(null, item, creative);
          tracker.current.on("clickthrough", (url: string) => window.open(url, "_blank", "noopener"));
          video.current.src = file.fileURL;
          await video.current.play().catch(() => {});
          clearTimeout(stop);
          return;
        }
      }
      throw new Error("no usable video");
    })().catch(() => { tracker.current?.error({ ERRORCODE: 400 }); done.current(); });
    return () => { gone = true; clearTimeout(stop); };
  }, [ad]);

  const time = () => {
    const player = video.current;
    if (!player || !tracker.current) return;
    if (player.currentTime > 0) tracker.current.trackImpression();
    tracker.current.setProgress(player.currentTime);
    setLeft(Math.max(0, Math.ceil(ad.skip - player.currentTime)));
  };

  return (
    <div className="video-ad">
      <video ref={video} playsInline muted={false} onTimeUpdate={time}
        onClick={() => tracker.current?.click()}
        onEnded={() => { tracker.current?.complete(); onDone(); }}
        onError={() => { tracker.current?.error({ ERRORCODE: 405 }); onDone(); }} />
      <span className="video-ad-label">{t.ad}</span>
      <button className="button" disabled={left > 0} onClick={() => { tracker.current?.skip(); onDone(); }}>
        {left > 0 ? `${t.skipIn} ${left}` : t.skipAd}
      </button>
    </div>
  );
}
