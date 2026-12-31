import { bindings, defineConfig, triggers } from 'cf/config';

// How the site runs on Cloudflare Workers. The name must match the Worker's name in the Cloudflare dashboard.
export default defineConfig(({ mode }) => ({
  worker: {
    name: 'creative-dady',
    compatibilityDate: '2026-12-17', // late enough that Node features, which the contact form's mailer needs, are on
    entrypoint: './src/worker.ts',
    // Forms wait in this queue until the mail server has taken them (src/lib/queue.ts). One at a time, so the mailbox gets one connection.
    triggers: [triggers.queue({ name: 'creative-dady-forms', maxBatchSize: 10, maxBatchTimeout: 1, maxConcurrency: 1, maxRetries: 25 /* the same number as in src/lib/queue.ts */ })],
    // These three match what is set in the Cloudflare dashboard. A deploy overwrites the dashboard, so change both together.
    domains: ['thecreativedady.com'],
    workersDev: true,
    previewUrls: false,
    observability: { enabled: true },
    env: {
      FORMS: bindings.queue({ name: 'creative-dady-forms' }),
      // The mailbox is on Titan, sold through Hostinger. smtp.hostinger.com cannot be used: it sits on Cloudflare's network, which Workers may not connect to.
      SMTP_HOST: bindings.text('smtp.titan.email'),
      SMTP_PORT: bindings.text('465'),
      SMTP_USER: bindings.text('info@thecreativedady.com'),
      CONTACT_TO: bindings.text('info@thecreativedady.com'),
      // The mailbox password is typed into the dashboard as a secret named SMTP_PASS, never written here.
      // It is only listed for local work: Cloudflare refuses a new Worker's first deploy while a listed secret is missing.
      SMTP_PASS: mode === 'development' && bindings.secret(),
    },
  },
}));
