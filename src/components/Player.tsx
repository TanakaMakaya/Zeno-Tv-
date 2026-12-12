"use client";

import Hls from "hls.js";
import { useEffect, useRef, useState } from "react";
import type { Channel } from "@/lib/types";

const LOAD_TIMEOUT = 15_000;

export default function Player({ channel }: { channel: Channel }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<"loading" | "playing" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);
  const stream = channel.streams[index];

  function choose(i: number) {
    setStatus("loading");
    setIndex(i);
    setAttempt((n) => n + 1);
  }

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let hls: Hls | null = null;
    let done = false;
    let recovered = false;

    // Move on to the next source; give up after the last one.
    const fail = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (index + 1 < channel.streams.length) {
        setStatus("loading");
        setIndex(index + 1);
      } else {
        setStatus("failed");
      }
    };
    const ready = () => {
      clearTimeout(timer);
      setStatus("playing");
      video.play().catch(() => {}); // autoplay blocked: the user can press play
    };
    const timer = setTimeout(fail, LOAD_TIMEOUT);

    video.addEventListener("loadeddata", ready);
    video.addEventListener("error", fail);

    const isHls = stream.url.includes(".m3u8");
    if (isHls && Hls.isSupported()) {
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (!data.fatal) return;
        if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) {
          recovered = true;
          hls?.recoverMediaError();
        } else {
          fail();
        }
      });
      hls.loadSource(stream.url);
      hls.attachMedia(video);
    } else {
      video.src = stream.url; // Safari plays HLS natively
    }

    return () => {
      done = true;
      clearTimeout(timer);
      video.removeEventListener("loadeddata", ready);
      video.removeEventListener("error", fail);
      hls?.destroy();
      video.removeAttribute("src");
      video.load();
    };
  }, [channel, index, attempt, stream.url]);

  return (
    <section className="player glass">
      <div className="screen">
        <video ref={videoRef} controls playsInline />
        {status !== "playing" && (
          <div className="overlay" role="status">
            {status === "loading" ? (
              <p>
                Loading source {index + 1} of {channel.streams.length}…
              </p>
            ) : (
              <>
                <p>
                  This channel won&apos;t play in the browser. It may be offline, region-locked or
                  blocking web players.
                </p>
                <button onClick={() => choose(0)}>Try again</button>
              </>
            )}
          </div>
        )}
      </div>

      <h2>{channel.name}</h2>
      <div className="sources">
        {channel.streams.map((s, i) => (
          <button key={s.url + i} aria-pressed={i === index} onClick={() => choose(i)}>
            Source {i + 1}
            {s.quality && ` · ${s.quality}`}
            {s.label && ` · ${s.label}`}
          </button>
        ))}
      </div>
      <p className="hint">
        Stream address (open it in VLC if the browser can&apos;t play it):
        <br />
        <code>{stream.url}</code>
      </p>
    </section>
  );
}
