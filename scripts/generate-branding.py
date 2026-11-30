"""Regenerate app branding from grape-logo.jpg (requires Python Pillow).

Run from any directory: python scripts/generate-branding.py
The separate grape-banner.jpg artwork is deliberately not used for icons.
"""

from pathlib import Path

from PIL import Image


ASSETS = Path(__file__).resolve().parents[1] / "assets"
RESAMPLE = Image.Resampling.LANCZOS


def main():
    with Image.open(ASSETS / "grape-logo.jpg") as source:
        logo = source.convert("RGB")
    if logo.width != logo.height:
        raise ValueError("The Grape icon source must be square.")

    logo.resize((1024, 1024), RESAMPLE).save(ASSETS / "icon.png")
    logo.resize((48, 48), RESAMPLE).save(ASSETS / "favicon.png")
    logo.resize((1024, 1024), RESAMPLE).save(ASSETS / "splash-icon.png")

    # Keep the entire image inside Android's central 66/108 safe region so
    # circular and rounded launcher masks cannot crop the grapes or leaves.
    foreground = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    foreground.paste(logo.resize((624, 624), RESAMPLE), (200, 200))
    foreground.save(ASSETS / "android-icon-foreground.png")


if __name__ == "__main__":
    main()
