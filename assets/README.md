`grape-logo.jpg` is the image-only Grape logo used in the app and on the
SeedWorks website. `grape-banner.jpg` is the separate artwork with the “Grape”
wordmark; do not use it for icons.

`icon.png`, `favicon.png`, `splash-icon.png` and
`android-icon-foreground.png` are derived from the image-only logo. Regenerate
them with `python scripts/generate-branding.py` from the repository root
(requires Pillow). The Android foreground includes padding for launcher masks.

When replacing the logo, also copy `grape-logo.jpg` and `favicon.png` to
`seedworkslab.github.io/assets/icons/grape-logo.jpg` and
`seedworkslab.github.io/assets/icons/grape-favicon.png`, respectively.
