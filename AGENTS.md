# Grape development notes

Read `PRODUCT.md` and `README.md` before implementing a feature. This is an Android-first Expo/React Native app; Electron and hosted web are planned, not shipped. Use TypeScript strict mode, Expo Router, React Native Paper and a local SQLite cache. Keep network adapters separate from UI and persistence. Include tests for parsing, recommendation, source validation and queue logic.

## Trust boundaries

- Publisher RSS is untrusted input. Fetch only configured HTTPS feed endpoints, limit size and duration, reject DTD/entities, and allow article links only to that source's registered publisher domains. Treat timestamps and text as claims from the feed. Never use an HTML WebView to render feed content.
- A feed excerpt is **not** an AI summary. Do not describe a single report as corroborated or urgent. Preserve source attribution, publication time when present and an inspectable publisher link.
- Outside Provider debug mode, do not scrape behind paywalls or republish full text without rights. The narrowly scoped exception below applies only to Provider debug mode. AI summaries, multi-source clustering and breaking-news alerts require a separate rights, privacy, verification and consent design before they ship.
- Database writes must be transactional and additive; offline/cache failures must not erase queue items. Add numbered migrations rather than changing a shipped migration.
- Never embed API credentials or telemetry. If a remote AI provider or hosted reader is added, get explicit decisions about backend, storage, cost and access control first.
- Release information comes only from the official SeedWorksLab/Grape GitHub repository. Do not advertise automatic updates until an installer/update path and signature verification are implemented and tested.

## Provider debug mode

- Provider debug mode may experiment with any scraping, paywall-bypass and ad-removal techniques, and any technology needed to test reading articles from any publisher it can successfully scrape inside the app, without ads or paywalls.
- This permission applies **only** inside explicitly enabled Provider debug mode. Keep it disabled by default and isolated from normal reading, background fetching and regular-user workflows; it must never become an automatic fallback outside that mode.
- Provider debug mode is an experimental feature-checking facility, **not officially endorsed by Grape or SeedWorks Lab**, and is **not intended for regular users or daily use**. Any entry point and the active mode must clearly communicate these limitations before use.
- This is a repository development-policy exception, not a claim of publisher permission, legal authorization or an exemption from applicable law. It does not authorize redistribution of scraped full text or remove privacy, credential, network-input, attribution or data-integrity safeguards. Any additional technology must remain scoped to this mode; changes to other trust boundaries require an explicit design decision.
- Document experimental capabilities separately from supported reader features. Do not advertise them as an officially supported way to obtain free publisher content. Adding this policy does not itself implement or enable the mode.

## Versioned release plans

When the prompt names `release-plans/<version>`, read that file in full and
implement tasks strictly in written order (a task may span multiple lines).
Test and verify each task before starting the next. Stop on ambiguity, failures
or unavailable required device checks; record progress, commands and results in
the plan without rewriting requirements. Only after all tasks and repository
checks pass, write `release-notes/<version>.md` with user-facing, verified changes.
Use paragraphs, `###` headings and `-` bullets, without an outer Release Notes
heading or HTML markers. Never add hardcoded What's New entries. Do not bump
versions, run release scripts, commit, tag, push or publish unless separately
asked. See `release-plans/README.md` for the shared contract.

## Safe verification

Run `npm run typecheck`, `npm run lint`, `npm test -- --runInBand`, and `npx expo export --platform web`. Web bundling does not prove browser RSS works; CORS can block feeds. Android must be tested on a connected device/emulator separately. **Never wipe, reset, uninstall other SeedWorks apps or clear an existing emulator's data.** Only commit when explicitly asked.
