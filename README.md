The design system for Creative D.A.D.Y, an agency for AI-powered web design, development (WordPress, Webflow, Shopify, React and Angular) and AI automation. It sets the look of our own site: loud electric violet and acid lime, near-black slabs, and huge condensed uppercase headlines. It is also the starting point for client sites: for a client, swap in their colours, fonts and logo by changing values in `tokens.json`. Keep the token names, keep the rules.

Every page must meet: Lighthouse mobile Performance 90+, Accessibility 100, Best Practices 100, SEO 100; Core Web Vitals at the 75th percentile LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1. Being loud never excuses being slow or unreadable.

The SEO, Performance and Accessibility sections hold the page-level rules. This page covers the visual system.

## Voice and content

- Confident, direct, a little cheeky; never vague. Plain words, second person ("you", "your website").
- Headlines are short, uppercase (through CSS) and punchy: "WEBSITES THAT RUN THEMSELVES". Body copy is sentence case and calm.
- Say what we do in the first line a visitor sees: "AI-powered websites on WordPress, Webflow and Shopify", not "Digital excellence, reimagined".
- Explain AI by what it does for the client ("answers new leads in under a minute"), not by buzzwords ("next-gen", "revolutionary", "harness the power of AI").
- Button labels name the outcome: "Book a strategy call", "Get a free site audit", "See our work". Never "Submit", "Click here" or "Read more" alone.
- Use facts we can back up: real PageSpeed scores, launch timelines, hours saved by an automation, client results with their permission. No invented statistics.
- No emoji in headings, buttons or navigation.

## Colour

The brand runs on four colours: `color-primary` (electric violet), `color-secondary` (acid lime), `color-dark` / `color-black` (near-black) and `color-white`. Build pages as alternating full-width slabs of these, never as a white page with a few violet buttons.

- **Violet sections** (`.section--brand`, `color-primary`): text is `color-on-primary` (white, 5.8:1) with highlighted words in `color-secondary` (lime, 4.8:1, class `.hl`). Dark text on violet is only 2.8:1, so never use it; the one exception is `color-black` for display headlines 40px and larger (3.2:1).
- **Lime surfaces** (`.section--lime`, `.cta-band`, `.card--lime`, `color-secondary`): text is `color-on-secondary` (13.4:1); a highlighted word may be `color-primary-dark` (6.8:1, class `.hl-violet`). Never white text on lime.
- **Dark sections** (`.section--dark`, header, footer): headings white, copy `color-on-dark-muted` (8.2:1), links and highlights lime.
- **Light sections** (`color-white`, `color-light`, `color-primary-light`): headings `color-dark`, copy `color-body`, secondary text `color-muted`, links and highlighted words `color-primary-dark` (8.1:1). Never lime text on white.
- `color-lavender` and `color-highlight` (coral) are decoration: pixel blocks, shapes, tiny tags on dark. Never body text.
- Inputs take a 2px `color-border-strong` edge. `color-border` is for decorative dividers only.
- `color-success`, `color-error` and `color-warning` always come with an icon or a word.
- Text on a photo needs an overlay that keeps it at 4.5:1. Check the lightest part of the image.

## Typography

- Headlines: **Anton**, condensed, uppercase, line height `leading-display` (0.92). Body and UI: **Figtree** (variable, 300–900). Two self-hosted `.woff2` files, 38 KB together. No other font files load.
- Both load with `font-display: swap`. Preload only Anton:
  `<link rel="preload" href="/fonts/anton-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>`.
- The fallbacks "Anton Fallback" and "Figtree Fallback" (in `bundle.css`) are Arial with metric overrides, so the swap barely moves text.
- h1–h3 are Anton uppercase; h4 and smaller are Figtree bold in sentence case. Buttons, nav links and eyebrows are Figtree 800, uppercase, slightly tracked.
- On live pages, size text with the fluid `text-*` tokens through the utility classes (`.text-5xl` … `.text-sm`). The hero headline runs from 52px on phones to 96px on desktop.
- Visual size comes from a class, never from the tag. An `h2` can look like `.text-5xl`; an eyebrow is a `<p class="eyebrow-label">`.
- Body copy is `body` at 1rem (16px) minimum, `leading-relaxed`, at most `measure` (65ch) wide. Uppercase is for short headlines and labels only, never paragraphs.

## Spacing and layout

- Spacing steps: `space-2xs` 4px · `space-xs` 8px · `space-sm` 16px · `space-md` 24px · `space-lg` 32px · `space-xl` 48px · `space-2xl` 64px. Section padding is fluid: `space-3xl` for standard sections, `space-4xl` for the hero.
- Content sits in `.container` (`container-max`, 1280px, with `container-pad` on each side). Articles, FAQs and forms use `.container--narrow` (760px).
- Breakpoints, mobile-first with `min-width` only: 640px, 768px, 1024px, 1280px. The layout must work at 320px with no horizontal scroll.
- Grids use `repeat(auto-fill, minmax(min(100%, 17rem), 1fr))` so cards reflow without breakpoints.

## Shape, depth and motion

- Slabs and cards have soft corners (`radius-lg`, 20px); buttons and inputs are near-square (`radius-sm`, 4px). Cards on white carry a 2px `color-dark` edge instead of a shadow.
- Decoration is pixel blocks (squares on a spacing step, in `color-lavender`, `color-secondary` or `color-highlight`) and bold flat shapes. Draw them in inline SVG or CSS, never as large images.
- Motion: colour changes at 150 ms, card lift (4px `transform`) and reveals at 300 ms, `ease`. Animate only `transform` and `opacity`. Nothing above the fold animates on load. `prefers-reduced-motion` turns transitions off.

## Interaction states

- Every interactive element shows a 2px focus ring, 2px offset, on `:focus-visible`: `color-focus` (deep violet) on light grounds, `color-focus-inverse` (lime) on violet and dark, `color-dark` on lime. `bundle.css` switches it per surface through `--ring`.
- Tap targets are at least `tap-min` (48px) in both directions, with at least `space-xs` between neighbours.
- Button variants: `.btn` violet, `.btn--accent` lime, `.btn--dark`, `.btn--ghost` (dark outline), `.btn--ghost-light` (white outline, for violet and dark). Hover deepens the fill; active presses down 1px; disabled is grey.

## Iconography and images

- Icons are inline SVG with `stroke="currentColor"`, 2.4px stroke, `aria-hidden="true"` when next to a text label. No icon fonts, no emoji as icons.
- Show real work: screenshots of sites, dashboards and automation flows we built, and photos of the real team. No stock handshakes, robots or glowing brains.
- Formats: AVIF or WebP with `srcset`; `width` and `height` always set; `loading="lazy"` on everything below the fold; the hero image gets `fetchpriority="high"`.
- Logo: not added yet. Until it arrives, the header and footer set the wordmark "Creative D.A.D.Y" in Anton uppercase, with "D.A.D.Y" in `color-secondary`.
