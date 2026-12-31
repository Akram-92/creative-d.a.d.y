// Sends the emails that follow a form, through the studio's mailbox. Used by src/worker.ts (from the queue)
// and by pages/api/contact.ts (straight away, if the queue cannot take a request).
// Mailbox settings come from the environment, never from the code: see .env.example.
import { getSecret } from 'astro:env/server';
import { connect } from 'node:tls';
import nodemailer from 'nodemailer';
import { forStudio, thankYou, type Lead } from '../emails/partner-call';

/** A form that is waiting in the queue. `id` stays the same when it is tried again. */
export type Job = { id: string; lead: Lead };

const INBOX = 'info@thecreativedady.com';
/** What went wrong, without anything the sender typed. */
export const reason = (e: unknown) => (e instanceof Error ? e.message : String(e)).replace(/[^\s<>]+@[^\s<>]+/g, '(address)');

/** Opens the mailbox, or gives nothing when its settings are missing. */
export function openMailbox() {
  const host = getSecret('SMTP_HOST'), user = getSecret('SMTP_USER'), pass = getSecret('SMTP_PASS'), port = Number(getSecret('SMTP_PORT') ?? 465);
  if (!host || !user || !pass) { console.error('Forms: SMTP_HOST, SMTP_USER and SMTP_PASS are not all set.'); return; }
  const local = host === '127.0.0.1' || host === 'localhost'; // a test mailbox on this computer
  // On Workers the mail server's certificate only passes when we connect by name. nodemailer connects by IP address, so we open the connection for it.
  const getSocket = (_: unknown, done: (error: Error | null, socket?: object) => void) => {
    const socket = connect({ host, port, servername: host }, () => { socket.off('error', done); done(null, { connection: socket, secured: true }); });
    socket.once('error', done);
  };
  // Titan takes about 20 seconds to answer a new connection, so the limits are generous and all emails share one connection.
  const mail = nodemailer.createTransport({ pool: true, maxConnections: 1, ...(port === 465 && { getSocket }), host, port, secure: port === 465, requireTLS: port !== 465 && !local, auth: { user, pass }, connectionTimeout: 40_000, greetingTimeout: 40_000, socketTimeout: 40_000 });
  return {
    /** Tells the studio. Fails if the email is not accepted. */
    tellStudio: ({ id, lead }: Job) => mail.sendMail({
      messageId: `<${id}@${user.split('@')[1]}>`, // the same on every try, so mail apps can spot a copy
      from: { name: 'Creative D.A.D.Y website', address: user },
      to: getSecret('CONTACT_TO') || INBOX,
      replyTo: { name: lead.name, address: lead.email },
      ...forStudio(lead),
    }),
    /** Thanks the sender. Never fails: the request has reached us, so a problem here is only logged. */
    thankSender: ({ lead }: Job) => mail.sendMail({ from: { name: 'Creative D.A.D.Y', address: user }, to: { name: '', address: lead.email }, headers: { 'Auto-Submitted': 'auto-replied' }, ...thankYou(lead.name, lead.contact) })
      .then(() => {}, (e: unknown) => console.error('Forms: the thank-you email could not be sent.', reason(e))),
    close: () => mail.close(),
  };
}
