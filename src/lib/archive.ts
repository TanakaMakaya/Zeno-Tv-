import type { Movie } from "./movies";

// Server-only: finds a playable copy of a film on the Internet Archive.
const BASE = process.env.ARCHIVE_BASE ?? "https://archive.org";
const MIN_SECONDS = 35 * 60; // skips trailers and clips

export type Source = { video: string; poster: string };
type Doc = { identifier: string; title?: string; year?: string | number };
type File = { name: string; format?: string; length?: string; private?: string };

async function get<T>(path: string): Promise<T> {
  const res = await fetch(BASE + path, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Internet Archive returned ${res.status}`);
  return res.json();
}

const plain = (s: string) => s.toLowerCase().replace(/^the\s+/, "").replace(/[^a-z0-9]/g, "");

/** Accepts "5763.2" or "1:36:03". */
const seconds = (length = "") => length.split(":").reduce((total, part) => total * 60 + Number(part), 0);

async function find(movie: Movie): Promise<Source | null> {
  const query = new URLSearchParams({
    q: `title:("${movie.title}") AND mediatype:movies AND collection:(feature_films OR silent_films)`,
    rows: "15",
    output: "json",
  });
  for (const field of ["identifier", "title", "year"]) query.append("fl[]", field);
  query.append("sort[]", "downloads desc");

  const { response } = await get<{ response: { docs: Doc[] } }>(`/advancedsearch.php?${query}`);
  const candidates = response.docs.filter(
    (d) =>
      plain(d.title ?? "").startsWith(plain(movie.title)) &&
      !/trailer|colori[sz]ed/i.test(`${d.identifier} ${d.title}`) &&
      (!d.year || Math.abs(Number(d.year) - movie.year) <= 1),
  );

  for (const { identifier } of candidates.slice(0, 5)) {
    const { files = [] } = await get<{ files?: File[] }>(`/metadata/${encodeURIComponent(identifier)}`);
    const videos = files.filter(
      (f) => f.name.toLowerCase().endsWith(".mp4") && f.private !== "true" && seconds(f.length) >= MIN_SECONDS,
    );
    const file = videos.find((f) => f.format?.startsWith("h.264")) ?? videos[0];
    if (file) {
      const path = file.name.split("/").map(encodeURIComponent).join("/");
      return {
        video: `${BASE}/download/${encodeURIComponent(identifier)}/${path}`,
        poster: `${BASE}/services/img/${encodeURIComponent(identifier)}`,
      };
    }
  }
  return null;
}

const cache = new Map<string, Promise<Source | null>>();

export function getSource(movie: Movie) {
  let source = cache.get(movie.slug);
  if (!source) {
    source = find(movie);
    cache.set(movie.slug, source);
    source.catch(() => cache.delete(movie.slug));
  }
  return source;
}
