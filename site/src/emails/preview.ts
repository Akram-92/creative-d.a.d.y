// Shows the emails with made-up answers at /email-preview. Added in astro.config.mjs for `astro dev` only, so it is never on the live site. Sends nothing.
import type { APIRoute } from 'astro';
import { forStudio, thankYou } from './partner-call';

export const prerender = false;

export const GET: APIRoute = ({ url }) => {
  const mails = {
    customer: thankYou('Sarah Miller', false, url.origin),
    writer: thankYou('Sarah Miller', true, url.origin),
    message: forStudio({ contact: true, name: 'Sarah Miller', email: 'sarah@example.com', phone: '+1 (212) 555-0123', agency: '', project: 'Hello, do you also take over websites that another studio built?', answers: [] }, url.origin),
    studio: forStudio({
      contact: false, name: 'Sarah Miller', email: 'sarah@example.com', phone: '+1 (212) 555-0123', agency: 'Example Agency, example.com',
      project: 'We run ads for a roofing company in Texas. Their landing page is slow and few visitors ask for a quote.\n\nWe need a new page and a form that sends leads to their CRM.',
      answers: [['Agency type', 'PPC or paid social'], ['Needs', 'Landing page, Booking or CRM connection'], ['How to work', 'One test project'], ['NDA first', 'Yes']],
    }, url.origin),
  };
  const show = url.searchParams.get('show');
  const html = show && show in mails ? mails[show as keyof typeof mails].html : `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Email preview</title>
<body style="margin:0;padding:24px;background:#d9d9d9;color:#0b0b0b;font:16px/1.5 system-ui"><h1 style="margin:0 0 16px;font-size:24px">Email preview</h1><div style="display:flex;flex-wrap:wrap;gap:32px">
${([['customer', 'Partner call: thank-you to the customer'], ['studio', 'Partner call: notification to you'], ['writer', 'Contact page: thank-you to the customer'], ['message', 'Contact page: notification to you']] as const).map(([k, t]) => `<section style="width:640px;max-width:100%"><h2 style="margin:0;font-size:18px">${t}</h2><p style="margin:0 0 12px">Subject: ${mails[k].subject} · <a href="?show=${k}">Open on its own</a></p><iframe title="${t}" src="?show=${k}" style="width:100%;height:1180px;border:0"></iframe></section>`).join('')}
</div></body></html>`;
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
};
