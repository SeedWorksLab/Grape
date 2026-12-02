# Smaller Android downloads

Local release-build measurements on 2026-12-02:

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

The release build enables ABI splits with `-Pseedworks.splitApks=true`.
It keeps `grape-<version>.apk` as a universal compatibility fallback and adds
`grape-<version>-<abi>.apk` for `arm64-v8a`, `armeabi-v7a`, `x86` and `x86_64`.
ARM64 is appropriate for most modern phones. All outputs retain the existing
normal app identity, version code and signing configuration.

The updater follows Android's supported-ABI order and validates each asset's
exact official release URL. Universal and historical `Grape.apk` assets remain
fallbacks; Provider debug and incompatible builds never qualify.

All five normal release APKs are staged outside `android/` before the workflow
regenerates the Provider debug project. The separately identified Provider debug
APK now uses the same optimized release configuration, with an embedded bundle
and no Metro requirement; it is not split. Normal development builds do not
enable splits. The universal artifact is first, and `ordered_assets = true`
uploads assets serially.

Before distribution, test release startup, saved queues/SQLite and update
installation on a connected device, including existing-data preservation,
signature rejection and universal fallback. Automated tests do not replace
device acceptance. Never clear or uninstall existing app/emulator data.
