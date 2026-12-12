# Zeno TV

A personal TV app built with Next.js. It plays live channels listed by
[iptv-org](https://github.com/iptv-org/iptv) and older films from the
[Internet Archive](https://archive.org).

## Features

- **Home:** featured film, suggestions and sports channels
- **Movies:** public domain films with genre filters, resume and download
- **Sports:** live sports channels
- **All Channels:** A–Z list with search and filters by letter, country and category
- **Favorites:** channels you have starred
- **History:** what you watched recently
- Hide channels that don't work, and restore them later
- Tries the next source when a stream fails
- Works on desktop and mobile screens

## Getting started

You need [Node.js](https://nodejs.org) 20.9 or newer and an internet connection.
No API keys or accounts are needed.

```bash
git clone https://github.com/YOUR-USERNAME/zeno-tv.git
cd zeno-tv
npm install
npm run dev
```

Open http://localhost:3000. The first load downloads the channel data, so give it a few seconds.

For a production build:

```bash
npm run build
npm start
```

## Project structure

| Path | What it does |
| --- | --- |
| `src/app/api/` | Channel, filter and movie endpoints |
| `src/components/App.tsx` | Layout, tabs and home page |
| `src/components/Browser.tsx` | Channel list and filters |
| `src/components/Player.tsx` | Live stream player |
| `src/components/Movies.tsx` | Movie cards and player |
| `src/lib/iptv.ts` | Downloads and joins the channel data (cached for 1 hour) |
| `src/lib/movies.ts` | The list of films. Edit this to add more |
| `src/lib/archive.ts` | Finds a playable copy of each film |

## Troubleshooting

- **A channel won't play.** It may be offline, limited to certain countries or blocking web
  players. Try the stream address in VLC, or hide the channel.
- **A film says no playable copy was found.** The Internet Archive has no upload matching the
  app's checks.
- **No channels load.** Check your connection to `iptv-org.github.io`.
- **Streams starting with `http://` fail on a hosted site.** Browsers block them on HTTPS pages.

## Your data

Favorites, hidden channels and history are saved in your browser only. They don't sync between
devices.

## Legal

This project hosts no video. It plays links and files published by third parties, and being
listed doesn't mean a stream is licensed for your country or for rebroadcasting. The films are
chosen as public domain under US rules, which can differ elsewhere. Check your rights before
hosting the app publicly. This project is not affiliated with iptv-org or the Internet Archive.
