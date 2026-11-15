# Grape

<img src="assets/grape-logo.jpg" alt="Grape logo" width="160">

An Android-first news reader from [SeedWorks](https://seedworkslab.github.io/apps/grape/). Grape is being built for a quiet morning check-in: choose trusted publishers, catch up on headlines, decide what to keep, then read your queue without noise.

> **Early development.** There is no published APK, desktop build, hosted web app, automatic updater, breaking-news alert, or AI-generated briefing yet. The [Grape page](https://seedworkslab.github.io/apps/grape/) shows GitHub releases when they exist. Never install an APK from an unofficial mirror.

## First slice

- An editorial, paper-inspired interface with light and dark Material 3 themes.
- Choose from a searchable catalog of RSS feeds from Austria, Germany, the UK, the US and Hungary, or add your own HTTPS RSS feed and publisher domain. Built-in sources start off: no publisher is contacted until selected. Adding a custom feed selects and contacts it. Coverage is not a guarantee of completeness or real-time delivery; feeds can change or stop working.
- Triage headlines into **skip**, **save a short feed excerpt**, or **save the publisher link**. The short text is a publisher-supplied feed description, **not an AI summary**.
- A locally stored reading queue with source attribution and an external link to the publisher. Full articles remain at the publisher; Grape does not bypass subscriptions or copy their content.
- An in-app update feed linking to official GitHub releases; it does not install updates automatically.
- Local SQLite stores source choices and queue decisions. No account, tracking, Android cloud backup, or embedded API credentials. There is no export/restore flow yet: device or app-data loss will lose the queue.
- Custom feeds are stored locally and can be removed without removing already saved queue items. Publisher-supplied excerpts remain attributed to the feed; adding a feed does not grant full-text or AI-processing rights.
- Settings contains Sources, App language and About Grape (version/build details and official release link). English, German and Hungarian change only Grape's controls and messages; headlines, feed excerpts and publisher articles are never translated. The language choice is stored locally.

## Run locally

Requires Node.js 22+, JDK 21 and the Android SDK for native builds, and a current Expo toolchain. Set `JAVA_HOME` to the JDK 21 installation before `npm run android`.

```sh
npm install
npm run start
npm run android
npm run typecheck
npm test -- --runInBand
```

`npm run web` is for interface development only: publisher RSS endpoints may reject browser requests because of CORS. Electron and a hosted web app are planned, not released. The supplied logo and derived icons live in `assets/`.

## Roadmap and trust boundaries

Next: user-followed stories, multi-source event clustering, freshness indicators and genuinely verified breaking-news updates; opt-in AI summaries with citations and explicit uncertainty; a richer sequential reading mode; an Electron build with signed GitHub Release updates; and a separate GitHub Pages deployment. Neither a feed excerpt nor a single publisher's headline should be presented as independently corroborated fact. AI will need a chosen provider, consent/data policy and rights-aware input before it can ship. Read [PRODUCT.md](PRODUCT.md) for the intended flow and unresolved decisions.

Licensed under [AGPL-3.0](LICENSE).
