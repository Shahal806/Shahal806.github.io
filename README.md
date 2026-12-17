# Shahal806.github.io

[Live Portfolio](https://shahal806.github.io/) · [Kairo source](./_kairo) · [Kairo 0.3 downloads](https://github.com/Shahal806/Shahal806.github.io/releases/tag/kairo-v0.3.0)

Static HTML and CSS portfolio for **Shahal (Kaizen)** — zero tracking, no client-side framework, and SHA-256 verified desktop release links. The Kairo source lives under `_kairo/` so GitHub Pages serves only the portfolio and packaged downloads.

## Updating & Verifying

1. Edit project copy or layout in `scripts/render.py` and `portfolio.css`, and release metadata in `releases.json`.
2. Regenerate all static pages and `sitemap.xml`:
   ```bash
   python3 scripts/render.py
   python3 scripts/check.py
   ```
3. Run `python3 scripts/check.py --assets` (Python 3.11+) to verify every published download checksum against GitHub Releases.
4. Keep `google0a1030c0186d0958.html` unchanged.

The four browser studios (**FixMyDoc**, **Local Model Scorecard**, **Document Desk**, and **Local SHA-256 Checker**) are deployed from their own repositories under `shahal806.github.io/<repo>/`.

Kairo's build and smoke-test instructions live in [_kairo/README.md](./_kairo/README.md).
