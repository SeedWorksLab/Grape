# Grape

<img src="assets/grape-logo.jpg" alt="Grape logo" width="160">

An Android-first news reader from [SeedWorks Lab](https://seedworkslab.de/apps/grape/). Grape brings a quiet morning check-in to your day: choose trusted publishers, catch up on headlines, follow stories, decide what to keep, then read your queue without noise.

> **Grape · SeedWorks Lab.** Find official releases on the [Grape page](https://seedworkslab.de/apps/grape/). Desktop and hosted web are planned; automatic installation, verified breaking-news alerts and AI-generated briefings are not available. Never install an APK from an unofficial mirror.

## Features

- An editorial, paper-inspired interface with light and dark Material 3 themes.
- A one-time welcome with language selection and optional Seed login, followed by
  an interactive, local-only practice tour. Replay it in Settings → Quick tour.
  Skipping or finishing is remembered on this device; practice never changes
  publishers or saved articles.
- Choose from a searchable catalog of RSS feeds from Austria, Germany, the UK, the US and Hungary, or add your own HTTPS RSS feed and publisher domain. Built-in sources start off: no publisher is contacted until selected. Adding a custom feed selects and contacts it. Coverage is not a guarantee of completeness or real-time delivery; feeds can change or stop working.
- Triage headlines into **skip**, **save a short feed excerpt**, or **save the publisher link**. The short text is a publisher-supplied feed description, **not an AI summary**.
- A locally stored reading queue with source attribution and an external link to the publisher. Authorized Global Voices feed articles can be read as a clean text-only edition in Grape, including offline. Author, original link and CC BY 3.0 attribution remain visible. Other publishers and rights-exception articles retain an excerpt/link fallback; no subscription bypass. See [reader permissions and limits](docs/article-reader.md).
- An official GitHub release feed, optional startup update checks and a manual
  “Check now” action. On Android, “Download & install” uses a system download
  notification and opens Android’s confirmation screen. No silent installation.
  The new native flow builds and has automated policy tests; end-to-end device
  acceptance is still pending.
- Release notes are read from marked published GitHub releases, cached offline,
  and shown only up to the installed version. The update-discovery links can
  still show newer versions; these are not presented as installed changes.
- Local SQLite stores source choices and queue decisions. No account is required.
  Optional Seed account login and cloud sync can back up preferences, followed
  topics and the reading queue to the Seed cloud or your own Supabase project.
  No tracking, Android cloud backup or embedded secret credentials. Without a
  successful cloud sync, device or app-data loss will lose local-only data.
- Custom feeds are stored locally and can be removed without removing already saved queue items. Publisher-supplied excerpts remain attributed to the feed; adding a feed does not grant full-text or AI-processing rights.
- Settings opens with a Seed account row, showing your fetched username and profile picture when signed in with sync enabled. Stacked rows open Today, Following, Sources, App language, Updates & releases and About Grape. Today contains weather controls; Following manages topics; About includes version/build details and the official release link. Longer explanations are available under Details rather than filling each screen. English, German and Hungarian change only Grape's controls and messages; headlines, feed excerpts and publisher articles are never translated.

## Today: weather, headlines and following

- Today leads with unread publisher headlines, prioritizing recent reported
  publication times and variety across selected publishers. “Why these
  headlines?” explains the selection; this is not an importance ranking,
  corroboration or a generated briefing.
- Settings → Today offers opt-in Open-Meteo weather for a manually selected city
  or region. Grape never requests device location. Explicit city searches contact
  Open-Meteo’s geocoding API; selecting a result permits forecasts using that
  city’s coordinates. Requests also expose your IP address to Open-Meteo;
  its request logs may be retained for up to 90 days. Turning weather off stops
  weather requests and cancels in-flight requests.
- The compact forecast shows 08:00, 12:00 and 16:00 snapshots in the selected
  city’s timezone: Celsius, rain in mm, snowfall in cm when applicable, and relative
  humidity. A circular refresh icon sits at the top right; Open-Meteo/CC BY 4.0
  attribution is available in Settings → Today → Details.
  Current-day cached forecasts remain visible offline; old-day and other-city
  forecasts are hidden. Forecasts refresh while the app is active (at most hourly
  automatically, also on city/date changes); there is no background weather task.
- Open-Meteo’s free API is **non-commercial only**, with rate limits; forecast
  data requires CC BY 4.0 attribution. Before any commercial/advertising-supported
  distribution, review [their current terms](https://open-meteo.com/en/terms)
  and design an appropriate paid access path. No API secret is embedded.
- Tap the Following heading on Today, or open Settings → Following, to add,
  edit or remove topics. The homescreen shows matched coverage only, without
  topic-management forms or controls. Following a headline from Discover opens
  the settings form with that headline as a starting point.
  Edit its core terms, alternative
  names/phrases and excluded phrases locally. Matching ignores case and accents,
  respects word boundaries, boosts exact phrases and title matches, and weights
  uncommon terms. Multiple core terms must overlap (at least two and 60% for
  longer queries); a deliberate one-term topic matches that term. An alternative
  phrase may match independently; an exclusion always blocks a match.
- Following scans only locally cached titles and publisher feed excerpts from
  enabled RSS sources. It does not fetch extra publishers, translate, download an
  AI model, generate updates, or verify that reports describe the same event.
  “Possible related coverage” shows the matching terms and preserves attribution
  and publisher links. The five most recent matches are shown per story;
  the count covers all matches in the current cache, not all historical coverage.
  Existing coverage can match immediately, not only articles published since
  following. Unfollowing never changes the reading queue.

## Run locally

Requires Node.js 22.13+ (including the test suite's built-in SQLite driver), JDK 21 and the Android SDK for native builds, and a current Expo toolchain. Set `JAVA_HOME` to the JDK 21 installation before `npm run android`.

```sh
npm ci --legacy-peer-deps
npm run start
npm run android
npm run typecheck
npm test -- --runInBand
```

`npm run web` is for interface development only: publisher RSS endpoints may reject browser requests because of CORS. Electron and a hosted web app are planned, not released. The supplied logo and derived icons live in `assets/`.

### Experimental Provider debug APK

Normal builds are unchanged. `GRAPE_PROVIDER_DEBUG=1` enables a separately
identified, experimental Android app with explicit, on-demand article-page text
extraction and ad/overlay removal. This is not officially endorsed by Grape or
SeedWorks Lab and is not intended for regular users or daily use. It cannot
recover subscription text withheld by a publisher's server. See the
[build instructions, limitations and acceptance checks](docs/provider-debug.md).

## Seed account and cloud sync

See [the cloud setup and safety contract](docs/cloud-sync.md). Configure the
official project's publishable key using `.env.example` in the build environment,
or enter a custom HTTPS Supabase project and publishable key in Settings → Seed
account. Only login is available; account creation stays outside Grape.

The backend migration is prepared in the sibling **Supabase** repository:
`supabase/migrations/20261130120000_grape_sync.sql`. Review and deploy it there,
and expose `grape` in the hosted project's API schemas. Nothing has been pushed
or made live. Real Auth/PostgREST and Android/two-device acceptance checks remain
necessary after deployment; SQL fixtures use disposable PostgreSQL, not a live
Supabase service.

## Android update delivery

Startup checks are off by default. Enabling “Check for updates” permits a GitHub
request at app startup; “Check now” checks explicitly, including ignored versions.
Only newer stable releases with an APK on the official SeedWorksLab/Grape
repository are offered. Users can defer or ignore a version. No APK downloads
until the user selects “Download & install”.

The local `modules/grape-update` Expo module uses Android DownloadManager for
notification progress. If Android requires permission to install unknown apps,
Grape opens that setting; return and retry. Before opening the installer, Grape
requires its exact package ID, a higher Android version code, a version name
matching the release and the same nonempty set of signing certificates as the
installed app. Certificate rotation is intentionally not supported. Android
performs the final APK verification and asks for installation approval.
Downloads are limited to 300 MiB and ten minutes. Failures do not change the
database. Android-only installation requires a native build, not Expo Go or web.

Before shipping the installer, verify permission denial/retry, download
notification and failure behavior, wrong-package/signature/downgrade rejection,
installer confirmation/cancellation and queue preservation on a connected device.
Keep a stable **private production signing key**: a shared debug key is not a
production trust anchor. The module compares against the currently installed
certificate; it cannot establish trust for the first install.

## Release workflow

Write `release-plans/<version>` and prompt the agent with that path. It implements
and verifies tasks in order, then writes `release-notes/<version>.md`. Review and
commit the work before running `npm run release -- <version> --github --agent-notes`.
The central SeedWorks `seed` CLI must be on PATH. `--github` creates a draft;
publication remains a user action. See `release-plans/README.md`.

The workflow builds universal `grape-<version>.apk`, smaller per-architecture
APKs, plus a separately identified `grape-<version>-debug.apk` for Provider debug
checks. The updater prefers a compatible architecture with universal fallback;
see [package sizes and device acceptance](docs/package-size.md). The distributed debug APK
embeds its JavaScript and runs without Metro; it is never offered by normal Grape's updater. See
[Provider debug build details](docs/provider-debug.md).
Expo's default release build uses the debug
keystore; review signing before distribution, keep a stable private signing key
for production upgrades, and never commit that key. The release workflow does not
install updates or add desktop/hosted builds. Android update installation is
user-confirmed and still requires the device acceptance checks above.

## Roadmap and trust boundaries

Next: richer story following, multi-source event clustering, freshness indicators and genuinely verified breaking-news updates; opt-in AI summaries with citations and explicit uncertainty; a richer sequential reading mode; an Electron build with signed GitHub Release updates; and a separate GitHub Pages deployment. Neither a feed excerpt nor a single publisher's headline should be presented as independently corroborated fact. AI will need a chosen provider, consent/data policy and rights-aware input before it can ship. Read [PRODUCT.md](PRODUCT.md) for the intended flow and unresolved decisions.

Licensed under [AGPL-3.0](LICENSE).
