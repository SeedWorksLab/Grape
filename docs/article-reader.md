# Authorized article reader

Grape reads full text only through a reviewed source adapter. A custom RSS feed,
an accessible web page or `content:encoded` alone does not grant republication
rights. No article-page scraper, subscription bypass, remote reader service or
HTML WebView is used in normal builds. A separate, compilation-flagged
[Provider debug build](provider-debug.md) has experimental page extraction;
it does not change this authorized-reader policy for normal Grape.

## Global Voices

Reviewed on 2026-11-30:

- Feed: https://globalvoices.org/feed/
- Permission: https://globalvoices.org/about/global-voices-attribution-policy/
- Licence: https://creativecommons.org/licenses/by/3.0/

The publisher permits redistribution and adaptation of its own stories under
CC BY 3.0 unless otherwise stated. The reader credits the publisher and feed
author at the top, links the original story and licence, and discloses the
text-only formatting changes. Author/translator credits in the feed text remain.
Images, audio, video and embeds are not loaded or copied, since third-party media
may have different rights. Explicit republication/partnership or rights-exception
markers cause a conservative publisher-link fallback, not a guessed permission.
These checks are not a general-purpose copyright classifier; new publisher
adapters and exceptional content need their own review.

Global Voices starts disabled like all built-in sources. Selecting it fetches
its configured RSS endpoint only; refresh stores authorized feed text in a
separate local SQLite table, transactionally with article metadata. Saved text
works offline and survives deselecting a source. Missing/malformed bodies or
unlicensed sources retain metadata, excerpts and the original publisher link.
Large/missing full-text fields fall back without labelling excerpts as full text.

Article bodies are device-local and excluded from the existing cloud sync
protocol. Synced queue items can therefore have only an excerpt/link until a
selected source's feed supplies the corresponding body on that device.
Citation links are shown under Article links and opened externally only on tap;
no third-party content or trackers are loaded automatically.
