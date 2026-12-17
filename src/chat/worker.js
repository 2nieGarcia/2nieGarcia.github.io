// The model works on its own thread, so the page never stutters while it reads
import { model } from './model.js';
import words from './model.json?url';
import weights from './model.bin?url';
const file = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r;
};
let ready;
const load = () =>
  (ready ??= Promise.all([file(words).then((r) => r.json()), file(weights).then((r) => r.arrayBuffer())])
    .then(([info, buffer]) => model(info, buffer))
    .catch((e) => {
      ready = null; // the next question tries again
      throw e;
    }));
onmessage = async ({ data }) => {
  try {
    const ask = await load();
    if (data) postMessage(ask(data.topic, data.question));
  } catch (e) {
    if (data) postMessage({ error: String(e) });
  }
};
