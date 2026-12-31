// The partner call form: checks the answers, sends them to pages/api/contact.ts, and says what happened.
// Without JavaScript the browser posts the form to the same address by itself.
const form = document.querySelector<HTMLFormElement>('[data-partner-form]');

if (form) {
  const sent = form.querySelector<HTMLElement>('[data-status="sent"]')!, failed = form.querySelector<HTMLElement>('[data-status="failed"]')!;
  const why = failed.querySelector<HTMLElement>('[data-why]')!, label = form.querySelector<HTMLElement>('[type="submit"] .cta-a')!;
  const fields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-error]')];
  const asked = label.textContent;
  form.noValidate = true; // our messages replace the browser's

  const mark = (el: HTMLInputElement | HTMLTextAreaElement, ok: boolean) => {
    const note = document.getElementById(`${el.id}-error`)!;
    note.hidden = ok;
    note.querySelector('span')!.textContent = ok ? '' : el.dataset.error!;
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  const check = (el: HTMLInputElement | HTMLTextAreaElement) => mark(el, el.value.trim() !== '' && el.checkValidity());
  // once a field has been marked wrong, clear the mark as soon as it is right
  fields.forEach((el) => el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') check(el); }));

  const show = (box: HTMLElement) => { box.hidden = false; box.focus(); };
  let busy = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    sent.hidden = failed.hidden = true;
    const wrong = fields.filter((el) => !check(el));
    if (wrong.length) { wrong[0].focus(); return; }

    busy = true;
    form.setAttribute('aria-busy', 'true');
    label.textContent = 'Sending\u2026';
    try {
      const res = await fetch(form.action, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([...new FormData(form)]), signal: AbortSignal.timeout(75_000),
      });
      const answer: { ok?: boolean; message?: string; errors?: Record<string, string> } = await res.json().catch(() => ({}));
      if (res.ok && answer.ok) {
        form.reset();
        sent.textContent = answer.message!;
        show(sent);
      } else {
        const back = fields.filter((el) => answer.errors?.[el.id]);
        back.forEach((el) => mark(el, false));
        if (back.length) back[0].focus();
        else { why.textContent = answer.message ?? 'Your request was not sent.'; show(failed); }
      }
    } catch {
      why.textContent = 'We could not confirm that your request was sent.';
      show(failed);
    } finally {
      busy = false;
      form.removeAttribute('aria-busy');
      label.textContent = asked;
    }
  });
}
