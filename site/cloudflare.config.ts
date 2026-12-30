import { bindings, defineConfig } from 'cf/config';

// How the site runs on Cloudflare Workers. The name must match the Worker's name in the Cloudflare dashboard.
export default defineConfig(({ mode }) => ({
  worker: {
    name: 'creative-dady',
    compatibilityDate: '2026-12-17', // late enough that Node features, which the contact form's mailer needs, are on
    domains: ['www.thecreativedady.com'], // thecreativedady.com is sent here by a redirect rule in the Cloudflare dashboard
    observability: { enabled: true },
    env: {
      SMTP_HOST: bindings.text('smtp.hostinger.com'),
      SMTP_PORT: bindings.text('465'),
      SMTP_USER: bindings.text('info@thecreativedady.com'),
      CONTACT_TO: bindings.text('info@thecreativedady.com'),
      // The mailbox password is typed into the dashboard as a secret named SMTP_PASS, never written here.
      // It is only listed for local work: Cloudflare refuses a new Worker's first deploy while a listed secret is missing.
      SMTP_PASS: mode === 'development' && bindings.secret(),
    },
  },
}));
