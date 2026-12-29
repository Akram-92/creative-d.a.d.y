# STYLE-GUIDE.md — [Client Name]

This file defines the brand tokens and front-end rules for [Client Name].
All token values here become CSS custom properties in global.css.
When anything here conflicts with CLAUDE.md, this file takes priority.

Targets for every page (mobile, Lighthouse / PageSpeed Insights):
- Performance 90+, Accessibility 100, Best Practices 100, SEO 100
- Core Web Vitals: LCP < 2.5s · CLS < 0.1 · INP < 200ms

Fields marked (fill in) are client-specific. Everything else is a default rule:
change it only with a reason.

---

## Fonts

Loading rules (apply to every font below):
- Self-host the fonts as .woff2 in /fonts. Never load fonts from the Google Fonts CDN or any other third-party host.
- Every @font-face uses `font-display: swap`.
- Preload only the heading font's main weight: `<link rel="preload" href="/fonts/..." as="font" type="font/woff2" crossorigin>`.
- Load no more than 4 font files in total across all fonts. Prefer one variable font over several static weights.
- Subset to the Latin character set unless the content needs more.
- Each family gets a fallback @font-face with `size-adjust`, `ascent-override` and `descent-override` tuned to match it, so the swap causes no layout shift (CLS). Generate these with a tool such as Fontaine or Capsize.
- No icon fonts. Use inline SVG for icons.

Primary font (headings):
Name: (fill in)
File(s): (fill in, e.g. /fonts/heading-var.woff2)
Weights used: (fill in, at most 2)

Secondary font (body):
Name: (fill in)
File(s): (fill in)
Weights used: (fill in, at most 2; regular plus one bold)

Accent font (optional — eyebrows, labels, special callouts):
Name: (fill in, or "none". It is usually better to reuse the heading or body font.)
File(s):
Weights used: (1 at most)

CSS variables (always end with a system fallback stack):
--font-heading:   "(Heading)", "(Heading) Fallback", system-ui, sans-serif
--font-body:      "(Body)", "(Body) Fallback", system-ui, sans-serif
--font-accent:    "(Accent)", "(Accent) Fallback", system-ui, sans-serif

---

## Colours

Primary:
--color-primary:          (fill in) # main brand colour
--color-primary-dark:     (fill in) # hover states, darker variant
--color-primary-light:    (fill in) # tinted backgrounds, subtle accents

Secondary:
--color-secondary:        (fill in)
--color-secondary-dark:   (fill in)
--color-secondary-light:  (fill in)

Neutral:
--color-dark:             (fill in) # near-black for headings and dark sections
--color-body:             (fill in) # body text colour
--color-muted:            (fill in) # secondary text, captions
--color-border:           (fill in) # borders, dividers
--color-light:            (fill in) # light backgrounds, subtle section tints
--color-white:            #ffffff

Status:
--color-success:          (fill in)
--color-error:            (fill in)
--color-warning:          (fill in)

Focus:
--color-focus:            (fill in) # focus ring; must reach 3:1 against every background it appears on

### Contrast rules (WCAG 2.2 AA)
- Body and small text: at least 4.5:1 against its background.
- Large text (24px+, or 18.5px+ bold) and UI parts such as input borders, icons and focus rings: at least 3:1.
- Never put text on an image without an overlay that keeps it within these ratios.
- Colour must not be the only signal. Links in body text are underlined, and errors carry an icon or text as well as red.

Approved text / background pairs (fill in the measured ratio for each pair):
| Text                   | Background             | Ratio | Use                  |
|------------------------|------------------------|-------|----------------------|
| --color-body           | --color-white          |       | body text            |
| --color-body           | --color-light          |       | tinted sections      |
| --color-muted          | --color-white          |       | captions             |
| --color-muted          | --color-light          |       | captions (check this one: it is the pair that fails most often) |
| --color-white          | --color-dark           |       | dark sections        |
| --color-white          | --color-primary        |       | primary button       |
| --color-primary        | --color-white          |       | links, ghost button  |

