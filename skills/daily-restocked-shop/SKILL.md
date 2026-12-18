---
name: daily-restocked-shop
description: Build a directory or shop that fills and refreshes itself — a crawler over free public sources, keyword-rule tagging, a ranking you can explain, a drop box where people submit items, daily collection on a spare computer, twice-weekly publishing, and incremental uploads to cheap static hosting. Use when making a catalogue, tracker, "shop" or review site for apps, games, gear, plugins or anything with a public listing and no paid APIs.
---

# A shop that restocks itself

The data half of a 3D or 2D catalogue. Patchbay (every iOS music app, shelved like a software shop) runs on this. The page code is covered by `browser-studio-threejs-webaudio`; this skill is the part that keeps the shelves true.

## The shape

```
sources → crawl → classify → build → publish
                     ↑
        drop box → screening (held for you)
```

Each stage is one small script that reads and writes plain JSON in `data/`, so any stage can run alone, be re-run, and be diffed in git.

| Stage | File | Does |
|---|---|---|
| crawl | `tools/crawl.mjs` | search, lookup, charts, developer pages, review feeds → `data/catalog.json` |
| enrich | `videos.mjs`, `press.mjs`, `platforms.mjs`, `fx.mjs` | videos, press mentions, extra facts, exchange rates |
| classify | `tools/classify.mjs` | rules decide what the item is and which shelf it goes on |
| build | `tools/build.mjs` | `site/data/shop.json`, one detail file per item, plain SEO pages, sitemap |
| publish | `tools/publish.sh` | upload only what changed |

## Rules that kept it healthy

- **Free sources only.** Official public endpoints, RSS feeds, search pages. No paid APIs and no scraping behind a login. If a source answers 403 or 429, drop it or slow down; do not work around it.
- **Be a polite client.** A gap between requests (~3 s), a request budget and a time limit per run (`--budget 450 --minutes 40`), backoff on 429, most-wanted first (most-rated). The first full crawl takes an hour or more; later runs only touch what changed.
- **Tag by keyword rules, not a model.** `classify.mjs` is regexes with names: `MAKE` (it is what we collect), `LISTEN` (it is not), `ROLES` (shelf), `SUB` (sub-shelf). Rules are free, explainable and fixable with one edit. Keep a `fix.mjs` for per-item overrides and a `--recheck-rejected` mode so a rule change can rescue earlier rejects.
- **Expect noise.** Companion apps for headphones, marketplaces, "listen to" apps all slip through. Read the rejects now and then and add a negative rule.
- **Rank with a reason you can say aloud.** Rated above unrated, established makers above first-timers — and give first-timers their own shelf (an "Indie Corner") so the ranking doesn't bury them.
- **Honest numbers.** Compare shares against the previous period, not raw totals: recent months look huge because of discovery bias. Say how many weeks of data a claim rests on.

## The drop box

People know items you don't. A form that takes **one identifier and nothing else** (an app id, a store link, a TestFlight link):

- hidden honeypot field, a minimum time-on-form, 5 per visitor per day, 300 per day, one drop per item;
- the PHP only appends a line to a private file; the daily run fetches it and **screens it** by asking the source itself and running your classifier;
- verdicts: `on` (published), `held` (waits for you: `node tools/drops.mjs held|approve|reject`), `no` (with a reason). A status page shows the sender which one.
- Anything unusual (betas, takedown requests) is always `held`. A notification tells you how many wait.
- Takedowns: when a maker asks, add them to a blocklist, rebuild, publish, and reply politely.
- Post drops to a private chat channel with a webhook; keep the URL in a git-ignored file and on the server in a folder the web cannot read.

## Rhythm: collect daily, publish twice a week

- **Daily collect** on a spare always-on computer (a Mac Mini): pull, fetch drops, screen, crawl, enrich, build, commit data, push. Nothing goes live.
- **Publish Tuesday and Friday**, so the shop changes on a schedule people can learn. In sale seasons, upload data daily so prices stay true.
- Keep a `notes.json` of release notes in the shopkeeper's voice; add a dated entry with every publish worth mentioning.
- Data is committed, so the history is the changelog and any machine can pick up.
- The scheduler must be installed by the owner (launchd/cron). Long jobs get their own time limit; a watcher that restarts a job kills it. Run anything that pushes or uploads from a scheduled job, not over a locked SSH session.

## Upload only what changed

Cheap hosting (SFTP, no SSH) has no rsync. Keep a **manifest** (`path<TAB>hash`) of what was last uploaded and send only changed files; a `prune` mode deletes files that left the build. Feed commands through stdin rather than `sftp -b`, which blocks the keychain prompt. If two machines upload, give each its own manifest. Page code goes up with `remote.sh code`; data with `remote.sh data`. Never let the machine with older data upload "everything".

Split big data so the page stays quick: a lean `shop.json` for the shelves, detail files bundled by hash (128 bundles of `b/N.json`) loaded on demand, and plain static HTML pages per item for search engines. Set `no-cache` for html, js and json in `.htaccess` when the host puts a cache in front.

## Money, if you want it

Ideas that fit a free shop: a small one-time purchase for sale alerts and your own lists (StoreKit non-consumable), and an anonymous counter for makers ("how many people opened my item this week") with daily hashed dedupe and no accounts. Say plainly in the privacy page what is counted.

## Steam games instead of apps

The pipeline is identical; only the sources and rules change.

- **Source**: the public Steam store pages and the official Web API. Check the current endpoints, key requirements and rate limits before you build, and read Steam's terms. Respect the same gap and budget rules. A wishlist or library import is the user's own data: ask for their public profile, never their password.
- **Classify** by tags and genres Steam already gives you (shelves: Co-op, Cozy, Roguelike, Deckbuilders, ...), plus keyword rules for what you want to exclude.
- **Track what changes**: price, discount, "on sale until", new reviews, release. A watcher that notes a sale on a saved game is the natural premium feature.
- **Shelves and boxes**: box art is the capsule image; draw it live on a canvas texture.

## Gotchas

- Run a crawl step with `|| echo failed` around it; one broken source must not stop the day.
- The daily job must not depend on a locked Keychain; give the Mini its own credentials.
- `data/.uploaded.tsv` belongs to the machine that uploads; never commit another machine's copy.
- Test the classifier with a handful of known items per shelf every time you edit a rule.

See `examples/daily.sh` (the daily run), `examples/drop.php` (the drop box) and `examples/classify.mjs` (the rule layout).
