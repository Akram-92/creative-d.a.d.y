# Hero

The top section of a landing page: the page's single `h1`, a lead, one primary and one secondary action, short proof points, and the LCP image.

**You provide:** an eyebrow (category or audience, as a `<p>`), the `h1` text with the main keyword in plain words, a one- or two-sentence lead, two actions, up to three proof points, and the hero image.

**The image is usually the page's Largest Contentful Paint, so:**
- Use a real `<img>` (or `<picture>`), never a CSS `background-image`.
- `fetchpriority="high"` and `loading="eager"`; never lazy-load it.
- AVIF or WebP, a `srcset` with 800w and 1200w, `sizes="(min-width: 1024px) 45vw, 100vw"`, and `width`/`height` set. `.hero__media` also reserves a 4:3 box.
- Keep it under 200 KB. The preview's comment shows the full tag.

**Do**
- Exactly one `h1` per page, and it lives here. Style comes from `.hero__title` (`--text-5xl`: 36px on phones, 64px on desktop).
- Make the headline and image visible on first paint, with no fade-in or slide-in above the fold.
- Name what you do in plain words in the eyebrow or the `h1` ("AI-powered web design"). For local-business client sites, add the city there too.

**Don't**
- Use a slider or carousel, autoplay video or a full-screen background video.
- Put text inside the image, or use a stock "AI" picture (robots, glowing brains). Show real work: screenshots of sites and dashboards you built.
- Fill the proof list with invented stats; use facts you can back up (real PageSpeed scores, real timelines).
