// Receives the partner call form and emails it to the studio. The only part of the site that needs a running server.
// Mailbox settings come from the environment, never from the code: see .env.example.
import type { APIRoute } from 'astro';
import { getSecret } from 'astro:env/server';
import { connect } from 'node:tls';
import nodemailer from 'nodemailer';
import { choices, MAX_PROJECT, MAX_TEXT, nda, project, text, TRAP } from '../../data/partner-form';

export const prerender = false;

const INBOX = 'info@thecreativedady.com';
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

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const script = !!request.headers.get('content-type')?.includes('application/json');
  // the page's script gets JSON; without JavaScript the browser shows a small page instead
  const reply = (status: number, message: string, errors?: Record<string, string>) => script
    ? Response.json({ ok: status === 200, message, errors }, { status })
    : new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Partner call request</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0b0b;color:#fff;font:600 1.25rem/1.5 system-ui"><main style="max-width:34rem;padding:2rem"><p>${message}</p>${Object.values(errors ?? {}).map((e) => `<p>${e}</p>`).join('')}<p><a style="color:#cdff1a" href="/contact-us">Back to the contact page</a></p></main>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } });

  // Only our own pages may post here. (Astro's built-in check compares http/https too, which fails behind a host's proxy, so it is off in astro.config.mjs.)
  let from: URL | undefined;
  try { from = new URL(request.headers.get('origin') ?? ''); } catch { /* no origin */ }
  if (!from || !(HOSTS.includes(from.hostname) || from.host === request.headers.get('host'))) return reply(403, 'This form can only be sent from our website.');

  const size = Number(request.headers.get('content-length'));
  if (!size || size > MAX_BODY) return reply(413, 'That message is too long to send.');

  let answers: Answers;
  try { answers = await read(request); } catch { return reply(400, 'We could not read the form. Please try again.'); }
  const one = (name: string) => (answers.get(name)?.[0] ?? '').trim();

  const thanks = 'Thank you. Your request has been sent. A person from our team will read it and reply by email.';
  if (one(TRAP)) return reply(200, thanks); // a robot: let it think it worked

  const errors: Record<string, string> = {};
  for (const f of text) {
    const v = one(f.name);
    if (!v || v.length > MAX_TEXT || /[\r\n]/.test(v) || (f.type === 'email' && !/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(v))) errors[f.id] = f.error;
  }
  const about = one(project.name);
  if (!about || about.replace(/\r\n/g, '\n').length > MAX_PROJECT) errors[project.id] = project.error;
  if (Object.keys(errors).length) return reply(422, 'Please check the marked fields.', errors);

  const who = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || clientAddress;
  if (tooMany(who)) return reply(429, 'You have sent several requests in a short time. Please wait a few minutes, or email us.');

  const picked = [...choices, nda].map((c) => [c.name, (answers.get(c.name) ?? []).filter((v) => c.options.includes(v)).join(', ') || '(not answered)']);
  const lines = [...text.map((f) => [f.name, one(f.name)]), ...picked.slice(0, -1), [project.name, `\n${about}`], picked.at(-1)!];

  const host = getSecret('SMTP_HOST'), user = getSecret('SMTP_USER'), pass = getSecret('SMTP_PASS'), port = Number(getSecret('SMTP_PORT') ?? 465);
  if (!host || !user || !pass) { console.error('Contact form: SMTP_HOST, SMTP_USER and SMTP_PASS are not all set.'); return reply(503, 'Your request was not sent.'); }
  try {
    const local = host === '127.0.0.1' || host === 'localhost'; // a test mailbox on this computer
    // On Workers the mail server's certificate only passes when we connect by name. nodemailer connects by IP address, so we open the connection for it.
    const getSocket = (_: unknown, done: (error: Error | null, socket?: object) => void) => {
      const socket = connect({ host, port, servername: host }, () => { socket.off('error', done); done(null, { connection: socket, secured: true }); });
      socket.once('error', done);
    };
    // Titan can take 20 seconds to answer a new connection, so the limits are generous.
    const mail = nodemailer.createTransport({ ...(port === 465 && { getSocket }), host, port, secure: port === 465, requireTLS: port !== 465 && !local, auth: { user, pass }, connectionTimeout: 40_000, greetingTimeout: 40_000, socketTimeout: 40_000 });
    await mail.sendMail({
      from: { name: 'Creative D.A.D.Y website', address: user },
      to: getSecret('CONTACT_TO') || INBOX,
      replyTo: { name: one('Name'), address: one('Work email') },
      subject: `Partner call request: ${one('Agency')}`,
      text: lines.map(([k, v]) => `${k}: ${v}`).join('\n\n'),
    });
  } catch (e) {
    console.error('Contact form: the email could not be sent.', e instanceof Error ? e.message : e);
    return reply(502, 'Your request was not sent.');
  }
  sent.set(who, [...(sent.get(who) ?? []), Date.now()]);
  return reply(200, thanks);
};
