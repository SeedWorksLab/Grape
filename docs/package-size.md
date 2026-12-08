# Smaller Android downloads

Historical measurements from the split-build experiment on 2026-12-02
(the default workflow now builds only universal APKs):

| APK | Size |
| --- | ---: |
| ARM64 | 21.0 MiB |
| ARMv7 | 20.1 MiB |
| x86 | 21.7 MiB |
| x86_64 | 21.3 MiB |
| Universal | 42.9 MiB |

Each split was inspected for its intended ABI and compressed native libraries.
All five outputs passed `apksigner verify`, shared the same package/version/
signing identity, and were successfully staged outside the native project.
These are local builds, not published releases; device acceptance remains pending.

`plugins/with-small-apks.js` persists release R8 code shrinking, resource
shrinking and native-library compression across Expo prebuilds. Compression
trades some installed space for smaller downloads.

The default release build produces only universal `app-release.apk`, published
as `grape-<version>.apk`, with all supported architectures. No
architecture-specific APKs are compiled or collected by the release workflow.
Shrinking and compression remain enabled. Splits require the explicit manual
Gradle option `-Pseedworks.splitApks=true`, outside the default release workflow.
All outputs retain the existing
normal app identity, version code and signing configuration.

The updater follows Android's supported-ABI order and validates each asset's
exact official release URL. Universal and historical `Grape.apk` assets remain
fallbacks; Provider debug and incompatible builds never qualify.

The single universal APK is staged outside `android/` in `build/apks/`.
Provider debug is a local Settings switch in that same app.

Before distribution, test release startup, saved queues/SQLite and update
installation on a connected device, including existing-data preservation,
signature rejection and universal fallback. Automated tests do not replace
device acceptance. Never clear or uninstall existing app/emulator data.
