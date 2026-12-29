# Performance

Rules that keep every page inside the Core Web Vitals "good" range: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 at the 75th percentile of real mobile visits.

## LCP (loading)

- The hero image is a real `<img>` with `fetchpriority="high"` and `loading="eager"`. Never lazy-load it, never set it as a CSS background.
- Serve AVIF or WebP with `srcset` and `sizes`; hero under 200 KB, content images under 100 KB; never more than 2× the displayed size.
- Preload the heading font only. Self-host fonts; never use the Google Fonts CDN.
- Inline the critical CSS for the header and hero where the platform allows it (WordPress cache plugins, Webflow and Shopify do this differently); load the rest without blocking.
- Use a CDN and full-page caching. Target a server response (TTFB) under 800 ms.

## CLS (layout stability)

- Every image, video and iframe has `width` and `height` or an `aspect-ratio`. `.hero__media` and `.card__media` reserve their boxes.
- Fonts swap with metric-matched fallbacks (`bundle.css`).
- The header height is fixed (`header-height`); nothing above the content changes size after load.
- Cookie banners, announcement bars and chat widgets overlay the page (fixed position); they never push content down.
- Reserve space for embeds (maps, reviews widgets) before they load.

## INP (responsiveness)

- JavaScript under 150 KB compressed per page. No jQuery, sliders or animation libraries for effects CSS can do.
- Third-party scripts (analytics, pixels, chat, reviews) load with `defer`, after consent, or on first interaction, never in the `<head>` as blocking scripts.
- Use native elements: `<details>` for accordions, `<dialog>` for modals, `<a>` and `<button>` for actions.
- Event handlers do the minimum work and yield; long tasks over 50 ms get broken up.

## Media and embeds

- YouTube and Vimeo: a click-to-load facade (thumbnail plus play button) that swaps in the iframe on click.
- Google Maps: a static map image or a "Show map" button, not an iframe on page load.
- No autoplay video in the hero; background videos are muted, short, compressed and come with a poster image, and only below the fold.

## Measuring

- Lab: Lighthouse and PageSpeed Insights (mobile) on every template before launch.
- Field: the Core Web Vitals report in Search Console and the CrUX data in PageSpeed Insights after launch. Field data is what Google ranks on.
