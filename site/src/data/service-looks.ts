// How each service and agency page looks. The words are in data/services/*.md; this file only picks icons, colours, highlights and visuals.
//   icons:    the four in the page's opening
//   marks:    the highlighted part of each heading, in page order: main heading, sections, questions, closing
//   sections: one entry for each section after the opening, in page order
//             tone   N black, L lime, V violet
//             cards  [icon, sample drawing] for each folder card
//             visual what stands beside the text (components/ServiceVisual.astro)
//             win    the table column to make stand out (0 is the first)
//             big    very large first column
import type { IconName } from './icons';
import type { SampleName } from './samples';

export type Visual =
  | { kind: 'words'; words: string[] }
  | { kind: 'flow'; steps: string[]; on: number }
  | { kind: 'code'; lines: string[]; on: number }
  | { kind: 'chat'; lines: string[] }
  | { kind: 'wires'; rows: { label: string; from: string; to: string; both?: boolean }[] }
  | { kind: 'versus'; pairs: [string, string][] }
  | { kind: 'range'; labels: [string, string] }
  | { kind: 'calendar' }
  | { kind: 'parts' }
  | { kind: 'icon'; icon: IconName };
export type SectionLook = { tone: 'N' | 'L' | 'V'; cards?: [IconName, SampleName | 'portal' | 'landing'][]; visual?: Visual; win?: number; big?: boolean };
export type Look = { icons: [IconName, IconName, IconName, IconName]; marks: string[]; sections: SectionLook[] };

const DEV = 'white-label-web-design', AUTO = 'white-label-ai-automation', FIND = 'white-label-ai-search-optimization';

