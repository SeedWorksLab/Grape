# Provider debug builds

Provider debug mode is not officially endorsed by Grape or SeedWorks Lab. It is
for checking experimental capabilities, not for regular users or daily use.
It does not grant publisher permission or legal authorization.

## Compile and run

The compilation flag is `GRAPE_PROVIDER_DEBUG=1`; unset or `0` is the normal app.
It is not a Settings switch or an `EXPO_PUBLIC_` runtime flag.
The experimental APK has a separate package (`lab.seedworks.grape.providerdebug`),
name and deep-link scheme, so installing it does not replace normal Grape or
share its queue, login or cache.

```sh
GRAPE_PROVIDER_DEBUG=1 npx expo prebuild --platform android
GRAPE_PROVIDER_DEBUG=1 npx expo run:android --variant debug
```

Use the flagged environment for Metro too if starting it separately:

```sh
GRAPE_PROVIDER_DEBUG=1 npx expo start --clear
```

The commands above are for interactive development and require Metro.
For a standalone phone APK, use an optimized release build of the experimental
app (the word “debug” denotes its Provider features, not its Gradle build type):

```sh
GRAPE_PROVIDER_DEBUG=1 npx expo prebuild --platform android --no-install
cd android
GRAPE_PROVIDER_DEBUG=1 NODE_ENV=production ./gradlew assembleRelease --no-daemon
```

The standalone APK is `android/app/build/outputs/apk/release/app-release.apk`.
It embeds the JavaScript/Hermes bundle and assets, disables React Native's dev
server at startup, and uses R8, resource shrinking and compressed native libraries.
It is universal across the configured Android architectures; the project's
minimum Android version still applies. No computer or Metro server is needed
after installation (publisher requests still need internet).

The generated Gradle guard requires the isolated experimental package and the
explicit flag during the build. The JavaScript gate independently checks Android,
the installed native package identity and the embedded Expo flag, including in
production JavaScript. Expo Go, web and normal Grape APKs cannot enable it.

## Seed release artifacts

The configured `seed release grape` workflow builds both `grape-<version>.apk`
(normal Grape, flag forced off) and `grape-<version>-debug.apk` (Provider debug,
flag on, optimized Android release variant). Seed stages and checksums both artifacts.
Each APK is preserved under `build/apks/` before the next native regeneration,
and a successful workflow restores the normal native configuration afterwards.
If the workflow fails during the debug steps, regenerate with the flag off before
building normal Grape again. The debug APK runs standalone without Metro, but
remains an experimental test app, not a supported production reader. Normal Grape's update selector
excludes it, regardless of GitHub asset order. Configuring these artifacts does
not itself authorize running a release, uploading or publishing them.

When switching back, regenerate native configuration with the flag off. Do not
reuse a flagged native project or Metro bundle for an official build:

```sh
GRAPE_PROVIDER_DEBUG=0 npx expo prebuild --platform android
GRAPE_PROVIDER_DEBUG=0 npx expo start --clear
```

The config plugin removes its experimental-identity Gradle guard when regenerating with
the flag off. Do not wipe emulator data or uninstall existing SeedWorks apps.

## Check extraction

In the debug app, save a publisher link to the queue and open the reader.
The Provider debug section explains the limitations before its explicit
“Acknowledge & test article extraction” action contacts that publisher.
Each article needs its own request; no background extraction is performed.

The adapter requests the article's existing validated HTTPS publisher URL,
disallows redirects, omits credentials and uses a ten-second timeout. It rejects
oversized/non-HTML responses and entity declarations. It extracts `article`,
`main` and `articleBody` text or embedded JSON-LD `articleBody`. Scripts, ads,
navigation, subscription overlays and media are excluded, never executed or
rendered in a WebView. No tracking resources or remote bypass services are loaded.
Results are experimental, may contain unrelated material, and are displayed
separately from licensed reader content. They are never cached, queued or synced.
The existing excerpt, attribution and publisher link remain available on failure.

This can expose text already delivered behind a client-side overlay. It cannot
recover server-withheld subscription content, defeat authentication, execute
JavaScript-only publishers, or promise complete coverage of every publisher.
No archive/AMP probing, credential replay or publisher-specific bypass adapters
are implemented. Large responses without Content-Length are rejected after
reading; this is not a streaming download-size cap. Native redirect behavior
and cancellation require device acceptance checks.

Before distributing even a test APK, verify cold startup with Metro stopped and
no development computer connected, normal-mode gating, separate app
identity, warning/consent, extraction, failure/timeout/cancellation, no unexpected
redirect traffic and unchanged saved queues on an Android device.
