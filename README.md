# GitHub Wrapped

Turns one year of your public GitHub activity into a deck of 17 story cards,
then lets you save any of them as a 1080×1920 image, film the whole deck as a
reel, or share a card straight to Stories.

It reads commits per repository, languages, streaks, the hour you ship, how late
you were willing to be, lines added and deleted, pull requests, the people who
worked beside you, stars, repositories you started, how long the coding history
stretches, and a persona derived from all of it. The soundtrack is generated in
the browser with the Web Audio API from a short original pattern, so there is no
licensed audio file to clear before you post.

Interface is available in English and Indonesian, picked from your browser
language and remembered in `localStorage`.

## Running it

```bash
npm install
npm run dev
```

Open http://localhost:3000. To see a full deck without touching GitHub at all:
http://localhost:3000/wrap?demo=1 — it runs the same 17 beats against an
example year.

## Reading a real year

Type a username, or paste a `github.com/<handle>` link, on `/wrap`. That is the
whole permission: every request is a public read, there is no sign-in, no token,
and nothing stored about the person being wrapped.

The one limit is GitHub's own: anonymous reads are 60 requests per hour for the
whole server, and a busy year wants more than that. When the meter runs out
mid-harvest the deck stops early and says which repositories were left unread
instead of printing a smaller number as if the year were quiet.

Hosting it yourself, you can lift the cap with a GitHub OAuth app so requests
carry a token. Create one at
`https://github.com/settings/applications/new` with callback URL
`http://localhost:3000/api/auth/github/callback`, then add a `.env.local`:

```
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
```

`GITHUB_OAUTH_SCOPE` defaults to `read:user`, which cannot read private
repositories — by design. `AUTH_REDIRECT_BASE` only matters behind a proxy or
tunnel, where the app cannot work out its own public origin.

Registering that app takes the account's own browser session, so a machine that
has never done it cannot get past it. For local work only, `GITHUB_TOKEN` with
any token that can read the account replaces the exchange: open
`/api/auth/github/dev` and the same sealed session cookie is written from the
server side. A production build answers 404, so this is not a way in.

Routes kept for that path: `/api/auth/github/start`, `/api/auth/github/callback`,
`/api/auth/github/dev`, `/api/auth/session`, and `/api/gh`, a proxy that only
accepts an allowlist of GitHub paths. No screen in the app sends anybody to the
OAuth routes; they exist for the self-hosted token.

## Notes on the numbers

Commits are counted per repository on its default branch and filtered by commit
author identity. Squashed merges, rebases, and commits pushed under a different
email land somewhere else than you might expect. The card says so when coverage
is partial rather than presenting an estimate as a fact.

## Build

```bash
npm run build
npm start
```

`npm run lint` runs ESLint over `src`.

Not affiliated with GitHub. GitHub is a trademark of its owners.
