# SEO

Page-level rules for our agency site and every client site built on this system. The components already carry the markup; these rules cover what goes around them.

## Every page

- One `<h1>` (in the Hero on landing pages, at the top of `main` elsewhere) that states the page's topic in plain words. Headings run in order, h1 → h2 → h3, with no skipped levels and no headings used for styling.
- A unique `<title>` of 50–60 characters: primary keyword first, then the brand ("Webflow Development Agency | Creative D.A.D.Y").
- A unique meta description of 140–160 characters that says what the page offers and ends with the action.
- A self-referencing `<link rel="canonical">` with the absolute URL.
- `<html lang="en">` (or the site's language) and `<meta name="viewport" content="width=device-width, initial-scale=1">`. Never `maximum-scale` or `user-scalable=no`.
- Open Graph tags: `og:title`, `og:description`, `og:image` (1200×630), `og:url`, `og:type`.
- Clean, lowercase, hyphenated URLs that match the hierarchy: `/services/webflow-development/`, `/work/shopify-store-rebuild/`.

## Our agency site

Pages to have, each targeting one search intent:

| Page | Targets |
| --- | --- |
| Home | "AI web design agency", the brand name |
| One page per service | "WordPress development agency", "Webflow developer", "Shopify development", "custom React development", "AI automation agency" |
| One page per case study | The client's industry and the problem solved ("Shopify speed optimisation case study") |
| Process / pricing | "How much does a website cost", "website development process" |
| Blog | Questions buyers ask before hiring ("Webflow vs WordPress for a service business") |

- Case studies are our strongest proof and our best long-tail pages: problem, what we built, the measured result (PageSpeed before/after, leads, hours saved), with the client's permission.
- Target markets (for example the US, Canada, Australia) are shown through content: prices in the market's currency, time-zone overlap, case studies from that market, spelling for that audience. Don't build near-duplicate pages per country or city; that reads as doorway pages.
- Every service page links to the related case studies, and every case study links back to its service.

## Structured data (JSON-LD in the `<head>`)

| Page | Schema |
| --- | --- |
| Home | `Organization` (or `ProfessionalService`) with `name`, `url`, `logo`, `description`, `email`, `sameAs` links to LinkedIn, Clutch, GitHub and other profiles; give it an `@id` other pages can reference. Plus `WebSite`. |
| Service pages | `Service` with `provider` pointing at the organisation's `@id`, `serviceType` and `areaServed`. Plus `BreadcrumbList`. |
| Case studies and blog posts | `Article` with `author` (a real person), `datePublished`, `dateModified`, `image`. Plus `BreadcrumbList`. |
| Client sites for local businesses | `LocalBusiness` (or the closest subtype) with address, phone, hours, `geo` and `areaServed`, matching the Google Business Profile. |
| FAQ sections | `FAQPage` is optional. Google stopped showing FAQ rich results on 7 May 2026, but the markup is still valid and is still read to understand the page. If used, it must match the visible text exactly. |

Every value in the schema must also be visible on the page. Test with Google's Rich Results Test and the Schema.org validator before launch.

## Trust signals (E-E-A-T)

- Name the real people: founders and team on the About page, and the author on every case study and article.
- Show verifiable proof: client logos and testimonials with full name and company (with permission), Clutch or Google reviews, links to live sites we built.
- Keep the business name, email and profiles identical across the site, the schema and every directory profile.

## Content for search and AI answers

- Answer the main question in the first two sentences of a section. Short, direct answers are what AI Overviews and AI assistants quote.
- Use questions buyers actually ask as `h2`/`h3` headings and FAQ items.
- Write from experience: real numbers from our projects, screenshots, what went wrong and how we fixed it. Generic AI-written filler doesn't rank and doesn't win clients.
- Keep content in the HTML. Text loaded by JavaScript, in images or behind clicks other than `<details>` is harder for search engines to read. For React or Angular builds, render pages on the server or pre-render them (Next.js, Angular SSR) so the HTML arrives complete.

## Links and crawling

- Every navigation item is a real `<a href>` in the server-rendered HTML.
- Descriptive anchor text: "Webflow development services", not "click here".
- An XML sitemap listing every indexable page, referenced in `robots.txt`.
- No orphan pages: every page has at least one internal link pointing to it.
- Redirect old URLs with 301s when a site is rebuilt.
