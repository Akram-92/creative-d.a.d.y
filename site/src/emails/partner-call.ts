// The two emails that follow a partner call request or a message from the contact page: `forStudio` tells us about it, `thankYou` goes to the sender.
// Email apps are old-fashioned: layout is done with tables, styles sit on each tag, and pictures are PNGs made by tools/make-email-images.mjs. See both at /email-preview while developing.
export type Mail = { subject: string; html: string; text: string };
export type Lead = { /** from the contact page's short form, which has no agency or answers */ contact: boolean; name: string; email: string; /** as +1 (212) 555-0123, or empty */ phone: string; agency: string; project: string; /** question and answer, in form order */ answers: [string, string][] };

const SITE = 'https://www.thecreativedady.com', INBOX = 'info@thecreativedady.com', PHONE = '+92 306 1109291';
const BLACK = '#0b0b0b', PANEL = '#161616', LINE = '#2e2e2e', LIME = '#cdff1a', WHITE = '#ffffff', SOFT = '#bdbdbd';
const FONT = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;";

/** Everything typed into the form passes through here before it goes into an email's HTML. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const mailto = (email: string) => `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
const table = (inner: string, more = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${more}>${inner}</table>`;
const p = (inner: string, style = '') => `<p style="margin:0;${FONT}font-size:16px;line-height:1.6;color:${WHITE};${style}">${inner}</p>`;
const h2 = (inner: string, color = WHITE) => `<h2 style="margin:0;${FONT}font-size:22px;line-height:1.3;font-weight:700;color:${color};word-break:break-word;">${inner}</h2>`;
const gap = (h: number) => `<div style="height:${h}px;line-height:${h}px;font-size:0;">&nbsp;</div>`;
/** Plain text on the black background. */
const words = (inner: string, padding: string) => `<tr><td class="pad" style="padding:${padding};">${inner}</td></tr>`;
/** A rounded panel with a little space around it. */
const panel = (inner: string, bg = PANEL, border = LINE) => `<tr><td class="edge" style="padding:0 16px 16px;">${table(`<tr><td class="in" bgcolor="${bg}" style="background:${bg};border:1px solid ${border};border-radius:16px;padding:28px;">${inner}</td></tr>`, 'style="border-collapse:separate;"')}</td></tr>`;
const button = (href: string, label: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${BLACK}" style="background:${BLACK};border-radius:99px;"><a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 26px;${FONT}font-size:16px;line-height:1.25;font-weight:700;color:${WHITE};text-decoration:none;">${label}&nbsp;&nbsp;<span style="color:${LIME};">&rarr;</span></a></td></tr></table>`;
const link = (href: string, label: string, color: string) => `<a href="${esc(href)}" target="_blank" style="color:${color};text-decoration:underline;">${label}</a>`;

/** The banner is a picture because email apps cannot load the headline font. Its words are also its alt text, for when pictures are off. */
const page = (title: string, preheader: string, banner: string, headline: string, rows: string[], assets: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${title}</title>
<style>
  :root { color-scheme: dark; }
  @media (max-width: 480px) {
    .pad { padding-left: 20px !important; padding-right: 20px !important; }
    .edge { padding-left: 10px !important; padding-right: 10px !important; }
    .in { padding: 24px 20px !important; }
    .half { display: block !important; width: 100% !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${BLACK};" bgcolor="${BLACK}">
<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>
${table(`<tr><td align="center" bgcolor="${BLACK}" style="background:${BLACK};padding:0 0 24px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
<tr><td><h1 style="margin:0;${FONT}font-size:32px;line-height:1.2;font-weight:700;color:${WHITE};"><img src="${assets}/images/email/${banner}.png" width="600" alt="${headline}" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:${WHITE};"></h1></td></tr>
${rows.join('\n')}
</table></td></tr>`)}
</body>
</html>`;

export function forStudio(lead: Lead, assets = SITE): Mail {
  const { contact, name, email, phone, agency, project, answers } = lead;
  const title = contact ? 'New website message' : 'New partner call request', body = contact ? 'Message' : 'Project';
  const cell = ([q, a]: [string, string]) => `<td class="half" width="50%" valign="top" style="padding:14px 12px 0 0;">${p(esc(q), `font-size:14px;color:${SOFT};`)}${p(esc(a), 'font-weight:700;')}</td>`;
  const pairs = answers.flatMap((_, i) => (i % 2 ? [] : [answers.slice(i, i + 2)]));
  return {
    subject: contact ? `Website message: ${name}` : `Partner call request: ${agency}`,
    text: [['Name', name], ['Work email', email], ['Phone', phone || '(not given)'], ...(agency ? [['Agency', agency]] : []), [body, `\n${project}`], ...answers].map(([q, a]) => `${q}: ${a}`).join('\n\n'),
    html: page(title, contact ? esc(name) : `${esc(name)}, ${esc(agency)}`, contact ? 'new-message' : 'new-request', title, [
      words('', '8px 0 0'),
      panel(`${h2(esc(name), BLACK)}${agency && p(esc(agency), `color:${BLACK};padding-top:4px;word-break:break-word;`)}${p(link(mailto(email), esc(email), BLACK), 'padding-top:4px;word-break:break-word;')}${phone ? p(link(`tel:${phone.replace(/[^\d+]/g, '')}`, esc(phone), BLACK), 'padding-top:4px;') : ''}${gap(20)}${button(`${mailto(email)}?subject=${encodeURIComponent(contact ? 'Your message to Creative D.A.D.Y' : 'Your partner call request')}`, 'Reply by email')}`, LIME, LIME),
      panel(`${h2(contact ? 'Their message' : 'The project')}${p(esc(project).replace(/\r?\n/g, '<br>'), 'padding-top:10px;word-break:break-word;')}`),
      ...(answers.length ? [panel(`${h2('Their answers')}${table(pairs.map((two) => `<tr>${two.map(cell).join('')}</tr>`).join(''))}`)] : []),
      words(p(`Sent from the form at ${link(SITE, 'thecreativedady.com', SOFT)}`, `font-size:14px;color:${SOFT};`), '12px 32px 0'),
    ], assets),
  };
}

const next = [
  ['landing', 'We read it', "We look at your agency's website."],
  ['nda', 'We sign your NDA', 'If you need one before sharing details.'],
  ['phone', 'We talk', 'A short call to understand the project.'],
  ['form', 'We write it down', 'You get a scope, a fixed price and a schedule.'],
];

/**
 * The form accepts any email address, so a stranger could use it to make us write to someone else. That is why this email
 * repeats nothing that was typed except a first name, and only when it looks like one.
 */
export function thankYou(name: string, contact: boolean, assets = SITE): Mail {
  const subject = contact ? 'We have your message' : 'We have your partner call request';
  const first = name.trim().split(/\s+/)[0] ?? '';
  const hello = /^\p{L}[\p{L}\p{M}'’-]{1,19}$/u.test(first) ? `Hi ${first},` : 'Hello,';
  const thanks = `Thank you for ${contact ? 'writing to us' : 'telling us about your project'}. A person from our team will read your message and reply by email.`;
  const add = 'Something to add? Just reply to this email.';
  const free = 'The call is free and there is no pressure to continue.';
  const hours = 'We are in the studio Monday to Friday, 10 AM to 7 PM Karachi time. US calls are booked for the Eastern morning.';
  const why = 'You received this email because this address was entered in a form on our website. If that was not you, you can ignore it.';
  const step = ([icon, t, d]: string[], i: number) => `<tr><td width="72" valign="middle" style="padding:${i ? 18 : 0}px 0 0;"><img src="${assets}/images/email/${icon}.png" width="56" height="56" alt="" style="display:block;border:0;"></td><td valign="middle" style="padding:${i ? 18 : 0}px 0 0;">${p(`${i + 1}. ${t}`, 'font-size:17px;line-height:1.4;font-weight:700;')}${p(d, `line-height:1.5;color:${SOFT};`)}</td></tr>`;
  return {
    subject,
    text: [hello, thanks, 'What happens next', next.map(([, t, d], i) => `${i + 1}. ${t}. ${d}`).join('\n'), free, add, hours, `Creative D.A.D.Y\n${INBOX}\n${PHONE} (phone and WhatsApp)\n${SITE}`, why].join('\n\n'),
    html: page(subject, 'A person from our team will read your message and reply by email.', 'thank-you', 'Thank you. We’re on it', [
      words(`${p(esc(hello), 'font-size:18px;font-weight:700;')}${p(thanks, 'font-size:18px;padding-top:8px;')}`, '20px 32px 32px'),
      panel(`${h2('What happens next')}${gap(22)}${table(next.map(step).join(''))}${gap(24)}${table(`<tr><td style="border-top:1px solid ${LINE};padding-top:18px;">${p(free)}</td></tr>`)}`),
      panel(`${h2(add, BLACK)}${p(hours, `color:${BLACK};padding-top:8px;`)}${gap(20)}${button(`${SITE}/white-label-partner-program`, 'See the partner program')}`, LIME, LIME),
      words(`${p(`<strong style="color:${WHITE};">Creative D.A.D.Y</strong><br>Park Avenue, Suite 714, Shahrah-e-Faisal, Karachi 75400, Pakistan<br>${link(`tel:${PHONE.replace(/ /g, '')}`, PHONE, SOFT)} (phone and WhatsApp)<br>${link(mailto(INBOX), INBOX, SOFT)}`, `font-size:14px;color:${SOFT};`)}${p(why, `font-size:14px;color:${SOFT};padding-top:16px;`)}`, '16px 32px 0'),
    ], assets),
  };
}
