# Card

A linked content card for services, case studies and blog posts, laid out in a `.card-grid`.

**You provide:** an optional image in `.card__media`, a title with exactly one link in `.card__title`, a short description, and an optional "more" line.

**Variants:** `.card` (white, dark 2px edge), `.card--lime`, `.card--dark`, `.card--violet`. Alternate them in a row the way the brand stacks colour slabs; each sets its own text colours and focus ring.

**How it works:** the title link stretches over the whole card (`::before`), so the card is one tap target and one link. Screen readers and Google read a single, descriptive anchor ("AI automation") rather than three links to the same URL.

**Do**
- Use the heading level that fits the page outline: `h2` when the cards are the section's main items, `h3` under a section `h2`. The look comes from `.card__title`, not the tag.
- Give images `width`, `height`, `loading="lazy"`, `decoding="async"` and a real `alt` (cards are below the fold). `.card__media` reserves a 16:10 box, so nothing shifts.
- Mark the "more" line `aria-hidden="true"`: it repeats the title.
- Keep descriptions to one or two sentences. On case-study cards, lead with the result ("Load time cut from 4.8s to 1.6s").

**Don't**
- Add a second link or button inside the card: it fights the stretched link.
- Animate `box-shadow`. The hover lift is a 4px `transform` only.
- Use a coloured left border as decoration.
