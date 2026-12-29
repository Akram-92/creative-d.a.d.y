# FAQ

An accordion of questions and answers built on native `<details>` and `<summary>`: no JavaScript, keyboard-accessible by default, and the answers stay in the HTML where Google can read them.

**You provide:** a section heading, and question-and-answer pairs written the way customers ask them.

Structure: `.faq` > `details.faq__item` > `summary.faq__q` (question + `svg.faq__icon`) + `div.faq__a` (answer paragraphs).

**Do**
- Write the questions people actually search ("How long does a new website take?") and answer in the first sentence. Short, direct answers are what AI Overviews and featured snippets quote.
- Open the first item (`open`) so the section never looks empty.
- Put the FAQ near the bottom of service and location pages, under an `h2`.
- `FAQPage` JSON-LD is optional. Google stopped showing FAQ rich results on 7 May 2026, but the schema is still valid and Google and AI search still read it to understand the page. If you add it, its text must match the visible questions and answers word for word.

**Don't**
- Load answers with JavaScript or from another page.
- Reuse the same FAQ on every page. Tailor it to the service or location.
- Animate the answer's height; only the icon rotates.
