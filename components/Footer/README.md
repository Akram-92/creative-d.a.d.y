# Footer

The site footer on `color-dark`: the business name and contact details in an `<address>`, crawlable link columns to every service, and the legal line.

**You provide:** the business name exactly as it appears in the `Organization` schema and on LinkedIn and Google Business Profile, a one-line description, contact links, two or three link columns, and the copyright line.

**Do**
- Keep the business name and contact details identical everywhere: the footer, the contact page, the schema and every profile.
- Put the contact details in `<address>`. Email as a `mailto:` link; for local-business client sites, also the street address and a `tel:` phone link (name, address and phone, NAP, must match the Google Business Profile character for character).
- Use `nav[aria-label]` for each link column; column titles are `<p class="site-footer__title">`, not headings.
- Link every service page here: these internal links help Google find and weigh them.
- Text: `color-on-dark-muted` (9.4:1) for copy, `color-on-primary` for links.

**Don't**
- Stuff the footer with keyword lists, or lists of every city or country you want to rank in.
- Load a map, chat widget or social feed here on page load.