Any pair not in this table is not approved for text.

---

## Type Scale

Base font size: leave the browser default. Never set font-size on html, and never use px for font sizes.
Body text is never smaller than 1rem (16px), on mobile too.

Fixed sizes:
--text-xs:      0.75rem    # non-essential labels only, never body copy or links
--text-sm:      0.875rem
--text-base:    1rem
--text-md:      1.125rem
--text-lg:      1.25rem
--text-xl:      1.5rem

Fluid sizes (scale from a 375px to a 1280px viewport; rem + vw keeps browser zoom working):
--text-2xl:     clamp(1.5rem, 1.29rem + 0.88vw, 2rem)
--text-3xl:     clamp(1.75rem, 1.44rem + 1.33vw, 2.5rem)
--text-4xl:     clamp(2rem, 1.59rem + 1.77vw, 3rem)
--text-5xl:     clamp(2.25rem, 1.53rem + 3.09vw, 4rem)

Line height (always unitless, so children recalculate it from their own font size):
--leading-tight:    1.2
--leading-snug:     1.35
--leading-normal:   1.5
--leading-relaxed:  1.7

Line length: body paragraphs max-width 65ch.

### Heading semantics (SEO rule)
- Each page has exactly one `<h1>`, which states the page's main topic.
- Headings follow in order: h1 → h2 → h3. No skipped levels.
- Visual size comes from utility classes (.text-3xl, .text-5xl …), never from the tag. A section can use an `<h2>` styled at .text-5xl, or a `<p>` styled like a heading.
- Eyebrows, taglines and decorative labels are `<p>` or `<span>`, never headings.
- Never put headings in the header, footer or cards just for styling.

---

## Spacing

--space-xs:     0.5rem
--space-sm:     1rem
--space-md:     1.5rem
--space-lg:     2rem
--space-xl:     3rem
--space-2xl:    4rem
--space-3xl:    clamp(3.5rem, 2.46rem + 4.42vw, 6rem)    # section padding
--space-4xl:    clamp(4.5rem, 3.05rem + 6.19vw, 8rem)    # hero / large section padding

---

## Layout & Breakpoints

--container-max:    1280px    (fill in if different)
--container-narrow: 760px     # long-form text, blog posts
--container-pad:    clamp(1rem, 4vw, 2rem)

Breakpoints (mobile-first, min-width only):
--bp-sm:   640px
--bp-md:   768px
--bp-lg:   1024px
--bp-xl:   1280px

Rules:
- Write mobile CSS first and add min-width media queries on top.
- No horizontal scroll at 320px wide.
- `<meta name="viewport" content="width=device-width, initial-scale=1">` with no maximum-scale and no user-scalable=no.

---

## Border Radius

--radius-sm:    4px
--radius-md:    8px
--radius-lg:    16px
--radius-xl:    24px
--radius-full:  9999px

---

## Shadows

--shadow-sm:    (fill in)
--shadow-md:    (fill in)
--shadow-lg:    (fill in)

Do not animate box-shadow. To make a shadow appear on hover, fade in the opacity of a pseudo-element.

---

## Motion

--transition:        300ms ease
--transition-fast:   150ms ease

Rules:
- Animate only `transform` and `opacity`. Never animate width, height, top, left, margin or padding: that causes layout work, which hurts INP and CLS.
- Nothing animates on page load above the fold. The hero headline and hero image must be visible on first paint (LCP).
- Use CSS for scroll-reveal effects (or IntersectionObserver plus a class). No animation libraries unless the design truly requires one.
- Always include:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

---

## Buttons, Links & Forms

All interactive elements:
- Minimum tap target 48×48px (padding counts), with at least 8px between neighbouring targets.
- A visible `:focus-visible` style: `outline: 2px solid var(--color-focus); outline-offset: 2px;`. Never use `outline: none` without a replacement.
- Links say where they go ("View roofing services", not "Click here" or "Learn more" alone). When several cards share one label, add an aria-label or visually hidden text.
- Buttons are `<button>`; links are `<a href>`. Never put a click handler on a `<div>`.

