// The drawings on the paper sheets of the green folders, 300 x 175 (see components/SampleSheet.astro).
// They are illustrations, not client work: no client names, no results.
const N = '#0b0b0b', V = '#4338ca', L = '#cdff1a', S = '#a5b4fc', G = '#e4e4e4', P = '#f0f0f0';
const box = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const ring = (x: number, y: number, w: number, h: number, r = 0, c = N) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${c}" stroke-width="2"/>`;
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const text = (x: number, y: number, t: string, size = 10.5, fill = N, more = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${t}</text>`;
const mid = 'text-anchor="middle"';
const line = (d: string, c = N, w = 2, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
const tick = (x: number, y: number, c = N) => line(`M${x} ${y}l4 4 8-8`, c, 2.5);

const mail = (subject: string, body: string) =>
  box(0, 0, 300, 34, N) + dot(24, 17, 8, L) + box(40, 13, 62, 7, '#fff') + box(250, 13, 34, 7, '#5c5c5c') + text(16, 66, subject, 21, N, 'class="shout"') + body;

export const samples = {
  // AI automation
  chatbot: box(0, 0, 300, 34, N) + dot(24, 17, 8, L) + text(40, 21, 'Ask us anything', 11, '#fff')
    + box(16, 48, 150, 28, P, 8) + text(28, 66, 'Do you work on Saturdays?')
    + box(122, 84, 162, 28, V, 8) + text(134, 102, 'Yes. Want to pick a time?', 10.5, '#fff')
    + ring(16, 128, 220, 30, 15) + line('M32 136v14', V) + dot(269, 143, 15, L) + line('M263 143h12m-5-5 5 5-5 5'),
  form: box(16, 16, 84, 7, V) + box(108, 16, 84, 7, G) + box(200, 16, 84, 7, G) + text(16, 55, 'What do you need?', 23, N, 'class="shout"')
    + box(16, 70, 128, 40, L) + text(32, 94, 'A repair', 12) + tick(118, 90) + ring(157, 71, 126, 38) + text(172, 94, 'A replacement', 12)
    + ring(16, 125, 160, 32, 3, G) + box(28, 138, 74, 6, G) + box(204, 125, 80, 32, N, 16) + text(244, 145, 'Next', 12, L, mid),
  email: line('M31 34v112', G, 4) + ['Confirmation', 'Welcome', 'Quote update', 'Follow-up'].map((t, i) => dot(31, 28 + i * 40, 10, [L, V, S, N][i]) + text(56, 32 + i * 40, t, 13) + box(176, 24 + i * 40, 108, 7, i ? G : N)).join(''),
  booking: text(16, 33, 'Pick a time', 18, N, 'class="shout"') + Array.from({ length: 20 }, (_, i) => box(16 + (i % 5) * 31, 46 + Math.floor(i / 5) * 29, 26, 24, i === 7 ? V : [2, 9, 10, 16].includes(i) ? L : P)).join('')
    + ['9:00', '10:30', '2:00'].map((t, i) => (i === 1 ? box(188, 46 + i * 39, 96, 31, L, 15) : ring(189, 47 + i * 39, 94, 29, 14)) + text(236, 66 + i * 39, t, 12, N, mid)).join(''),
  crm: line('M92 34H140V88H176M92 88H176M92 142H140V88', V, 3) + ['Website', 'Calendar', 'Email'].map((t, i) => box(16, 18 + i * 54, 78, 32, N) + text(55, 38 + i * 54, t, 11, '#fff', mid)).join('')
    + box(176, 30, 108, 116, L) + dot(202, 56, 13, N) + box(222, 48, 48, 7, N) + box(222, 60, 34, 6, V) + [86, 102, 118].map((y, i) => box(190, y, [78, 62, 70][i], 7, N)).join(''),
  // AI search
  geo: box(74, 14, 210, 28, P, 14) + text(90, 32, 'Who should I call for this near me?') + dot(27, 68, 11, V) + line('M27 61v14M20 68h14', '#fff', 2.5)
    + box(48, 58, 236, 8, N) + box(48, 74, 104, 8, N) + box(158, 70, 78, 16, L) + text(197, 82, 'Your client', 10.5, N, mid) + box(48, 92, 190, 8, G)
    + ['Source 1', 'Source 2', 'Source 3'].map((t, i) => (i ? ring(49 + i * 80, 125, 70, 26, 13, G) : box(48, 124, 72, 28, V, 14)) + text(84 + i * 80, 142, t, 10.5, i ? N : '#fff', mid)).join(''),
  technical: line('M150 44v24M52 98V68h196v30M150 68v30', N) + line('M248 68v30', '#fff', 4) + line('M248 70v26', V, 3, 'stroke-dasharray="5 5"')
    + box(112, 16, 76, 30, N) + text(150, 35, 'Home', 11, '#fff', mid) + box(16, 98, 72, 30, L) + text(52, 117, 'Services', 11, N, mid) + box(114, 98, 72, 30, L) + text(150, 117, 'About', 11, N, mid)
    + ring(213, 99, 70, 28, 0, V) + text(248, 117, 'Broken', 11, V, mid) + box(16, 144, 90, 7, G) + box(114, 144, 60, 7, G) + box(212, 144, 72, 7, V),
  schema: box(0, 0, 118, 175, P) + box(16, 20, 60, 9, N) + box(16, 42, 86, 50, V) + box(16, 104, 86, 7, N) + box(16, 118, 66, 7, G) + box(16, 140, 50, 18, L, 9)
    + ['{', '"@type": "Service",', '"name": "…",', '"provider": { … }', '}'].map((t, i) => (i === 1 ? box(138, 49, 146, 21, L) : '') + text(i % 4 ? 144 : 136, 36 + i * 28, t, 12.5, [N, N, V, V, N][i])).join(''),
  answer: text(16, 40, 'How long does it take?', 24, N, 'class="shout"') + box(16, 54, 268, 44, L) + box(28, 65, 238, 8, N) + box(28, 80, 150, 8, N)
    + [114, 128, 142].map((y, i) => box(16, y, [166, 148, 120][i], 6, G)).join('') + box(204, 114, 80, 40, V),
  // Web apps
  dashboard: ['Tasks', 'Orders', 'Hours'].map((t, i) => box(16 + i * 92, 16, 84, 40, [N, V, L][i]) + text(26 + i * 92, 32, t, 10.5, i === 2 ? N : '#fff') + box(26 + i * 92, 40, [40, 30, 48][i], 7, i === 2 ? N : L)).join('')
    + [30, 52, 40, 66, 58, 80].map((h, i) => box(16 + i * 25, 156 - h, 18, h, i === 5 ? L : V)).join('') + [80, 104, 128].map((y, i) => dot(188, y + 4, 7, [L, S, G][i]) + box(204, y, [80, 62, 70][i], 7, N)).join(''),
  quote: text(16, 40, 'Your estimate', 24, N, 'class="shout"') + text(16, 66, 'Size') + line('M16 82h268', G, 6) + line('M16 82h160', V, 6) + dot(176, 82, 9, N)
    + text(16, 112, 'Finish') + box(16, 122, 62, 30, L) + ring(87, 123, 60, 28) + ring(157, 123, 60, 28) + tick(41, 137) + box(232, 122, 52, 30, N, 15) + line('M250 137h14m-5-5 5 5-5 5', L),
  staff: ['Approve the booking', 'Upload job photos', 'Send the file', 'Update the customer'].map((t, i) => (i < 2 ? box(16, 18 + i * 38, 22, 22, L, 3) + tick(21, 29 + i * 38) : ring(17, 19 + i * 38, 20, 20, 3))
    + text(50, 33 + i * 38, t, 12) + dot(238, 29 + i * 38, 11, [V, S, N, V][i]) + dot(258, 29 + i * 38, 11, [S, G, S, G][i]) + (i < 3 ? line(`M16 ${48 + i * 38}h268`, G, 1) : '')).join(''),
  // CRM
  contact: dot(44, 46, 26, V) + dot(44, 39, 8, '#fff') + line('M30 60a14 11 0 0 1 28 0', '#fff', 4) + text(84, 42, 'New contact', 21, N, 'class="shout"') + box(84, 53, 110, 7, G)
    + [['Source', 'Search ad'], ['Service', 'Repair'], ['Next step', 'Call today']].map(([a, b], i) => text(16, 104 + i * 25, a) + box(100, 90 + i * 25, 184, 20, i ? P : L) + text(110, 104 + i * 25, b)).join(''),
  pipeline: ['New', 'Quoted', 'Won'].map((t, i) => box(16 + i * 92, 16, 84, 143, P) + box(16 + i * 92, 16, 84, 22, [N, V, L][i]) + text(26 + i * 92, 31, t, 10.5, i === 2 ? N : '#fff')
    + Array.from({ length: 3 - i }, (_, k) => box(24 + i * 92, 46 + k * 36, 68, 28, '#fff') + box(31 + i * 92, 53 + k * 36, 42, 5, N) + box(31 + i * 92, 63 + k * 36, 28, 5, [V, S, L][i])).join('')).join(''),
  routing: line('M88 88h48V36h48M136 88h48M136 88v52h48', V, 3) + box(16, 66, 74, 44, L) + text(53, 92, 'New lead', 11.5, N, mid)
    + ['North', 'South', 'Urgent'].map((t, i) => box(184, 20 + i * 52, 100, 34, i === 2 ? N : P) + dot(203, 37 + i * 52, 9, [V, S, L][i]) + text(220, 41 + i * 52, t, 11.5, i === 2 ? '#fff' : N)).join(''),
  api: box(16, 46, 88, 84, N) + text(60, 92, 'Website', 13, '#fff', mid) + box(196, 46, 88, 84, V) + text(240, 92, 'CRM', 13, '#fff', mid)
    + line('M112 72h74m-9-8 9 8-9 8', N, 3) + line('M188 106h-74m9-8-9 8 9 8', V, 3) + text(150, 60, 'sends', 11, N, mid) + text(150, 130, 'asks', 11, V, mid),
  // Client industries: one small page design for each
  clinic: box(16, 16, 46, 9, V) + box(214, 14, 70, 14, L, 7) + text(16, 62, 'Care you', 25, N, 'class="shout"') + text(16, 90, 'can trust.', 25, V, 'class="shout"') + box(16, 102, 116, 6, G) + box(16, 113, 90, 6, G)
    + box(16, 134, 110, 26, V, 13) + text(71, 151, 'Request a visit', 10.5, '#fff', mid) + box(160, 42, 124, 118, S) + dot(222, 82, 19, '#fff') + line('M188 160v-14a34 28 0 0 1 68 0v14', '#fff', 12) + line('M222 74v16M214 82h16', V, 4),
  builder: box(0, 0, 300, 98, N) + line('M0 98h300', L, 4) + box(30, 40, 62, 56, S) + box(98, 18, 78, 78, V) + box(182, 54, 88, 42, S)
    + [0, 1, 2].map((r) => [0, 1, 2].map((c) => box(108 + c * 22, 28 + r * 22, 13, 13, L)).join('')).join('') + [0, 1].map((r) => box(40, 50 + r * 20, 42, 9, '#fff') + box(192, 62 + r * 15, 68, 7, '#fff')).join('')
    + ['Location', 'Timing', 'Budget'].map((t, i) => text(16 + i * 92, 124, t, 12.5, i === 2 ? V : N) + box(16 + i * 92, 134, 80, 24, i === 2 ? L : P)).join(''),
  trades: box(0, 0, 300, 30, L) + text(16, 20, 'Need a repair?', 12) + box(222, 7, 62, 16, N, 8) + text(253, 19, 'Call now', 9.5, L, mid) + line('M22 104 84 54l62 50', N, 8) + box(40, 100, 88, 60, V) + box(74, 122, 22, 38, L) + box(48, 110, 16, 16, '#fff') + box(104, 110, 16, 16, '#fff')
    + text(172, 62, 'Get a quote', 21, N, 'class="shout"') + ring(173, 74, 110, 22, 3, G) + ring(173, 102, 110, 22, 3, G) + box(172, 132, 112, 28, N, 14) + text(228, 150, 'Send', 11.5, L, mid),
  saas: box(16, 16, 46, 9, N) + box(222, 14, 62, 14, V, 7) + text(16, 60, 'See it work.', 25, N, 'class="shout"') + box(16, 72, 96, 6, G) + box(16, 83, 74, 6, G) + box(16, 104, 96, 26, L, 13) + text(64, 121, 'Book a demo', 11, N, mid)
    + box(150, 42, 134, 118, N, 5) + box(158, 50, 28, 102, '#2a2a2a') + [58, 72, 86].map((y, i) => box(163, y, 18, 5, i ? '#777' : L)).join('') + box(194, 50, 82, 44, V) + line('M200 86l16-14 14 8 18-20 22 8', L, 3) + box(194, 100, 38, 52, S) + box(238, 100, 38, 52, L),
  // Emails
  confirm: mail('We got your message', [80, 94, 108].map((y, i) => box(16, y, [268, 240, 150][i], 7, G)).join('') + box(16, 130, 268, 30, L) + tick(28, 145) + text(50, 149, 'Received', 11.5)),
  welcome: mail('Welcome', box(16, 80, 124, 78, V) + dot(78, 119, 20, L) + line('M69 122a10 9 0 0 0 18 0M72 113v3M84 113v3') + [82, 96, 110].map((y, i) => box(156, y, [128, 110, 84][i], 7, G)).join('') + box(156, 132, 84, 26, N, 13) + text(198, 149, 'How it works', 10, L, mid)),
  update: mail('Your quote request', ['Address', 'Photos', 'Best time to call'].map((t, i) => (i < 2 ? box(16, 78 + i * 29, 20, 20, L, 3) + tick(20, 88 + i * 29) : ring(17, 79 + i * 29, 18, 18, 3, V)) + text(48, 92 + i * 29, t, 12, i < 2 ? N : V)).join('') + box(204, 78, 80, 78, P)),
  followup: mail('Any questions?', [80, 94].map((y, i) => box(16, y, [268, 190][i], 7, G)).join('') + ring(17, 119, 180, 38, 3) + line('M30 129v18', V) + box(210, 118, 74, 40, V, 20) + text(247, 142, 'Reply', 12, '#fff', mid)),
  appointment: mail('See you Tuesday', box(16, 78, 78, 80, V) + text(55, 104, 'Tue', 13, '#fff', mid) + text(55, 143, '10:30', 24, L, `class="shout" ${mid}`) + box(110, 82, 150, 8, N) + box(110, 98, 112, 7, G) + box(110, 126, 86, 32, L, 16) + text(153, 146, 'Directions', 11, N, mid) + text(212, 146, 'Change time', 11, V)),
};
export type SampleName = keyof typeof samples;
