# Grape product direction

1. Open to a gentle time-of-day greeting and a dated, source-attributed briefing. Reserve “breaking” for verified urgent events, with a visible timestamp and a way to inspect coverage. Never generate a claim without a traceable source.
2. Follow a topic or unfolding story and receive short, cited updates across publishers. Distinguish a topic, an event, and an article; do not treat headline similarity as proof that two reports corroborate one another.
3. Select publishers. Filter candidate articles using explicit interests and locally learned triage choices, but leave users in control of sources and allow them to inspect why an item was suggested. Avoid reinforcing only one viewpoint.
4. One card at a time: left skips, up saves a concise summary, right saves the full-article link. Provide equivalent accessible buttons. Afterwards, read the queue sequentially, retaining publisher attribution.
5. Offline access to saved metadata and summaries, reliable refresh and clear errors; never lose a saved queue because of an update or a failed network request. In normal operation, no paywall bypass; only show full text where licensed or explicitly provided by an authorized source. The Provider debug mode exception below is not a supported regular-user reading feature.
6. Android first. Electron and hosted web later, sharing the design language and GitHub release feed. Desktop auto-update must be configured against signed releases and tested before being advertised; Android update delivery must likewise be explicitly designed and tested.

## Provider debug mode exception

Only in explicitly enabled Provider debug mode, experiments may use any scraping, paywall-bypass or ad-removal techniques and supporting technology to test reading articles from any publisher they can successfully scrape inside the app, without ads or paywalls. The mode must be off by default and isolated from normal reading and background activity.

Provider debug mode is **not officially endorsed by Grape or SeedWorks Lab**. It is intended only for checking experimental provider capabilities, **not for regular users or daily use**; entry points and the active mode must clearly state this. Android exposes it as a local Settings switch in the single Grape app. This development-policy exception does not grant legal authorization, publisher rights or redistribution rights, and does not waive other trust boundaries. See `AGENTS.md` for the governing safeguards.

## Decisions still needed

- Which publishers and feeds are licensed/allowed for excerpts, full-text use and AI processing? RSS access alone does not grant republishing rights.
- Which AI service, hosting/privacy model, languages and budget? Will users configure their own provider, or will SeedWorks operate one? Do not embed a provider secret in the client or run paid requests without consent.
- What counts as “critical” breaking news and how will it be corroborated, rate-limited and delivered? A polling client cannot promise real-time alerts while closed.
- Is the eventual web reader public or account-required? GitHub Pages is a static host; browser cross-origin RSS and secret-backed AI require a separately designed service.
