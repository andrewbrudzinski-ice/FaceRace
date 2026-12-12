# Daily Photo Finish — adding a backend

Today the whole game runs in the browser: the date seeds the race, and the page itself computes the
answer. That is fine for launch, but anyone who reads the page source can find the answer, and streaks /
stats only live on one device. A small server fixes both. The code is already split so you only replace
one object: `DailyAPI` in `index.html` (`getPuzzle`, `score`, `reveal`).

## What the server owns
1. **A secret seed per day.** Not derived from the date, so the answer can't be computed client-side.
   e.g. `seed = HMAC(SECRET, "2026-12-12")`, generated on first request that day (or by a cron job).
2. **The answer.** It never leaves the server while the game is in progress.

## Endpoints (3, mapping 1:1 to `DailyAPI`)
| Call | Request | Response |
|---|---|---|
| `getPuzzle` | `GET /api/daily` | `{ day, cast[N], theme, clue }` — **no order** |
| `score` | `POST /api/daily/guess` `{ day, ids[N], playerId }` | `{ fb: [2,1,0,…], guessesUsed, done, won }` |
| `reveal` | `GET /api/daily/reveal?day=N&playerId=…` | `{ order, descriptor }` — **only** if that player's game is over (solved or 6 guesses used) |

The server counts guesses per player and refuses a 7th guess or an early `reveal`. The race descriptor
(`buildRace(seed, …)` output) is what lets the client play the exact race, so it is only sent at reveal.
Because `buildRace` is deterministic, the server can run the same JS (Node/Workers) to produce it.

## Easiest hosting (free tier is enough)
- **Cloudflare Workers + KV/D1** — one small Worker file, no servers to manage. Best fit for 3 endpoints.
- Alternatives: Supabase (Postgres + edge functions), Firebase (Firestore + Cloud Functions), or any
  Node/Express box if you already have a server.

## Checklist when you add it
1. Keep `faceraces.com` static; point `DailyAPI` at `https://api.faceraces.com/...` (or `/api` via a route).
2. **Service worker:** make sure `sw.js` does *not* cache `/api/*` (network-only), and fall back to the local
   puzzle (or a "needs connection" message) when offline.
3. Player identity: start with an anonymous random `playerId` in localStorage; add sign-in later.
4. Rate-limit `/guess` per `playerId` + IP; validate `ids` are exactly the N cast ids.
5. Cron / lazy-create the next day's puzzle at midnight US Eastern time (the client already uses America/New_York, DST-aware, for the puzzle number and countdown).

## What it unlocks afterwards
- **Cheat-proof answers** (above).
- **Synced streaks & stats** across phone/laptop (store per `playerId`, later per account).
- **Global stats**: "Solved by 63% of players today", average guesses, a fastest-solvers board.
- **Friend leagues**: a short invite code; leaderboard of streaks and today's guess counts among friends.
- **Daily reminder** push/email ("Today's race is live") — needs a push subscription endpoint.
- **Archive / past puzzles** and special-event days, since puzzles are just rows in a table.
