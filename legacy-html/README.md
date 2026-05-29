# legacy-html/

The previous static HTML/CSS/JS prototype, preserved as a **visual reference only** during the v2 React rebuild.

## What's here

- The original eight pages (`index.html`, `companies-and-sites.html`, etc.).
- The original `js/` and `styles/` folders, intact.

## What works and what doesn't

- **Visual layout: works.** Open any HTML file in a browser to see the page structure and styling that the v2 rebuild is targeting.
- **Data fetching: broken.** The pages fetch from `data/fictitious-companies.json` etc. via relative paths. Since the `data/` folder now lives at the project root (one level up), those fetches resolve to `legacy-html/data/...` which does not exist. Pages will load their shell but show no records.

If you need the legacy pages to fetch successfully for a visual diff, the cheapest fix is to symlink:

```bash
ln -s ../data legacy-html/data
```

This is intentionally not committed; legacy is reference, not infrastructure.

## When this folder gets deleted

When v2 reaches feature parity with all eight legacy pages, this folder is removed in a single commit. Until then, treat it as read-only.
