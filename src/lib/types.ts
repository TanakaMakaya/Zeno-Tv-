export type Stream = {
  url: string;
  quality: string | null;
  label: string | null;
  /** The stream expects a custom Referer or User-Agent, which browsers can't send. */
  needsHeaders: boolean;
};

export type Channel = {
  id: string;
  name: string;
  country: string;
  categories: string[];
  logo: string | null;
  streams: Stream[];
};

export type Option = { id: string; name: string };
export type Filters = { countries: Option[]; categories: Option[] };
export type ChannelPage = { total: number; channels: Channel[] };
