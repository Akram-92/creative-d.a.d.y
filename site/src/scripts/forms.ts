// The site's two forms, on the contact page and the partner call page: checks the answers, sends them to pages/api/contact.ts,
// and says what happened.
import { isUsPhone, usDigits, usFormat } from '../data/forms';

type Field = HTMLInputElement | HTMLTextAreaElement;

// The phone number takes the US shape while it is typed. A number from another country, or a pasted one that is too long,
// is left alone, so it gets a message instead of being cut down to a wrong number.
const mask = (phone: HTMLInputElement) => phone.addEventListener('input', (e) => {
  const typed = (e as InputEvent).inputType === 'insertText', raw = phone.value;
  if (/^\s*\+\s*(?!1\s*\D*\d)/.test(raw)) return;
  let digits = usDigits(raw);
  if (digits.length > 10) { if (!typed) return; digits = digits.slice(0, 10); }
  // keep the cursor after the same digit
  const before = usDigits(raw.slice(0, phone.selectionStart ?? raw.length)).length, end = phone.selectionStart === raw.length;
  phone.value = usFormat(digits);
  let at = 0;
  for (let n = 0; at < phone.value.length && n < before; at++) if (/\d/.test(phone.value[at])) n++;
  if (end) at = phone.value.length;
  if (document.activeElement === phone) phone.setSelectionRange(at, at);
});

document.querySelectorAll<HTMLFormElement>('[data-form]').forEach((form) => {
  const $ = <T extends HTMLElement>(s: string) => form.querySelector<T>(s)!;
  const sent = $('[data-status="sent"]'), failed = $('[data-status="failed"]'), why = $('[data-why]'), label = $('[data-label]');
  const fields = [...form.querySelectorAll<Field>('[data-error]')];
  // optional: a panel that takes the form's place once it is sent
  const panel = form.querySelector<HTMLElement>('[data-thanks]');
  const veil = $('[data-veil]'), veilText = $('[data-veil-text]');
  const asked = label.textContent!;
  form.noValidate = true; // our messages replace the browser's

  const mark = (el: Field, ok: boolean) => {
    const note = document.getElementById(`${el.id}-error`)!;
    note.hidden = ok;
    note.querySelector('span')!.textContent = ok ? '' : el.dataset.error!;
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  const check = (el: Field) => mark(el, el.value.trim() === '' ? !el.required : el.type === 'tel' ? isUsPhone(el.value) : el.type === 'email' ? /^\S+@\S+\.[^\s.]{2,}$/.test(el.value.trim()) && el.checkValidity() : true);
  fields.forEach((el) => {
    // once a field has been marked wrong, clear the mark as soon as it is right
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); });
    // an email address or phone number is checked as soon as it is finished
    if (el.type === 'tel' || el.type === 'email') el.addEventListener('change', () => { if (el.value.trim() || el.getAttribute('aria-invalid') === 'true') check(el); });
    if (el.type === 'tel') mask(el as HTMLInputElement);
  });

  let busy = false;
  // While it sends, the form blurs behind a note and cannot be changed (the blur itself is in global.css)
  const cover = (on: boolean) => {
    busy = on;
    form.toggleAttribute('data-sending', on);
    for (const part of form.children) if (part !== veil) part.toggleAttribute('inert', on);
    veil.hidden = !on;
    veilText.textContent = on ? 'Sending\u2026' : ''; // filled in after it shows, so screen readers read it out
    label.textContent = on ? 'Sending\u2026' : asked;
  };
  // focusing a field that already has the focus does not scroll to it, so ask for that as well
  const point = (el: Field) => { el.focus(); el.scrollIntoView({ block: 'center' }); };
  const show = (box: HTMLElement) => { box.hidden = false; box.focus(); };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    sent.hidden = failed.hidden = true;
    const wrong = fields.filter((el) => !check(el));
    if (wrong.length) { point(wrong[0]); return; }

    const answers = JSON.stringify([...new FormData(form)]);
    cover(true);
    try {
      const res = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: answers, signal: AbortSignal.timeout(75_000),
      });
      const answer: { ok?: boolean; message?: string; errors?: Record<string, string> } = await res.json().catch(() => ({}));
      cover(false);
      if (res.ok && answer.ok) {
        form.reset();
        sent.textContent = panel ? answer.message!.replace(/^Thank you\. /, '') : answer.message!; // the panel's heading already says it
        if (panel) { sent.hidden = false; form.dataset.done = ''; show(panel); panel.scrollIntoView({ block: 'center' }); }
        else show(sent);
      } else {
        const bad = fields.filter((el) => answer.errors?.[el.dataset.key!]);
        bad.forEach((el) => mark(el, false));
        if (bad.length) point(bad[0]);
        else { why.textContent = answer.message ?? 'Your message was not sent.'; show(failed); }
      }
    } catch {
      cover(false);
      why.textContent = 'We could not confirm that your message was sent.';
      show(failed);
    }
  });

  form.querySelector('[data-again]')?.addEventListener('click', () => {
    delete form.dataset.done;
    panel!.hidden = true;
    point(fields[0]);
  });
});
