# Accessibility

The baseline is WCAG 2.2 AA. Lighthouse Accessibility 100 is the floor, not the goal: also test with a keyboard and a screen reader.

## Structure

- `<html lang>` set; one `<header>`, `<nav aria-label="Main">`, `<main id="main">` and `<footer>` per page.
- A "Skip to content" link (`.skip-link`) is the first focusable element and jumps to `#main`.
- Headings in order, one `h1`. Lists are `<ul>`/`<ol>`; addresses are `<address>`.

## Colour and contrast

- Text 4.5:1; text 24px+ (or 18.5px+ bold) 3:1; input edges, icons and focus rings 3:1. Every pair this system uses is listed with its ratio in the colour tokens' usage notes.
- Colour is never the only signal: errors carry an icon and text, links in body text are underlined, the current nav item is underlined.

## Keyboard and focus

- Everything works with Tab, Shift+Tab, Enter, Space and Escape, in a logical order.
- The `color-focus` ring shows on `:focus-visible` on every interactive element. Never `outline: none` without a replacement.
- The mobile menu button uses `aria-expanded` and `aria-controls`; Escape closes the menu and returns focus to the button.

## Targets and text

- Tap targets at least 48×48px (`tap-min`), at least 8px apart.
- Body text at least 16px; inputs at least 16px. Pages work at 200% zoom and at 320px wide with no horizontal scroll.

## Images and media

- Every informative image has `alt` that says what it shows; decorative images use `alt=""`; icons next to text use `aria-hidden="true"`.
- No text inside images except logos.
- Videos have captions; nothing autoplays with sound.

## Forms

- Every field has a visible `<label>`, the right `type` and `autocomplete`, and errors linked with `aria-describedby` and `aria-invalid="true"`.
- Required fields use the `required` attribute and a visible marker.

## Motion

- `prefers-reduced-motion: reduce` turns transitions and animations off (in `bundle.css`).
- Nothing flashes more than three times a second; no parallax on content.
