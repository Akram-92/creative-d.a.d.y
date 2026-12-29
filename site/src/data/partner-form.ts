// The partner call form's questions, shared by the page (contact-us.astro) and the code that receives it (pages/api/contact.ts).
// `name` is also the line the answer gets in the email.
export const text = [
  { id: 'name', name: 'Name', label: 'Name', type: 'text', autocomplete: 'name', error: 'Enter your name.' },
  { id: 'email', name: 'Work email', label: 'Work email', type: 'email', autocomplete: 'email', error: 'Enter a full email address, like name@agency.com.' },
  { id: 'agency', name: 'Agency', label: 'Agency name and website', type: 'text', autocomplete: 'organization', error: 'Enter your agency name and website.' },
];
const kind = { type: 'radio', name: 'Agency type', label: 'What type of agency are you?', hint: 'Choose one', options: ['PPC or paid social', 'SEO or content', 'Web design or branding', 'Full service', 'Other'] };
const need = { type: 'checkbox', name: 'Needs', label: 'What do you need?', hint: 'Choose any', options: ['Custom website', 'Landing page', 'Web app or portal', 'AI chatbot or automation', 'Booking or CRM connection', 'SEO and AI search', 'Not sure yet'] };
const way = { type: 'radio', name: 'How to work', label: 'How would you like to work?', hint: 'Choose one', options: ['One test project', 'Regular projects', 'A dedicated team member', 'Not sure yet'] };
export const project = { id: 'project', name: 'Project', error: 'Tell us a little about the project or problem.' };
export const nda = { type: 'radio', name: 'NDA first', label: 'Do you need an NDA first?', hint: '', options: ['Yes', 'No'] };
export const choices = [kind, need, way];

export const MAX_TEXT = 150, MAX_PROJECT = 1200;
/** A field people never see. Programs that fill in every box give themselves away with it. */
export const TRAP = 'Fax';
