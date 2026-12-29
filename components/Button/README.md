# Button

The one call-to-action control: `.btn` on an `<a href>` when it goes somewhere, on a `<button>` when it does something on the page.

**You provide:** the element (`a` or `button`), a label that says where it goes or what it does, an optional leading SVG icon with `aria-hidden="true"`.

| Variant | Class | Use |
| --- | --- | --- |
| Primary | `.btn` | The single main action of a section ("Get a free site audit"). One per view. |
| Accent | `.btn .btn--accent` | A second action that must stand out, usually "Book a strategy call". `color-secondary-dark` fill, 7.0:1. |
| Ghost | `.btn .btn--ghost` | Secondary actions ("See our work"). Border `color-border-strong` (3.6:1). |
| On dark | `.btn .btn--on-dark` | The primary action inside `.section--dark` or the footer. |
| Disabled | `disabled` or `aria-disabled="true"` | While a form is sending. Never hide why it is disabled. |

**Do**
- Keep the minimum size: `--tap-min` (48px) high, with at least `space-xs` between neighbouring buttons.
- Write labels that work out of context, so screen-reader link lists and Google's anchor-text signal both make sense: "View Webflow development", not "Learn more".
- Booking buttons link to your own booking page; load a scheduler embed (Calendly, Cal.com) only on that page, never site-wide.

**Don't**
- Put a click handler on a `<div>` or `<span>`.
- Remove the focus ring: every button shows the `color-focus` ring on `:focus-visible`.
- Animate size or shadow. The only motion is a colour change and a 1px press on `:active`.