export const looks: Record<string, Look> = {
  [AUTO]: {
    icons: ['chatbot', 'mail', 'calendar', 'crm'],
    marks: ['for US Agencies', 'White Label AI Automation?', 'Offer Your Clients?', 'Enough?', 'Stay in Control?', 'Tools', 'Automation Project Work?', 'AI Automation', 'Asking About AI?'],
    sections: [
      { tone: 'L' },
      { tone: 'N', cards: [['chatbot', 'chatbot'], ['form', 'form'], ['mail', 'email'], ['calendar', 'booking'], ['crm', 'crm']] },
      { tone: 'V', win: 2 },
      { tone: 'N', visual: { kind: 'words', words: ['Prices', 'Promises', 'Complaints'] } },
      { tone: 'L' },
      { tone: 'V' },
    ],
  },
  [FIND]: {
    icons: ['search', 'spark', 'schema', 'answer'],
    marks: ['for US Agencies', 'White Label AI Search Optimization?', 'SEO, AEO and GEO', 'Your Agency Offer?', 'Ranking in AI Overviews?', 'Safely Promise', 'Search Project Work?', 'AI Search', 'ChatGPT'],
    sections: [
      { tone: 'L' },
      { tone: 'V', big: true },
      { tone: 'N', cards: [['spark', 'geo'], ['tune', 'technical'], ['schema', 'schema'], ['answer', 'answer']] },
      { tone: 'L', visual: { kind: 'words', words: ['Open', 'Clear', 'Useful', 'Accurate'] } },
      { tone: 'N' },
      { tone: 'V' },
    ],
  },
  [`${DEV}/landing-page-design`]: {
    icons: ['landing', 'target', 'devices', 'tracking'],
    marks: ['for PPC Agencies', 'White Label Landing Page?', 'Landing Page Need?', 'Google Ads?', 'Project Work?', 'Landing Page?', 'Landing Page', 'One Campaign'],
    sections: [
      { tone: 'L' }, { tone: 'N' },
      { tone: 'V', visual: { kind: 'words', words: ['Landing page experience', 'Ad relevance', 'Expected click-through rate'] } },
      { tone: 'N' }, { tone: 'L', win: 2 },
    ],
  },
  [`${DEV}/conversion-tracking`]: {
    icons: ['tracking', 'target', 'server', 'crm'],
    marks: ['for Agencies', 'So Much for Agencies?', 'Set Up?', 'Server-Side Tracking?', 'Tracking Project Work?', 'Client\'s CRM?', 'From Agencies', 'Before Your Next Client Report'],
    sections: [
      { tone: 'L' }, { tone: 'N' },
      { tone: 'V', visual: { kind: 'flow', steps: ['The page', 'Your client\'s server', 'Google Ads'], on: 1 } },
      { tone: 'N' }, { tone: 'L', visual: { kind: 'versus', pairs: [['50', 'weak inquiries'], ['5', 'strong ones']] } },
    ],
  },
  [`${DEV}/ui-ux-design-systems`]: {
    icons: ['design', 'system', 'devices', 'landing'],
    marks: ['Figma Design Systems', 'White Label UI/UX Design?', 'Receive?', 'Your Client Need One?', 'Your Design Process?', 'Our Studio', 'UI/UX', 'Than Designers?'],
    sections: [{ tone: 'L' }, { tone: 'N' }, { tone: 'V', visual: { kind: 'parts' } }, { tone: 'N' }, { tone: 'L' }],
  },
  [`${DEV}/web-app-portal-development`]: {
    icons: ['portal', 'lock', 'dashboard', 'code'],
    marks: ['Customer Portal Development', 'White Label Web App Development?', 'Build?', 'Or Build It?', 'Under Control?', 'Security?', 'Web App', 'Never Built?'],
    sections: [
      { tone: 'L' },
      { tone: 'N', cards: [['portal', 'portal'], ['dashboard', 'dashboard'], ['calc', 'quote'], ['partner', 'staff']] },
      { tone: 'V' }, { tone: 'N' }, { tone: 'L', visual: { kind: 'icon', icon: 'lock' } },
    ],
  },
  [`${AUTO}/ai-chatbot-development`]: {
    icons: ['chatbot', 'chat', 'shield', 'crm'],
    marks: ['for Agencies', 'White Label AI Chatbot?', 'Each Chatbot?', 'Wrong Answers?', 'Contact Form?', 'Chatbot Project Work?', 'Chatbot', 'Ten Most Common Questions'],
    sections: [
      { tone: 'L' }, { tone: 'N' },
      { tone: 'V', visual: { kind: 'chat', lines: ['Can you tell me what is wrong with my knee?', 'I don\'t know. A person on our team can help.'] } },
      { tone: 'N', win: 1 }, { tone: 'V' },
    ],
  },
  [`${AUTO}/lead-capture-forms`]: {
    icons: ['form', 'route', 'bell', 'crm'],
    marks: ['Sort Every Inquiry', 'Smart Lead Capture Form?', 'the Form Do?', 'Lead Form Ask?', 'Smart Form Rules', 'Instant Estimate?', 'Form Project Work?', 'Lead Form', 'Tonight'],
    sections: [
      { tone: 'L' }, { tone: 'N' },
      { tone: 'V', visual: { kind: 'flow', steps: ['Type of project', 'A few details', 'Contact details'], on: 0 } },
      { tone: 'N' }, { tone: 'L', visual: { kind: 'range', labels: ['From', 'To'] } }, { tone: 'V' },
    ],
  },
  [`${AUTO}/email-follow-up-automation`]: {
    icons: ['mail', 'reply', 'clock', 'calendar'],
    marks: ['for Agencies', 'White Label Email Automation?', 'Your Client Automate?', 'Feel Human?', 'Email Project Work?', 'Business Email?', 'Email', 'Only One Reply?'],
    sections: [
      { tone: 'L' },
      { tone: 'N', cards: [['mail', 'confirm'], ['smile', 'welcome'], ['nda', 'update'], ['reply', 'followup'], ['calendar', 'appointment']] },
      { tone: 'V', visual: { kind: 'flow', steps: ['Quote sent', 'Follow-up', 'They reply', 'It stops'], on: 3 } },
      { tone: 'N' }, { tone: 'L', visual: { kind: 'words', words: ['Honest sender', 'Honest subject', 'Postal address', 'Way to opt out'] } },
    ],
  },
  [`${AUTO}/appointment-booking-automation`]: {
    icons: ['calendar', 'clock', 'bell', 'devices'],
    marks: ['for Agencies', 'for Your Clients?', 'Included?', 'Each Stage?', 'Your Reports?', 'Booking Project Work?', 'Booking', 'Phone Tag?'],
    sections: [{ tone: 'L' }, { tone: 'N' }, { tone: 'V' }, { tone: 'N', visual: { kind: 'calendar' } }, { tone: 'L' }],
  },
  [`${AUTO}/crm-integration`]: {
    icons: ['crm', 'pipeline', 'api', 'route'],
    marks: ['for HubSpot and GoHighLevel', 'Client\'s CRM?', 'Set Up?', 'an API and a Webhook?', 'Custom Integration?', 'CRM Project Work?', 'CRM', 'After the Lead'],
    sections: [
      { tone: 'L' },
      { tone: 'N', cards: [['crm', 'contact'], ['pipeline', 'pipeline'], ['route', 'routing'], ['api', 'api']] },
      { tone: 'V', visual: { kind: 'wires', rows: [{ label: 'Webhook', from: 'Form sent', to: 'CRM' }, { label: 'API', from: 'Website', to: 'CRM', both: true }] } },
      { tone: 'N' }, { tone: 'L' },
    ],
  },
  [`${FIND}/generative-engine-optimization`]: {
    icons: ['spark', 'answer', 'search', 'link'],
    marks: ['(Generative Engine Optimization)', 'Generative Engine Optimization?', 'Actually Work?', 'GEO Audit?', 'Different From SEO?', 'GEO Project Work?', 'GEO', 'With an AI Answer'],
    sections: [
      { tone: 'L' }, { tone: 'V', visual: { kind: 'words', words: ['Quotations', 'Statistics', 'Cited sources'] } },
      { tone: 'N' }, { tone: 'L', win: 2 }, { tone: 'V' },
    ],
  },
  [`${FIND}/technical-seo`]: {
    icons: ['tune', 'sitemap', 'gauge', 'search'],
    marks: ['for Agencies', 'White Label Technical SEO?', 'Check?', 'Whole Website?', 'Fixed First?', 'Project Work?', 'Technical SEO', 'the Longest?'],
    sections: [
      { tone: 'L' }, { tone: 'N' },
      { tone: 'V', visual: { kind: 'code', lines: ['robots.txt', '', 'User-agent: *', 'Disallow: /'], on: 3 } },
      { tone: 'N' }, { tone: 'L' },
    ],
  },
  [`${FIND}/schema-markup`]: {
    icons: ['schema', 'label', 'sitemap', 'link'],
    marks: ['Structured Data Services', 'Schema Markup?', 'Your Clients Need?', 'Improve Rankings?', 'Mistakes', 'Schema Project Work?', 'Schema', 'One Client Page'],
    sections: [
      { tone: 'L' }, { tone: 'V' },
      { tone: 'N', visual: { kind: 'code', lines: ['{', '  "@type": "Service",', '  "name": "…",', '  "provider": { … },', '  "areaServed": "…"', '}'], on: 1 } },
      { tone: 'L' }, { tone: 'V' },
    ],
  },
  [`${FIND}/answer-engine-optimization`]: {
    icons: ['answer', 'search', 'chat', 'nda'],
    marks: ['(Answer Engine Optimization)', 'Answer Engine Optimization?', 'Answer-First Page', 'Client\'s Website Answer?', 'Trustworthy?', 'AEO Project Work?', 'AEO', 'Always Ask'],
    sections: [
      { tone: 'L' }, { tone: 'V', win: 2 }, { tone: 'N' },
      { tone: 'L', visual: { kind: 'words', words: ['Short sentences', 'Familiar words'] } }, { tone: 'V' },
    ],
  },
  // For agencies
  'agencies/ppc-agencies': {
    icons: ['target', 'landing', 'tracking', 'crm'],
    marks: ['PPC and Paid Social Agencies', 'Still Lose Clients?', 'Your Offer?', 'Complaining About?', 'First Project Run?', 'PPC Agencies', 'Most Frustrating Account'],
    sections: [
      { tone: 'L' }, { tone: 'N', cards: [['landing', 'landing'], ['bell', 'routing'], ['search', 'geo']] },
      { tone: 'V', win: 2 }, { tone: 'L' },
    ],
  },
  'agencies/seo-agencies': {
    icons: ['search', 'tune', 'schema', 'gauge'],
    marks: ['for SEO Agencies', 'Get Stuck?', 'Off Your List?', 'What?', 'Without Overpromising?', 'First Project Run?', 'SEO Agencies', 'Gathering Dust?'],
    sections: [
      { tone: 'L' }, { tone: 'N', cards: [['tune', 'technical'], ['code', 'landing'], ['form', 'form']] }, { tone: 'V' },
      { tone: 'N', visual: { kind: 'words', words: ['An audit', 'Clear fixes', 'Regular checks'] } }, { tone: 'L' },
    ],
  },
  'agencies/web-design-agencies': {
    icons: ['design', 'code', 'devices', 'system'],
    marks: ['Design and Branding Agencies', 'Overflow Development?', 'Your Designs?', 'Send Us?', 'True to the Design?', 'Design Agencies', 'Waiting for a Developer?'],
    sections: [
      { tone: 'L' }, { tone: 'N', cards: [['devices', 'landing'], ['chatbot', 'booking'], ['schema', 'schema']] },
      { tone: 'L' }, { tone: 'V', visual: { kind: 'parts' } },
    ],
  },
  'client-industries': {
    icons: ['clinic', 'agency', 'home', 'dashboard'],
    marks: ['High-Value Industries', 'Best Fit', 'Each Industry Need?', 'Offer First?', 'Work Together?', 'Client Industry', 'Client Like This?'],
    sections: [
      { tone: 'L' }, { tone: 'N', cards: [['clinic', 'clinic'], ['agency', 'builder'], ['home', 'trades'], ['dashboard', 'saas']] },
      { tone: 'V', win: 1 }, { tone: 'L', visual: { kind: 'flow', steps: ['Web design', 'AI automation', 'AI search'], on: 0 } },
    ],
  },
};
