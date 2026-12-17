// The language model of the chat, written out: three transformer layers, no libraries. model/train.py makes model.json and model.bin
const UNK = 1,
  CLS = 2,
  SEP = 3,
  HEADS = 12;
const NONE = 'talk.unknown'; // what it says when it is not sure
// text to word pieces, the same way as in training
export function pieces(text, vocab) {
  const ids = [];
  for (const word of text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .match(/[a-z0-9]+|[^\sa-z0-9]/g) ?? []) {
    const found = [];
    for (let at = 0, end; at < word.length; at = end) {
      end = word.length;
      while (end > at && !vocab.has((at ? '##' : '') + word.slice(at, end))) end--;
      if (end === at) {
        found.length = 0;
        found.push(UNK);
        break;
      }
      found.push(vocab.get((at ? '##' : '') + word.slice(at, end)));
    }
    ids.push(...found);
  }
  return ids;
}
const erf = (x) => {
  const t = 1 / (1 + 0.3275911 * Math.abs(x)),
    y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x < 0 ? -y : y;
};
const gelu = (x) => 0.5 * x * (1 + erf(x * Math.SQRT1_2));

export function model(info, buffer) {
  if (buffer.byteLength !== info.size) throw new Error('model.json and model.bin do not belong together');
  const w = {},
    vocab = new Map(info.vocab.map((s, i) => [s, i]));
  let at = 0;
  for (const [name, shape, bytes] of info.tensors) {
    const n = shape.reduce((a, b) => a * b, 1);
    if (bytes === 4) {
      w[name] = new Float32Array(buffer, at, n);
      at += n * 4;
      continue;
    }
    // one byte a weight, with a scale per row
    const [rows, cols] = shape,
      scale = new Float32Array(buffer, at, rows),
      raw = new Int8Array(buffer, at + rows * 4, n),
      out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = raw[i] * scale[(i / cols) | 0];
    w[name] = out;
    at += rows * 4 + n;
    at += -at & 3;
  }
  const D = w['norm.bias'].length,
    S = D / HEADS,
    layers = [...new Set(info.tensors.map(([n]) => n.match(/^layers\.\d+\./)?.[0]).filter(Boolean))];
  const linear = (name, x) => {
    const m = w[name + '.weight'],
      b = w[name + '.bias'],
      out = new Float32Array(b.length);
    for (let i = 0, k = 0; i < out.length; i++) {
      let s = b[i];
      for (let j = 0; j < x.length; j++) s += m[k++] * x[j];
      out[i] = s;
    }
    return out;
  };
  const norm = (name, x, y) => {
    const g = w[name + '.weight'],
      b = w[name + '.bias'],
      out = new Float32Array(D);
    let mean = 0,
      v = 0;
    for (let i = 0; i < D; i++) mean += out[i] = x[i] + (y ? y[i] : 0);
    mean /= D;
    for (let i = 0; i < D; i++) v += (out[i] - mean) ** 2;
    v = 1 / Math.sqrt(v / D + 1e-12);
    for (let i = 0; i < D; i++) out[i] = (out[i] - mean) * v * g[i] + b[i];
    return out;
  };
  const row = (i) => w['word.weight'].subarray(i * D, i * D + D);
  // reads tokens that see each other and everything in the cache. Returns the last one, ready to be compared with the words
  const read = (ids, cache) => {
    const start = cache[0].k.length;
    let xs = ids.map((id, i) => norm('norm', row(id), w['place.weight'].subarray((start + i) * D)));
    layers.forEach((l, n) => {
      const { k, v } = cache[n],
        qs = xs.map((x) => linear(l + 'q', x));
      xs.forEach((x) => {
        k.push(linear(l + 'k', x));
        v.push(linear(l + 'v', x));
      });
      xs = xs.map((x, i) => {
        const out = new Float32Array(D),
          a = new Float32Array(k.length);
        for (let h = 0; h < D; h += S) {
          let top = -Infinity,
            sum = 0;
          for (let t = 0; t < a.length; t++) {
            let s = 0;
            for (let j = h; j < h + S; j++) s += qs[i][j] * k[t][j];
            a[t] = s / Math.sqrt(S);
            if (a[t] > top) top = a[t];
          }
          for (let t = 0; t < a.length; t++) sum += a[t] = Math.exp(a[t] - top);
          for (let t = 0; t < a.length; t++) for (let j = h; j < h + S; j++) out[j] += (a[t] / sum) * v[t][j];
        }
        x = norm(l + 'n1', x, linear(l + 'o', out));
        return norm(l + 'n2', x, linear(l + 'down', linear(l + 'up', x).map(gelu)));
      });
    });
    const x = xs[xs.length - 1];
    return norm('last', x, linear('head', x).map(gelu));
  };
  const chances = (x) => {
    const p = new Float32Array(info.vocab.length);
    let top = -Infinity,
      sum = 0;
    for (let i = 0, k = 0; i < p.length; i++) {
      let s = 0;
      for (let j = 0; j < D; j++) s += w['word.weight'][k++] * x[j];
      p[i] = s;
      if (s > top) top = s;
    }
    for (let i = 0; i < p.length; i++) sum += p[i] = Math.exp(p[i] - top);
    return p.map((v) => v / sum);
  };
  // writes the answer token by token, along the answers it is allowed to give. topic: what the last answer was about
  return (topic, question) => {
    const cache = layers.map(() => ({ k: [], v: [] }));
    let ids = [CLS, ...pieces(topic, vocab), SEP, ...pieces(question, vocab).slice(0, 48), SEP],
      left = info.answers,
      sure = 1;
    for (let n = 0; left.length > 1; n++) {
      const x = read(ids, cache),
        options = [...new Set(left.map((a) => a.ids[n]))];
      let best = options[0];
      if (options.length > 1) {
        const p = chances(x);
        for (const o of options) if (p[o] > p[best]) best = o;
        sure *= p[best];
      }
      left = left.filter((a) => a.ids[n] === best);
      ids = [best];
    }
    const { id, text } = sure < info.floor ? info.answers.find((a) => a.id === NONE) : left[0];
    return { id, text, sure };
  };
}
