# Breadcrumbs

The trail from the home page to the current page, shown under the header on every inner page and paired with `BreadcrumbList` structured data.

**You provide:** the ancestor pages (name and URL) and the current page's name.

Structure: `nav.breadcrumbs[aria-label="Breadcrumb"]` > `ol` > `li` > `a` for ancestors, and `span[aria-current="page"]` for the current page (not a link).

**Pair it with JSON-LD** in the page `<head>` (same names, absolute URLs):

```html
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
 {"@type":"ListItem","position":1,"name":"Home","item":"https://example.com/"},
 {"@type":"ListItem","position":2,"name":"Services","item":"https://example.com/services/"},
 {"@type":"ListItem","position":3,"name":"Webflow development"}]}
</script>
```

**Do**
- Match the site's real URL structure; breadcrumbs are internal links that help Google understand hierarchy.
- Keep link targets at least 44px high (`.breadcrumbs a` sets this).

**Don't**
- Show breadcrumbs on the home page.
- Use a separator character that screen readers announce: the `/` comes from CSS.
