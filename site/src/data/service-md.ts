// Reads the service pages' text from data/services/*.md, exactly as written there. To change a page's words, edit its .md file.
// "LAYOUT" labels only say what kind of section follows; they are never shown.
const files = import.meta.glob('./services/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const HOME = 'https://www.thecreativedady.com';

export type Table = { head: string[]; rows: string[][] };
export type Section = {
  title: string; paras: string[]; bullets: string[]; steps: string[]; items: { title: string; text: string }[]; table?: Table;
  after: string[]; // paragraphs below a list or a table
};

const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** Bold text and links to HTML. Our own links become paths; other sites open in a new tab. */
export const inline = (t: string) => esc(t.trim())
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => url.startsWith(HOME)
    ? `<a href="${url.slice(HOME.length) || '/'}">${label}</a>`
    : `<a href="${url}" target="_blank" rel="noopener">${label}<span class="visually-hidden"> (opens in a new tab)</span></a>`)
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const cells = (row: string) => row.replace(/^\|\s?|\s?\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function section(title: string, body: string): Section {
  const s: Section = { title, paras: [], bullets: [], steps: [], items: [], after: [] };
  for (const block of body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean)) {
    const lines = block.split('\n');
    if (block.startsWith('### ')) s.items.push({ title: lines[0].slice(4), text: lines.slice(1).join(' ') });
    else if (block.startsWith('|')) { const [head, , ...rows] = lines.map(cells); s.table = { head, rows }; }
    else if (block.startsWith('- ')) s.bullets.push(...lines.map((l) => l.slice(2)));
    else if (/^1\. /.test(block)) s.steps.push(...lines.map((l) => l.replace(/^\d+\. /, '')));
    else (s.table || s.bullets.length || s.steps.length ? s.after : s.paras).push(lines.join(' '));
  }
  return s;
}

export function readPage(name: string) {
  const raw = files[`./services/${name}.md`]?.replace(/\r/g, '');
  if (!raw) throw new Error(`No text file for ${name}`);
  const field = (key: RegExp) => { const row = raw.split('\n').find((l) => l.startsWith('|') && key.test(cells(l)[0])); if (!row) throw new Error(`${name}: no ${key}`); return cells(row)[1]; };
  const [hero, ...rest] = raw.split(/^\*\*\[SECTION .*\]\*\*$/m).slice(1);
  const button = /^\*\*\[Button\] \[([^\]]+)\]\(([^)]+)\)\*\*$/m;
  const sections = rest.map((part) => {
    const [, title] = part.match(/^## (.+)$/m)!;
    return section(title, part.replace(/^## .+$/m, '').replace(button, ''));
  });
  const final = sections.pop()!, faq = sections.pop()!;
  if (!faq.items.length || !final.paras.length) throw new Error(`${name}: expected questions, then a closing section`);
  const [, label, href] = hero.match(button)!;
  return {
    url: field(/^URL$/).replace(/`/g, ''), title: field(/^Title tag/), description: field(/^Meta description/),
    h1: hero.match(/^# (.+)$/m)![1], lead: hero.replace(/^# .+$/m, '').replace(button, '').trim(),
    button: { label, href: href.slice(HOME.length) }, sections, faq, final,
  };
}
