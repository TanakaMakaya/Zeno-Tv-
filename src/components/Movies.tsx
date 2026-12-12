"use client";

/* eslint-disable @next/next/no-img-element -- posters are redirects to the Internet Archive */
import { useEffect, useRef, useState } from "react";
import type { Source } from "@/lib/archive";
import { addToHistory, type Watched } from "@/lib/history";
import type { Movie } from "@/lib/movies";
import { useStored } from "@/lib/useStored";

export const poster = (movie: { slug: string }) => `/api/movies/${movie.slug}/poster`;

/** Hides a missing image so the card's gradient shows instead. */
export const hide = (e: React.SyntheticEvent<HTMLImageElement>) => (e.currentTarget.style.opacity = "0");

export function MovieCard({ movie, onPlay }: { movie: Movie; onPlay: (m: Movie) => void }) {
  return (
    <button className="card" onClick={() => onPlay(movie)}>
      <img src={poster(movie)} alt="" loading="lazy" onError={hide} />
      <span className="card-text">
        <span className="chip">{movie.genre}</span>
        <strong>{movie.title}</strong>
        <small>{movie.blurb}</small>
      </span>
      <span className="round" aria-hidden>▶</span>
    </button>
  );
}

export function MoviePlayer({ movie, onClose }: { movie: Movie; onClose: () => void }) {
  const [source, setSource] = useState<Source | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useStored<Watched>("history");
  const saved = history.find((w) => w.kind === "movie" && w.id === movie.slug);
  const lastSaved = useRef(0);

  useEffect(() => {
    fetch(`/api/movies/${movie.slug}`)
      .then(async (res) => {
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        setSource(body);
      })
      .catch((e) => setError(e.message));
  }, [movie.slug]);

  function save(video: HTMLVideoElement) {
    lastSaved.current = video.currentTime;
    setHistory(
      addToHistory({ kind: "movie", id: movie.slug, time: video.currentTime, duration: video.duration }),
    );
  }

  return (
    <section className="player glass">
      <button className="pill" onClick={onClose}>← Back</button>
      <div className="screen">
        {source && !error ? (
          <video
            src={source.video}
            controls
            autoPlay
            playsInline
            onLoadedMetadata={(e) => {
              const video = e.currentTarget;
              // Resume, unless the film was nearly finished.
              if (saved?.kind === "movie" && saved.time < video.duration - 60) video.currentTime = saved.time;
              save(video);
            }}
            onTimeUpdate={(e) => {
              if (Math.abs(e.currentTarget.currentTime - lastSaved.current) > 5) save(e.currentTarget);
            }}
            onPause={(e) => save(e.currentTarget)}
            onError={() => setError("This copy would not play.")}
          />
        ) : (
          <div className="overlay" role="status">{error || "Finding a copy…"}</div>
        )}
      </div>
      <h2>{movie.title} ({movie.year})</h2>
      <p>{movie.blurb}</p>
      {source && (
        <a className="pill" href={source.video} target="_blank" rel="noreferrer">
          ⤓ Download
        </a>
      )}
    </section>
  );
}
