// The chat on the last page. The answers come from a small language model in src/chat, which loads when someone starts to type
import { $, CALM, wake } from './kit.js';
export const chat = { open: false }; // on a phone my face makes room once this is true
const box = $('.chat'),
  log = box.querySelector('.log'),
  form = box.querySelector('form'),
  input = form.querySelector('input');
let worker,
  topic = '',
  busy = false;
const start = () => {
  if (worker) return;
  worker = new Worker(new URL('../chat/worker.js', import.meta.url), { type: 'module' });
  worker.postMessage(null);
};
const ask = (question) =>
  new Promise((done, fail) => {
    start();
    worker.onmessage = ({ data }) => (data.error ? fail(data.error) : done(data));
    worker.onerror = (e) => {
      worker.terminate();
      worker = null;
      fail(e.message);
    };
    worker.postMessage({ topic, question });
  });
const say = (kind, text) => {
  const p = document.createElement('p');
  p.className = kind;
  p.textContent = text;
  log.append(p);
  log.scrollTop = log.scrollHeight;
  return p;
};
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
// the address and the links in an answer can be clicked
const LINK = /([\w.]+@[\w.]+\w|github\.com\/\w+)/;
const link = (p) =>
  p.replaceChildren(
    ...p.textContent.split(LINK).map((s, i) => {
      if (i % 2 === 0) return s;
      const a = document.createElement('a');
      a.href = s.includes('@') ? `mailto:${s}` : `https://${s}`;
      a.textContent = s;
      return a;
    }),
  );
// The hunt: a flag never reaches the model. The right one is the address of a page, so the page itself tells whether it exists. Anything else gets the classic
const reward = async (flag) => {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(flag))),
    page = `/flag/${[...bytes.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('')}/`;
  return (await fetch(page, { method: 'HEAD' })).ok
    ? ['That is the one. This page is not linked anywhere else.', page, 'Open it']
    : ['Nice find. Here is your prize.', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Claim it'];
};
async function send(question) {
  question = question.trim();
  if (!question || busy) return;
  busy = true;
  chat.open = true;
  wake();
  input.value = '';
  box.querySelector('.tries')?.remove();
  say('q', question);
  log.setAttribute('aria-busy', 'true');
  const p = say('a', '');
  p.classList.add('wait');
  const flag = question.match(/flag\{.*\}/i)?.[0],
    late = setTimeout(() => {
      if (flag) return;
      p.textContent = 'Loading the model, about 9 MB. Only this once.';
      log.scrollTop = log.scrollHeight;
    }, 500);
  try {
    const gift = flag && (await reward(flag)),
      { id, text } = gift ? { id: 'talk', text: gift[0] } : await ask(question);
    clearTimeout(late);
    p.classList.remove('wait');
    const about = id.split('.')[0];
    if (about !== 'talk') topic = about === 'me' ? '' : about;
    if (!CALM)
      for (const m of text.matchAll(/\s/g)) {
        p.textContent = text.slice(0, m.index);
        log.scrollTop = log.scrollHeight;
        await wait(26);
      }
    p.textContent = text;
    link(p);
    if (gift) p.append(' ', Object.assign(document.createElement('a'), { href: gift[1], textContent: gift[2] }));
  } catch (e) {
    clearTimeout(late);
    console.error(e);
    p.classList.remove('wait');
    p.textContent = 'The model did not load. Try again, or email me.';
  }
  log.scrollTop = log.scrollHeight;
  log.removeAttribute('aria-busy');
  busy = false;
}
input.addEventListener('focus', start);
log.addEventListener('scroll', () => log.classList.toggle('more', log.scrollTop > 2));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  send(input.value);
});
box.addEventListener('click', (e) => {
  const b = e.target.closest('.tries button');
  if (!b) return;
  send(b.textContent);
  if (matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true }); // on a phone the keyboard would cover the answer
});
