import type { Channel } from "./types";

export type Watched =
  | { kind: "movie"; id: string; time: number; duration: number }
  | { kind: "channel"; id: string; channel: Channel };

export const addToHistory = (item: Watched) => (list: Watched[]) =>
  [item, ...list.filter((w) => w.kind !== item.kind || w.id !== item.id)].slice(0, 20);
