// The questions of the site's two forms: the partner call page (pages/book-a-partner-call.astro) and the shorter one on the contact page.
// Shared with the code that receives them (pages/api/contact.ts).
// `name` is also the line the answer gets in the email.
export const text = [
  { id: 'name', name: 'Name', label: 'Name', type: 'text', autocomplete: 'name', placeholder: 'Your full name', error: 'Enter your name.' },
  { id: 'email', name: 'Work email', label: 'Work email', type: 'email', autocomplete: 'email', placeholder: 'name@agency.com', error: 'Enter a full email address, like name@agency.com.' },
  { id: 'phone', name: 'Phone', label: 'US phone number', type: 'tel', autocomplete: 'tel', optional: true, placeholder: '(___) ___-____', error: 'Enter a 10-digit US phone number, like (212) 555-0123, or leave this empty.' },
  { id: 'agency', name: 'Agency', label: 'Agency name and website', type: 'text', autocomplete: 'organization', placeholder: 'Agency name, agency.com', error: 'Enter your agency name and website.' },
];
const kind = { type: 'radio', name: 'Agency type', label: 'What type of agency are you?', hint: 'Choose one', options: ['PPC or paid social', 'SEO or content', 'Web design or branding', 'Full service', 'Other'] };
const need = { type: 'checkbox', name: 'Needs', label: 'What do you need?', hint: 'Choose any', options: ['Custom website', 'Landing page', 'Web app or portal', 'AI chatbot or automation', 'Booking or CRM connection', 'SEO and AI search', 'Not sure yet'] };
const way = { type: 'radio', name: 'How to work', label: 'How would you like to work?', hint: 'Choose one', options: ['One test project', 'Regular projects', 'A dedicated team member', 'Not sure yet'] };
export const project = { id: 'project', name: 'Project', placeholder: 'For example: a landing page for a dental client, ready in three weeks', error: 'Tell us a little about the project or problem.' };
export const nda = { type: 'radio', name: 'NDA first', label: 'Do you need an NDA first?', hint: '', options: ['Yes', 'No'] };
export const choices = [kind, need, way];
/** The contact page asks for less: no agency, and a message instead of a project. */
export const contactText = text.filter((f) => f.id !== 'agency');
export const message = { id: 'message', name: 'Message', placeholder: 'How can we help?', error: 'Write a short message.' };

/** The ten digits of a US number, without the country code. More or fewer come back as they are. */
export const usDigits = (v: string) => v.replace(/\D/g, '').replace(/^1/, '');
/** Puts up to ten digits into (212) 555-0123, as far as they go. */
export const usFormat = (d: string) => (d.length > 6 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `(${d.slice(0, 3)}) ${d.slice(3)}` : d && `(${d}`);
/** True for a possible US number: area code and exchange start with 2 to 9 and are not service codes such as 911. */
export const isUsPhone = (v: string) => /^[\d\s()+.-]+$/.test(v) && !/^\s*\+(?!\s*1)/.test(v) && /^[2-9](?!11)\d\d[2-9](?!11)\d\d\d{4}$/.test(usDigits(v));

export const MAX_TEXT = 150, MAX_PROJECT = 1200;
/** A field people never see. Programs that fill in every box give themselves away with it. */
export const TRAP = 'Fax';
