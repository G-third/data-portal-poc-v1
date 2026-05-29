# Data Portal v2 — NBIR Gateway

Static HTML/CSS/JS prototype for a Business-to-Government (B2G) portal: the National Built Infrastructure Regulator (NBIR) Gateway. No build step, no framework. Designed as a clickable, visually accurate prototype for client review and design-system exploration.

## Architecture

- **Multi-page static site.** Each top-level page is its own `.html` file at the project root (e.g. [index.html](index.html), [companies-and-sites.html](companies-and-sites.html), [contact-record.html](contact-record.html)).
- **Shared chrome loaded via `fetch`.** [js/portal-scripts.js:172-173](js/portal-scripts.js#L172-L173) injects `header.html` and `footer.html` into `#header` / `#footer` on every page using `loadBlock()`. The page-specific JS waits for `DOMContentLoaded` and gates on a unique selector (e.g. `.parent-company-summary`) to avoid running on the wrong page.
- **Mock data lives in `data/*.json`.** Pages fetch their own JSON (e.g. [js/dashboard.js:10-11](js/dashboard.js#L10-L11) loads `fictitious-companies.json` and `fictitious-contacts-PCOM-00001.json`). The "current user" parent company is hardcoded as `PCOM-00001`.
- **Page-header is a reusable template.** [page-header.html](page-header.html) is stamped into `#page-header-container` via `window.App.loadPageHeader(data)` ([js/portal-scripts.js:86-129](js/portal-scripts.js#L86-L129)). Pass `{entityType, entityId, parentName, title, description, fullWidth, actionButtonHtml}`.
- **Globals live on `window.App`.** Cross-page helpers (`loadPageHeader`, `renderStars`) are exposed there ([js/portal-scripts.js:144-146](js/portal-scripts.js#L144-L146)). Add new shared helpers the same way rather than re-importing.

## Styles

- **Three CSS files, in this load order:** [styles/base-styles.css](styles/base-styles.css) (tokens, resets, atomic components) → [styles/page-layout-styles.css](styles/page-layout-styles.css) (page-level layout) → optional page-specific overrides if needed.
- **Tokens are the source of truth.** All colour, spacing, font, and layout values are CSS custom properties in `:root` ([styles/base-styles.css:6-60](styles/base-styles.css#L6-L60)). Use `--space-*`, `--font-size-*`, `--color-*` rather than hardcoded values.
- **`--font-scale-factor` and `--space-scale-factor`** globally scale type and spacing. Don't bypass them.
- **Bootstrap Icons** via CDN (`bi bi-*` classes). No other icon system.
- **Fonts:** Arimo (body), Nunito Sans 900 (branding) via Google Fonts.

## Conventions to follow

- No build tooling. Edit HTML/CSS/JS directly; reload the browser. If you need a server, use `python3 -m http.server` from the project root (the `fetch` calls require HTTP, not `file://`).
- Page JS files mirror page HTML names (e.g. `companies-and-sites.html` ↔ `js/companies-and-sites.js`).
- Use semantic class names already defined in `base-styles.css` (`.btn`, `.btn-secondary`, `.notification`, `.accordion`, `.stat-item`, `.row`/`.col`, `.text-content-wrapper`, etc.) before inventing new ones.
- Accordions, tabs, and table-row hover are wired globally in [js/portal-scripts.js](js/portal-scripts.js). New instances should use the existing class hooks (`.accordion-header`, `.tabs` / `.tab-link[data-tab=...]`).
- WCAG-compliant state colours are already defined: `--color-success / -warning / -danger / -info`. Use the matching `.text-*` and `.notification-*` utilities.

## What to check before changing

- Touching `base-styles.css` affects every page. Verify across at least [index.html](index.html), [companies-and-sites.html](companies-and-sites.html), and [contact-record.html](contact-record.html).
- Changing `page-header.html` structure: also check every page that calls `App.loadPageHeader` (grep `loadPageHeader` in `js/`).
- Adding a new page: include `portal-scripts.js` first, then the page-specific script, and add a nav entry in `header.html`.

## Project status

Prototype, not production. Data is fictitious. Goal is design-system fidelity and clickable flows, not real backend integration.
