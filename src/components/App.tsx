"use client";

/* eslint-disable @next/next/no-img-element -- images come from many hosts */
import { useEffect, useState } from "react";
import { addToHistory, type Watched } from "@/lib/history";
import { MOVIES, type Movie } from "@/lib/movies";
import type { Channel } from "@/lib/types";
import { useStored } from "@/lib/useStored";
import Browser from "./Browser";
import { hide, MovieCard, MoviePlayer, poster } from "./Movies";

const TABS = ["Home", "Movies", "Sports", "Live TV", "History"] as const;
type Tab = (typeof TABS)[number];
const GENRES = ["All", ...new Set(MOVIES.map((m) => m.genre))];

/** South African sports channels first, topped up from everywhere else. */
function useSports() {
  const [channels, setChannels] = useState<Channel[]>([]);
  useEffect(() => {
    const load = (country: string) =>
      fetch(`/api/channels?category=sports&country=${country}`)
        .then((r) => (r.ok ? r.json() : { channels: [] }))
        .then((b) => b.channels as Channel[]);
    Promise.all([load("ZA"), load("")])
      .then(([local, all]) => {
        const unique = new Map([...local, ...all].map((c) => [c.id, c]));
        setChannels([...unique.values()].slice(0, 8));
      })
      .catch(() => {});
  }, []);
  return channels;
}

function Logo({ channel }: { channel: Channel }) {
  return channel.logo ? (
    <img src={channel.logo} alt="" loading="lazy" referrerPolicy="no-referrer" onError={hide} />
  ) : (
    <span className="nologo" />
  );
}

export default function App() {
  const [tab, setTab] = useState<Tab>("Home");
  const [q, setQ] = useState("");
  const [genre, setGenre] = useState("All");
  const [movie, setMovie] = useState<Movie | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [history, setHistory] = useStored<Watched>("history");
  const sports = useSports();

  function go(next: Tab) {
    setTab(next);
    setMovie(null);
    setChannel(null);
    setQ("");
  }
  function openChannel(c: Channel) {
    go(c.categories.includes("sports") ? "Sports" : "Live TV");
    setChannel(c);
    watched(c);
  }
  const watched = (c: Channel) => setHistory(addToHistory({ kind: "channel", id: c.id, channel: c }));

  function search(value: string) {
    setQ(value);
    setMovie(null);
    if (tab === "Home" || tab === "History") setTab("Movies");
  }

  const featured = MOVIES[0];
  const films = MOVIES.filter(
    (m) => (genre === "All" || m.genre === genre) && m.title.toLowerCase().includes(q.trim().toLowerCase()),
  );

  const recent = history.flatMap((w) => {
    if (w.kind === "channel") {
      return [{ key: `c-${w.id}`, title: w.channel.name, note: "Live channel", image: <Logo channel={w.channel} />, open: () => openChannel(w.channel) }];
    }
    const found = MOVIES.find((m) => m.slug === w.id);
    if (!found) return [];
    const left = Math.max(0, Math.round((w.duration - w.time) / 60)) || 0;
    return [{ key: `m-${w.id}`, title: found.title, note: `${left} min left`, image: <img src={poster(found)} alt="" onError={hide} />, open: () => setMovie(found) }];
  });

  const rows = (items: typeof recent) => (
    <ul className="rows">
      {items.map((item) => (
        <li key={item.key}>
          <button onClick={item.open}>
            {item.image}
            <span>
              <strong>{item.title}</strong>
              <small>{item.note}</small>
            </span>
            <span className="round" aria-hidden>▶</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="shell">
      <aside>
        <div className="brand">Zeno<span>TV</span></div>
        <input
          className="pill"
          type="search"
          value={q}
          onChange={(e) => search(e.target.value)}
          placeholder={tab === "Sports" || tab === "Live TV" ? "Search channels" : "Search movies"}
          aria-label="Search"
        />
        <div className="glass panel">
          <h3>⚽ Live sports</h3>
          {sports.slice(0, 3).map((c) => (
            <button key={c.id} className="tile" onClick={() => openChannel(c)}>
              <Logo channel={c} />
              <span>{c.name}</span>
              <span className="round" aria-hidden>▶</span>
            </button>
          ))}
          {!sports.length && <p className="hint">No sports channels loaded yet.</p>}
        </div>
        <div className="glass panel">
          <h3>Continue watching</h3>
          {recent.length ? rows(recent.slice(0, 3)) : <p className="hint">What you play shows up here.</p>}
        </div>
      </aside>

      <main>
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => go(t)}>
              {t}
            </button>
          ))}
        </nav>

        {movie ? (
          <MoviePlayer key={movie.slug} movie={movie} onClose={() => setMovie(null)} />
        ) : tab === "Sports" || tab === "Live TV" ? (
          <Browser
            key={`${tab}-${channel?.id ?? ""}`}
            q={q}
            category={tab === "Sports" ? "sports" : undefined}
            initialCountry={tab === "Sports" || channel ? "" : "ZA"}
            initialChannel={channel}
            onWatch={watched}
          />
        ) : tab === "History" ? (
          <section className="player glass">
            <h2>History</h2>
            {recent.length ? rows(recent) : <p>Nothing watched yet.</p>}
            {recent.length > 0 && <button className="pill" onClick={() => setHistory(() => [])}>Clear history</button>}
          </section>
        ) : tab === "Movies" ? (
          <>
            <div className="genres">
              {GENRES.map((g) => (
                <button key={g} className="chip" aria-pressed={g === genre} onClick={() => setGenre(g)}>{g}</button>
              ))}
            </div>
            <div className="grid">
              {films.map((m) => <MovieCard key={m.slug} movie={m} onPlay={setMovie} />)}
            </div>
            {!films.length && <p>No movies match.</p>}
          </>
        ) : (
          <>
            <section className="hero">
              <img className="backdrop" src={poster(featured)} alt="" onError={hide} />
              <div className="hero-text">
                <span className="chip">🔥 Featured</span>
                <span className="chip">{featured.genre}</span>
                <h1>{featured.title}</h1>
                <p>{featured.blurb}</p>
                <button className="pill solid" onClick={() => setMovie(featured)}>▶ Watch</button>
              </div>
            </section>
            <header className="row-head">
              <h2>You might like</h2>
              <button className="chip" onClick={() => go("Movies")}>See all</button>
            </header>
            <div className="grid">
              {MOVIES.slice(1, 5).map((m) => <MovieCard key={m.slug} movie={m} onPlay={setMovie} />)}
            </div>
            <header className="row-head">
              <h2>Sports channels</h2>
              <button className="chip" onClick={() => go("Sports")}>See all</button>
            </header>
            <div className="grid sports">
              {sports.map((c) => (
                <button key={c.id} className="tile glass" onClick={() => openChannel(c)}>
                  <Logo channel={c} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
