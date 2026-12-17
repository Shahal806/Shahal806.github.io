# Shahal806

[Portfolio](https://shahal806.github.io/) · [Kairo source](./_kairo) · [Kairo 0.3 downloads](https://github.com/Shahal806/Shahal806.github.io/releases/tag/kairo-v0.3.0)

The site uses static HTML and CSS. No tracking or client-side framework. Kairo source lives under an underscore directory so Jekyll excludes the runnable application from Pages. Distribute the packaged downloads instead.

Update project copy in scripts/render.py and published asset metadata in releases.json. Run python scripts/render.py, then python scripts/check.py --assets using Python 3.11 or later. The full check downloads every listed artifact including the portable model. Commit the rendered pages. For responsive checks, serve this folder on localhost port 8172, install Python Playwright and Chromium, then run python scripts/check.py --browser. The three browser apps are deployed from separate repositories.

Keep the Google verification HTML file unchanged. Check sitemap.xml after adding a canonical page. A successful deployment does not establish Search Console indexing.

Kairo's smoke tests and build instructions live in [_kairo/README.md](./_kairo/README.md). [Windows, Linux and Chromium run](https://github.com/Shahal806/Shahal806.github.io/actions/runs/49993396999).
