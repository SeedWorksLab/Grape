# Grape cloud sync

## Deployment

The source of truth for backend SQL is the sibling SeedWorks Supabase repository,
not this app. Review `supabase/migrations/20261130120000_grape_sync.sql` there.
It depends on the existing Seed account, OAuth-isolation and profile-picture
migrations. It registers Grape, creates its private `grape` schema and exposes
only three authenticated RPCs. Apply the migration yourself; no deployment is
performed by this implementation.

Expose **grape** alongside public and the other app schemas in the hosted
Supabase project's API settings. The local Supabase `config.toml` includes it;
hosted projects do not load that file automatically. No Edge Function, Storage
bucket, redirect URL, service key or OAuth-client registration is needed.

For the built-in Seed cloud, configure:

```dotenv
EXPO_PUBLIC_SEED_CLOUD_PUBLISHABLE_KEY=sb_publishable_...
```

The project origin is `https://qslmlcvskctvyngofipe.supabase.co`. Copy `.env.example`
to a gitignored `.env.local`, obtain the publishable key from the project's API
settings, and restart Expo. Set the same public value in release build jobs.
The identifier is intentionally bundled; it is not a secret or authorization
credential. Never supply a service-role/secret key, password or session token.

For a separate project, deploy the same Seed foundation and Grape migrations,
expose `grape`, provision existing Auth users externally, then enter its HTTPS
origin and publishable key in the account page. Save the project before logging
in. Only publishable keys are accepted; legacy JWT API keys are not supported.
Project changes require logout. Do not copy migration files into this repository.

## User flow and consent

- All core reading features work without an account. No cloud client is created
  on a fresh installation, and no signup/account-creation action exists in Grape.
- Email/password login uses existing Seed Auth users. Grape reads only the
  signed-in user's username and processed PNG picture through `grape_profile()`.
  It does not edit profiles or load third-party avatar URLs.
- Sync starts only after a separate confirmation. The account header in Settings
  shows the cloud indicator and profile when both signed in and sync-enabled.
  Login alone does not upload the library.
- Enabled sync runs at startup, on foregrounding and every 30 seconds while
  active, or with Sync now. It is not a background service or realtime guarantee.
  Disable cancels in-flight sync and pauses it in memory even if preference
  persistence fails; retry a failed settings save before restarting the app.
- Logout removes the active native session and profile while leaving the local
  library intact. Revocation may not invalidate an issued JWT until expiry.
  Sessions use Expo SecureStore on native platforms, in size-bounded chunks.
  Web sessions are memory-only; hosted web is not shipped.

## Data contract

An explicit adapter registry syncs:

- App language and the manually selected weather city.
- Publisher selections and custom HTTPS feed definitions.
- Followed-topic names, queries, alternatives and exclusions.
- Reading/skip decisions with attributed article metadata, publisher links,
  publication times and feed excerpts, preserving reading order.

It never uploads device permissions/consent, update preferences, auth sessions,
Supabase keys, forecast caches, release-note caches or the general RSS article
cache. Weather enablement stays local: restoring a city never enables requests
on another device. The synced city is user-selected, not a device location.

This is private cloud storage, **not end-to-end encryption**. Only content from
the user's library is transferred; no full publisher articles, AI processing,
cross-app table reads, telemetry or automatic usage reporting is added.

New relevant data must be deliberately added to the versioned registry,
validators, SQLite adapters, server migration and tests. Arbitrary future
preferences are not automatically uploaded. Unknown kinds/fields fail closed
without advancing the affected page's cursor.

## Durability, conflicts and account boundaries

SQLite stays the local source of truth. A numbered additive migration introduces
durable sync baselines, a cursor, conflict records and recovery history. Local
differences are collected transactionally before each batch. No UI writer has
to remember a second outbox write; offline edits and deletions survive restarts.
Acknowledgements advance the captured baseline, never overwrite live newer edits.

The server serializes revision allocation through commit with one lockable head
per account. Compare-and-swap rejects stale writes; identical retries do not
allocate another revision. Tombstones are retained indefinitely. Pulls are
bounded by count and bytes, with monotonically ordered cursor pagination.
Never prune tombstones/reset server heads without a reviewed recovery protocol.

Clean changes merge automatically; conflicting changes retain the local value
and cloud value for an explicit choice in the account page. Neither clock time
nor a failed request chooses a winner. Choosing a version archives both snapshots
in local recovery history; no in-app recovery-history browser is shipped yet.
Already-committed earlier pages can remain merged if a later request fails.
Independently added custom feeds with the same URL but different IDs also become
reviewable conflicts rather than blocking a whole page on the unique URL index.
Choosing the cloud publisher replaces that duplicate definition, never saved
queue items; choosing this device keeps its definition and retires the incoming
duplicate through a tombstone.

The first explicit enable binds the existing local library to **project origin
and Auth user ID**. Logging into another account/project is allowed, but syncing
that library is blocked. Logout never clears or reassigns the library. There is
no transfer/rebind/reset UI in this version; use the original account to sync it.
This deliberately prevents accidental uploads of one account's data to another.

Direct API table access is revoked. RPCs check the caller's UID, RLS and
restrictive OAuth policies provide defense in depth, and all OAuth client
sessions (including Coconut's registered client) are denied. Native password
sessions retain the Seed platform's existing authority model; these are not
OAuth-scoped app tokens. Deleting the Auth user cascades its Grape server data,
not the device library.

## Verification and rollout

The automated suite uses real in-memory SQLite for migration, baseline, conflict
and queue checks, plus mocked session/UI/network lifecycle tests. SQL regression
fixtures in the Supabase repository must run only in an isolated local database:

```sh
psql "$LOCAL_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/grape-sync.sql
```

Before release, verify against staging after deploying the SQL:

- Real login failure/success, refresh, logout, profile changes and custom-project
  switching, without creating accounts inside the app.
- Actual PostgREST schema exposure and authorization denials.
- Two devices with offline edits, concurrent writes, deletions, lost
  acknowledgements, initial merge conflicts and preserved queue order/excerpts.
- Disable/logout during slow requests, app restarts, native secure storage and
  the profile/cloud header on a connected Android device.
- Own-profile isolation, missing pictures, account deletion and server restore
  cursor regression. A restored/regressed server must fail closed, never discard
  local data.
