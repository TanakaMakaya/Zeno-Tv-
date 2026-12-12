"use client";

import { useEffect, useState } from "react";
import type { Channel, ChannelPage, Filters } from "@/lib/types";
import { useStored } from "@/lib/useStored";
import Player from "./Player";

type Props = {
  q: string;
  /** Locks the list to one category, as on the Sports page. */
  category?: string;
  initialCountry: string;
  initialChannel: Channel | null;
  onWatch: (channel: Channel) => void;
};

export default function Browser({ q, category: locked, initialCountry, initialChannel, onWatch }: Props) {
  const [filters, setFilters] = useState<Filters>({ countries: [], categories: [] });
  const [country, setCountry] = useState(initialCountry);
  const [chosenCategory, setCategory] = useState("");
  const category = locked ?? chosenCategory;
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [paging, setPaging] = useState({ q, page: 0 });
  // A new search starts again from the first page.
  const page = paging.q === q ? paging.page : 0;
  const setPage = (next: number) => setPaging({ q, page: next });
  const [result, setResult] = useState<(ChannelPage & { key: string }) | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [selected, setSelected] = useState<Channel | null>(initialChannel);
  const [favorites, setFavorites] = useStored<string>("favorites");
  const toggle = (id: string) =>
    setFavorites((list) => (list.includes(id) ? list.filter((f) => f !== id) : [...list, id]));
  const watch = (channel: Channel) => {
    setSelected(channel);
    onWatch(channel);
  };

  const params = new URLSearchParams({ q, country, category, page: String(page) });
  if (onlyFavorites) params.set("ids", favorites.join(","));
  const query = params.toString();

  useEffect(() => {
    fetch("/api/filters")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setFilters)
      .catch(() => {}); // the channel request reports the problem
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/channels?${query}`, { signal: controller.signal });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error);
        setResult({ ...body, key: query });
        setError(null);
      } catch (e) {
        if (!controller.signal.aborted) setError({ key: query, message: (e as Error).message });
      }
    }, 250); // debounce typing
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const failed = error?.key === query;
  const loading = result?.key !== query && !failed;
  const pages = result ? Math.ceil(result.total / 60) : 0;

  // Any filter change goes back to the first page.
  const change = <T,>(set: (v: T) => void) => (value: T) => {
    set(value);
    setPage(0);
  };

  return (
    <div className="live">
      <div className="glass list">
        <select aria-label="Country" value={country} onChange={(e) => change(setCountry)(e.target.value)}>
          <option value="">All countries</option>
          {!filters.countries.some((c) => c.id === country) && country && (
            <option value={country}>{country}</option>
          )}
          {filters.countries.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {!locked && (
        <select aria-label="Category" value={category} onChange={(e) => change(setCategory)(e.target.value)}>
          <option value="">All categories</option>
          {filters.categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        )}
        <label>
          <input
            type="checkbox"
            checked={onlyFavorites}
            onChange={(e) => change(setOnlyFavorites)(e.target.checked)}
          />{" "}
          Favorites only
        </label>

        <p className="hint" role="status">
          {failed ? error.message : loading ? "Loading…" : `${result?.total ?? 0} channel${result?.total === 1 ? "" : "s"}`}
        </p>

        <ul>
          {result?.channels.map((c) => (
            <li key={c.id} className={selected?.id === c.id ? "active" : ""}>
              <button className="channel" onClick={() => watch(c)}>
                {/* Logos come from many hosts, so next/image isn't practical here. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.logo ? <img src={c.logo} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <span className="nologo" />}
                <span>{c.name}</span>
              </button>
              <button
                className="star"
                aria-label={`Favorite ${c.name}`}
                aria-pressed={favorites.includes(c.id)}
                onClick={() => toggle(c.id)}
              >
                {favorites.includes(c.id) ? "★" : "☆"}
              </button>
            </li>
          ))}
        </ul>

        {pages > 1 && (
          <nav>
            <button disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
            <span>{page + 1} / {pages}</span>
            <button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </nav>
        )}
      </div>

      {selected ? (
        <Player key={selected.id} channel={selected} />
      ) : (
        <section className="player glass empty">Pick a channel to start watching.</section>
      )}
    </div>
  );
}
