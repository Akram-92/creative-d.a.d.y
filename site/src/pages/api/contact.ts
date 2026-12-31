// Receives the partner call form and the contact page's form, checks them, and puts them in the queue that emails them to the studio (lib/queue.ts).
// The only page of the site that needs a running server.
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { choices, contactText, isUsPhone, MAX_PROJECT, MAX_TEXT, message, nda, project, text, TRAP, usDigits, usFormat } from '../../data/forms';
import { openMailbox, reason, type Job } from '../../lib/mailbox';

export const prerender = false;

const HOSTS = ['www.thecreativedady.com', 'thecreativedady.com'];
const MAX_BODY = 20_000; // bytes

// At most 5 emails in 10 minutes from one address. Kept in memory, so it starts afresh when the server restarts.
const LIMIT = 5, WINDOW = 10 * 60_000, sent = new Map<string, number[]>();
const tooMany = (who: string) => {
  const now = Date.now();
  for (const [k, times] of sent) if (times.every((t) => now - t > WINDOW)) sent.delete(k);
  return (sent.get(who) ?? []).filter((t) => now - t < WINDOW).length >= LIMIT;
};

type Answers = Map<string, string[]>;
async function read(request: Request): Promise<Answers> {
  const all: Answers = new Map();
  if (request.headers.get('content-type')?.includes('application/json')) {
    const data = await request.json();
    if (!Array.isArray(data)) throw new Error('not a list');
    for (const [k, v] of data) all.set(String(k), [...(all.get(String(k)) ?? []), String(v)]);
  } else for (const [k, v] of await request.formData()) all.set(k, [...(all.get(k) ?? []), typeof v === 'string' ? v : '']);
  return all;
}

export const POST: APIRoute = async ({ request, clientAddress, locals }) => {
  const script = !!request.headers.get('content-type')?.includes('application/json');
  let back = '/contact-us';
  // the page's script gets JSON; without JavaScript the browser shows a small page instead
  const reply = (status: number, note: string, errors?: Record<string, string>) => script
    ? Response.json({ ok: status === 200, message: note, errors }, { status })
    : new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Contact form</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0b;color:#fff;font:600 1.25rem/1.5 system-ui"><main style="max-width:34rem;padding:2rem"><p>${note}</p>${Object.values(errors ?? {}).map((e) => `<p>${e}</p>`).join('')}<p><a style="color:#cdff1a" href="${back}">Back to the form</a></p></main>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

  // Only our own pages may post here. (Astro's built-in check compares http/https too, which fails behind a host's proxy, so it is off in astro.config.mjs.)
  let from: URL | undefined;
  try { from = new URL(request.headers.get('origin') ?? ''); } catch { /* no origin */ }
  if (!from || !(HOSTS.includes(from.hostname) || from.host === request.headers.get('host'))) return reply(403, 'This form can only be sent from our website.');

  const size = Number(request.headers.get('content-length'));
  if (!size || size > MAX_BODY) return reply(413, 'That message is too long to send.');

  let answers: Answers;
  try { answers = await read(request); } catch { return reply(400, 'We could not read the form. Please try again.'); }
  const one = (name: string) => (answers.get(name)?.[0] ?? '').trim();

  const thanks = 'Thank you. We have your message. A person from our team will read it and reply by email.';
  if (one(TRAP)) return reply(200, thanks); // a robot: let it think it worked

  const contact = one('Form') === 'contact'; // anything else is a partner call
  if (!contact) back = '/book-a-partner-call';
  const body = contact ? message : project;

  const errors: Record<string, string> = {};
  for (const f of contact ? contactText : text) {
    const v = one(f.name);
    if (!v && f.optional) continue;
    if (!v || v.length > MAX_TEXT || /[\r\n]/.test(v) || (f.type === 'tel' && !isUsPhone(v)) || (f.type === 'email' && !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(v))) errors[f.id] = f.error;
  }
  const about = one(body.name);
  if (!about || about.replace(/\r\n/g, '\n').length > MAX_PROJECT) errors[body.id] = body.error;
  if (Object.keys(errors).length) return reply(422, 'Please check the marked fields.', errors);

  const who = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress;
  if (tooMany(who)) return reply(429, 'You have sent several requests in a short time. Please wait a few minutes, or email us.');

  const picked = contact ? [] : [...choices, nda].map((c): [string, string] => [c.name, (answers.get(c.name) ?? []).filter((v) => c.options.includes(v)).join(', ') || '(not answered)']);
  const phone = one('Phone') && `+1 ${usFormat(usDigits(one('Phone')))}`;
  const lead = { contact, name: one('Name'), email: one('Work email'), phone, agency: contact ? '' : one('Agency'), project: about, answers: picked };

  // The mail server needs about 20 seconds, so the form waits in a queue and the visitor gets an answer at once. lib/queue.ts sends the emails.
  const job: Job = { id: crypto.randomUUID(), lead };
  const queue = (env as { FORMS?: { send(job: Job): Promise<unknown> } }).FORMS;
  let saved = false;
  if (queue) try { await queue.send(job); saved = true; } catch (e) { console.error('Forms: the queue did not take a request, so it is sent directly.', reason(e)); }
  if (!saved) {
    const mailbox = openMailbox();
    if (!mailbox) return reply(503, 'Your message was not sent.');
    try { await mailbox.tellStudio(job); } catch (e) {
      mailbox.close();
      console.error('Forms: the email could not be sent.', reason(e));
      return reply(502, 'Your message was not sent.');
    }
    const thank = mailbox.thankSender(job).finally(mailbox.close), later = (locals as { cfContext?: { waitUntil(p: Promise<unknown>): void } } | undefined)?.cfContext;
    if (later) later.waitUntil(thank); else await thank; // nobody waits for it
  }
  sent.set(who, [...(sent.get(who) ?? []), Date.now()]);
  return reply(200, thanks);
};
