// Draws the pictures used in the contact form's emails (src/emails/partner-call.ts) into public/images/email.
// Email apps cannot show SVG or load the headline font, so the banners and icons are ready-made PNGs at twice their size.
// Run from the site folder after changing a headline or an icon: node tools/make-email-images.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { icons } from '../src/data/icons.ts';

const OUT = 'public/images/email', LIME = '#cdff1a', VIOLET = '#4338ca', SOFT_VIOLET = '#818cf8', BLACK = '#0b0b0b';
const file = (p) => pathToFileURL(resolve(p)).href;
mkdirSync(OUT, { recursive: true });

/** An icon in the site's outlined frame with pixel-cut corners, on a 96 x 96 grid. */
const framed = (name, color, size) => {
  const a = 2, b = 94, s = 5; // the frame's edges and one pixel step
  const edge = `M${a + 3 * s} ${a}H${b - 3 * s}v${s}h${s}v${s}h${s}v${s}h${s}V${b - 3 * s}h${-s}v${s}h${-s}v${s}h${-s}v${s}H${a + 3 * s}v${-s}h${-s}v${-s}h${-s}v${-s}h${-s}V${a + 3 * s}h${s}v${-s}h${s}v${-s}h${s}z`;
  const [lines, detail] = icons[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96" fill="none"><path d="${edge}" fill="${BLACK}" stroke="${color}" stroke-width="3"/><g transform="translate(24 24)" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="${lines}" stroke="#fff"/><path d="${detail}" stroke="${color}"/></g></svg>`;
};

for (const [name, color] of [['landing', LIME], ['nda', SOFT_VIOLET], ['phone', LIME], ['form', SOFT_VIOLET]])
  await sharp(Buffer.from(framed(name, color, 112))).png({ palette: true }).toFile(`${OUT}/${name}.png`);

const W = 600, H = 300;
const banner = (lines, icon) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Anton; src: url("${file('public/fonts/anton-latin-400-normal.woff2')}"); }
* { margin: 0 } body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${BLACK}; position: relative }
svg.lines { position: absolute; inset: 0 } .logo { position: absolute; left: 32px; top: 30px; width: 224px }
.words { position: absolute; left: 32px; bottom: 26px; font: 400 62px/1.09 Anton; text-transform: uppercase; color: #fff } .words b { font-weight: 400; color: ${LIME} }
.icon { position: absolute; right: 34px; top: 58px }
</style><svg class="lines" width="${W}" height="${H}" fill="none" stroke-width="45"><path d="M400 -10V112A150 150 0 0 0 550 262H620" stroke="${VIOLET}"/><path d="M444 -10V112A106 106 0 0 0 550 218H620" stroke="${LIME}"/></svg>
<img class="logo" src="${file('public/images/creative-D.A.D.Y-logo-27-2-white.svg')}"><p class="words">${lines}</p><div class="icon">${framed(icon, LIME, 84)}</div>`;

const edge = [process.env.BROWSER, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!edge) throw new Error('Edge or Chrome is needed to draw the banners. Set BROWSER to its path.');
const tmp = mkdtempSync(join(tmpdir(), 'email-images-'));
try {
  for (const [name, lines, icon] of [['thank-you', 'Thank you.<br><b>We’re on it</b>', 'mail'], ['new-request', 'New partner<br><b>call request</b>', 'bell'], ['new-message', 'New website<br><b>message</b>', 'chat']]) {
    const page = join(tmp, `${name}.html`), shot = join(tmp, `${name}.png`);
    writeFileSync(page, banner(lines, icon));
    // the window is taller than the banner because headless browsers keep some of its height for themselves
    execFileSync(edge, ['--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', `--user-data-dir=${join(tmp, 'profile')}`, '--force-device-scale-factor=2', `--window-size=${W},${H + 200}`, '--virtual-time-budget=3000', `--screenshot=${shot}`, pathToFileURL(page).href], { stdio: 'ignore', timeout: 40_000 });
    const info = await sharp(shot).extract({ left: 0, top: 0, width: W * 2, height: H * 2 }).png({ palette: true, colours: 128 }).toFile(`${OUT}/${name}.png`);
    console.log(name, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  }
} finally { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
