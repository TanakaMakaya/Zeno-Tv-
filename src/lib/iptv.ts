import type { Channel, Filters, Stream } from "./types";

// Server-only: joins the iptv-org JSON files into one channel list.
const BASE = process.env.IPTV_API_BASE ?? "https://iptv-org.github.io/api";
const TTL = 60 * 60 * 1000; // refresh hourly

type ApiChannel = {
  id: string;
  name: string;
  country: string;
  categories: string[];
  is_nsfw: boolean;
  closed: string | null;
};
type ApiStream = {
  channel: string | null;
  url: string;
  referrer: string | null;
  user_agent: string | null;
  quality: string | null;
  labels?: string[];
  label?: string | null;
};
type ApiLogo = { channel: string; feed: string | null; in_use: boolean; url: string };
type Data = { channels: Channel[]; filters: Filters };

async function get<T>(file: string): Promise<T> {
  // These files are too big for Next's fetch cache, so we cache the result in memory instead.
  const res = await fetch(`${BASE}/${file}.json`, {
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`${file}.json returned ${res.status}`);
  return res.json();
}

/** Higher is better: playable in a browser first, then resolution. */
function score(s: Stream) {
  return (
    (s.needsHeaders ? 0 : 100_000) +
    (s.url.startsWith("https:") ? 50_000 : 0) +
    (parseInt(s.quality ?? "", 10) || 0)
  );
}

async function load(): Promise<Data> {
  const [channels, streams, logos, categories, countries, blocklist] = await Promise.all([
    get<ApiChannel[]>("channels"),
    get<ApiStream[]>("streams"),
    get<ApiLogo[]>("logos"),
    get<{ id: string; name: string }[]>("categories"),
    get<{ code: string; name: string }[]>("countries"),
    get<{ channel: string }[]>("blocklist"),
  ]);

  const blocked = new Set(blocklist.map((b) => b.channel));

  const streamsBy = new Map<string, Stream[]>();
  for (const s of streams) {
    if (!s.channel) continue;
    const list = streamsBy.get(s.channel) ?? [];
    list.push({
      url: s.url,
      quality: s.quality,
      label: s.labels?.join(", ") || s.label || null,
      needsHeaders: Boolean(s.referrer || s.user_agent),
    });
    streamsBy.set(s.channel, list);
  }

  // Prefer a channel-wide logo that is marked as in use.
  const logoBy = new Map<string, { url: string; rank: number }>();
  for (const l of logos) {
    const rank = (l.in_use ? 2 : 0) + (l.feed ? 0 : 1);
    if (rank > (logoBy.get(l.channel)?.rank ?? -1)) logoBy.set(l.channel, { url: l.url, rank });
  }

  const result: Channel[] = [];
  for (const c of channels) {
    const list = streamsBy.get(c.id);
    if (!list || c.is_nsfw || c.closed || blocked.has(c.id) || c.categories.includes("xxx")) continue;
    result.push({
      id: c.id,
      name: c.name,
      country: c.country,
      categories: c.categories,
      logo: logoBy.get(c.id)?.url ?? null,
      streams: list.sort((a, b) => score(b) - score(a)),
    });
  }
  result.sort((a, b) => a.name.localeCompare(b.name));

  // Only offer filters that lead to at least one channel.
  const usedCountries = new Set(result.map((c) => c.country));
  const usedCategories = new Set(result.flatMap((c) => c.categories));

  return {
    channels: result,
    filters: {
      countries: countries
        .filter((c) => usedCountries.has(c.code))
        .map((c) => ({ id: c.code, name: c.name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      categories: categories
        .filter((c) => usedCategories.has(c.id))
        .map((c) => ({ id: c.id, name: c.name })),
    },
  };
}

let cache: { at: number; data: Promise<Data> } | null = null;

export function getData(): Promise<Data> {
  if (!cache || Date.now() - cache.at > TTL) {
    const data = load();
    cache = { at: Date.now(), data };
    // Don't keep a failed download around.
    data.catch(() => {
      cache = null;
    });
  }
  return cache.data;
}
