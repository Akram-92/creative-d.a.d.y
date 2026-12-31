// Works through the forms waiting in the queue: emails each one to the studio, then thanks the sender.
// If the mailbox has a problem, the form goes back in the queue and is tried again: after 1, 2, 4, 8... minutes, then every hour.
import { openMailbox, reason, type Job } from './mailbox';

/** The same number as in cloudflare.config.ts. (It cannot be shared: the local server will not load a file that the config also uses.)
    Cloudflare's free plan keeps a form for 24 hours; these tries take about 20. */
const MAX_RETRIES = 25;

type Waiting = { body: Job; attempts: number; ack(): void; retry(options?: { delaySeconds?: number }): void };

export async function deliver(batch: { messages: readonly Waiting[] }) {
  const again = (m: Waiting, why: string) => {
    // the id finds the form in Cloudflare's logs; what the sender typed is never logged
    console.error(m.attempts > MAX_RETRIES ? `Forms: GAVE UP on request ${m.body.id}.` : `Forms: request ${m.body.id} not sent yet, try ${m.attempts}.`, why);
    m.retry({ delaySeconds: Math.min(60 * 2 ** (m.attempts - 1), 3600) });
  };
  const mailbox = openMailbox();
  if (!mailbox) { for (const m of batch.messages) again(m, 'The mailbox settings are missing.'); return; }
  try {
    for (const m of batch.messages) {
      try { await mailbox.tellStudio(m.body); } catch (e) { again(m, reason(e)); continue; }
      m.ack(); // from here on it must not be sent again
      await mailbox.thankSender(m.body);
    }
  } finally { mailbox.close(); }
}