Primary button:
  Background:         (fill in)
  Text colour:        (fill in; must be an approved pair above)
  Border:             (fill in)
  Hover background:   (fill in)
  Active:             (fill in)
  Disabled:           (fill in; keep 3:1 for the border or background)
  Border radius:      (use radius variable)
  Padding:            0.875rem 1.5rem (fill in; must reach 48px height)
  Font:               var(--font-body), weight (fill in), var(--text-base)

Secondary / ghost button:
  Background:         transparent
  Text colour:        (fill in)
  Border:             (fill in; must reach 3:1)
  Hover:              (fill in)

Forms:
- Every input has a visible `<label>`. Placeholders never replace labels.
- Input font size is at least 1rem, so iOS doesn't zoom in on focus.
- Error messages are text next to the field and linked to it with aria-describedby.
- Use the right input types and autocomplete values (type="email", type="tel", autocomplete="name").

---

## Images & Media

- Every `<img>` has width and height attributes, or a CSS aspect-ratio, so its space is reserved (CLS).
- Formats: AVIF or WebP, with a JPG/PNG fallback through `<picture>` if needed. SVG for logos and icons.
- Use responsive `srcset` + `sizes`. Never serve an image more than 2× its displayed size.
- Hero / LCP image: `loading="eager"` and `fetchpriority="high"`. Never lazy-load it, and never set it as a CSS background-image.
- Everything below the fold: `loading="lazy"` and `decoding="async"`.
- Target weights: hero under 200KB, content images under 100KB.
- Alt text: describe the image in plain words, and add a keyword only where it fits naturally. Decorative images use `alt=""`.
- File names are descriptive and hyphenated (mason-city-roof-replacement.webp, not IMG_2041.jpg).
- Video: no autoplay video in the hero. Embeds (YouTube, Maps) use a click-to-load facade, with the iframe lazy-loaded.
- No sliders or carousels in the hero.

---

## Accessibility Baseline

- `<html lang="en">` (fill in language).
- A "Skip to content" link is the first focusable element; it is visible on focus.
- Landmarks: one `<header>`, `<nav>`, `<main>` and `<footer>` per page.
- Everything works by keyboard alone, in a logical tab order.
- Icon-only buttons have an aria-label.
- No text inside images, except logos.

---

## Performance Rules

- No render-blocking third-party scripts in `<head>`. Analytics, chat widgets and pixels load with defer or after user interaction.
- Inline critical CSS for above-the-fold content where the platform allows it; load the rest without blocking.
- No jQuery or large UI libraries for effects CSS can do.
- Total JavaScript per page under 150KB (compressed), unless there's a documented reason.
- Preconnect only to third-party origins that are actually used above the fold.

---

## Design Direction

Aesthetic: (fill in, e.g. premium and minimal / bold and energetic / warm and approachable)

Inspiration URLs: (fill in)

What makes this brand unique visually: (fill in)

Tone of voice: (fill in, e.g. professional but approachable / authoritative / friendly)

Things to avoid:
- (fill in client-specific items)
- Hero sliders, autoplay video, popups on page load
- Text over busy images without an overlay
- Low-contrast grey-on-grey text
- Icon fonts, Google Fonts CDN links, heavy animation libraries

---

## Navigation

Header style: (fill in, e.g. transparent over hero / solid white / dark)
Header sticky: yes / no
Header height: (fill in, fixed value; for example 72px mobile and 88px desktop)
CTA in header: yes / no — text: (fill in)

Rules:
- If the header is sticky, it keeps the same height on scroll. A header that shrinks or grows causes layout shift.
- A transparent header over the hero still needs text that passes contrast against the hero image (use an overlay or a gradient).
- Navigation links are real `<a href>` links that crawlers can follow, and they work without JavaScript.
- Mobile menu toggle: a `<button>` with aria-expanded and aria-controls, at least 48×48px.
- Phone numbers use `<a href="tel:...">`.

---

## Section Notes

Any project-specific layout, spacing, or composition notes go here.
