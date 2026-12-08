# Provider debug on Android

This is an experimental feature check, not officially endorsed by Grape or
SeedWorks Lab and not intended for regular users or daily reading. It does not
grant publisher permission or legal authorization.

1. In the regular Grape app, open **Settings → Provider debug · experimental**.
   The switch starts off. Its value stays on this device, including after a restart.
2. Open a saved article in the queue and tap **Extract article**. Only this action
   requests the publisher page and exposes your IP to the publisher. Enabling the
   switch, opening an article, refreshing feeds and syncing do not extract pages.
3. Use **Read at …** if the result is incomplete or extraction fails. Extracted
   text is temporary: leaving the article discards it. Turning the switch off
   removes the extraction controls; it never changes the saved queue.

## How it works

Grape runs [Mozilla Readability](https://github.com/mozilla/readability), the
extractor used in Firefox Reader View, on a detached
[LinkeDOM](https://github.com/WebReflection/linkedom) document. It omits figures,
marked credits, ads and other page furniture before Readability selects the story.
Only text blocks reach the native UI: paragraphs, section headings, quotations
and lists. If there's too little readable prose, one unambiguous schema.org
article body can supply paragraphs instead. No page HTML is rendered, no scripts
execute, and no subresources or remote extraction services are contacted.

Requests use the saved public HTTPS link, omit credentials, refuse redirects,
and are limited to ten seconds and 1 MB of HTML. JavaScript-only pages,
server-withheld text, large pages, or unmarked captions and promotions can still
produce missing or imperfect results. No extracted text is cached or synced.

The regular Android package is the only release artifact. An old standalone
Provider debug installation is a separate app; its queue and settings do not
migrate automatically.
