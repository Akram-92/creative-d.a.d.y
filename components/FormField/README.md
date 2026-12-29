# FormField

A labelled input with optional hint and error text: the building block of every contact, audit-request and project-brief form.

**You provide:** a unique `id`, the visible label text, the right `type` and `autocomplete` value, and, when needed, hint or error text linked with `aria-describedby`.

Structure: `.field` > `label.field__label` + `input|select|textarea.field__input` + optional `p.field__hint` / `p.field__error`.

**Do**
- Always show a visible `<label for>`. Placeholders never replace labels.
- Use real input types and autocomplete tokens: `type="email" autocomplete="email"`, `type="url" autocomplete="url"`, `type="tel" autocomplete="tel"`, `autocomplete="name"`, `autocomplete="organization"`. Autofill makes forms faster to complete.
- Keep the input font at `text-base` (16px) so iOS does not zoom on focus.
- On error set `aria-invalid="true"`, show `.field__error` with its icon and a sentence that says how to fix it, and link it with `aria-describedby`.
- Mark required fields with the `*` (hidden from screen readers) plus the `required` attribute.

**Don't**
- Signal an error by the red border alone: the icon and text are required.
- Ask for more than you need. Every extra field lowers the completion rate; collect budget and scope on the call or in a follow-up automation.
- Load a third-party form script above the fold. Embed forms lower on the page or load them on interaction.
