# Header

The sticky site header: logo, crawlable main navigation, phone link, one CTA, and a mobile menu button below 1024px.

**You provide:** the logo (an inline SVG or an `<img>` with `width` and `height`, linked to the home page), up to six top-level nav links (for the agency: Services, Work, Process, About), a secondary link such as "See our work", and one CTA ("Book a call").

**Structure:** `a.skip-link` (first element in `<body>`) → `header.site-header` > `.container.site-header__inner` > logo + `nav.site-nav[aria-label="Main"]` + `.site-header__actions` (`.site-header__phone` link, `.btn.site-header__cta`, `button.menu-toggle`) → `div.mobile-menu[hidden]`.

Look: `color-black` bar, the wordmark in `font-heading` uppercase (white, with "D.A.D.Y" in `color-secondary`) until the logo file arrives, uppercase nav links in white that turn lime on hover and when current, and a lime `.btn--accent` CTA.

**Do**
- Keep the height fixed at `--header-height`. It never shrinks, grows or swaps on scroll, so it adds nothing to CLS.
- Make every nav item a real `<a href>` in the HTML, so crawlers can follow it without JavaScript. The mobile menu repeats the same links.
- Mark the current page with `aria-current="page"`.
- The toggle is a `<button>` with `aria-expanded` and `aria-controls`, 48×48px, labelled "Menu", and Escape closes the menu (about 15 lines of JavaScript, in the preview).
- On mobile the CTA goes in the menu as a full-width button. For local-business client sites, the secondary link is the phone number as a `tel:` link.
- A transparent header over a hero image needs an overlay that keeps `color-on-primary` text at 4.5:1 or more.

**Don't**
- Use headings (`h1`–`h6`) for the logo or nav items.
- Hide nav links behind hover-only dropdowns. If you need dropdowns, open them on click with `aria-expanded`.
- Load the menu from a script or an external widget.
