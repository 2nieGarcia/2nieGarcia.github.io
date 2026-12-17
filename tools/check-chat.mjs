// Asks the chat every question in model/checks.txt, with the same code the browser runs: npm run check:chat
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { model, pieces } from '../src/chat/model.js';

const read = (file) => readFileSync(new URL(file, import.meta.url));
const info = JSON.parse(read('../src/chat/model.json')),
  bin = read('../src/chat/model.bin'),
  ask = model(info, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
assert.deepEqual(pieces('', new Map()), []);
// what it says has to be what talk.txt says, so nobody edits one and forgets the other
const talk = [
  ...read('../model/talk.txt')
    .toString()
    .matchAll(/^A: (.*?)\r?$/gm),
].map((m) => m[1]);
assert.deepEqual(
  info.answers.map((a) => a.text),
  talk,
  'model/talk.txt changed: train the model again',
);

let part,
  slow = 0;
const score = {};
for (const line of read('../model/checks.txt').toString().split(/\r?\n/)) {
  if (line[0] === '[') part = score[line.slice(1, -1)] = { right: 0, of: 0 };
  else if (line && line[0] !== '#') {
    const [topic, question, right] = line.split('|').map((s) => s.trim()),
      t = performance.now(),
      { id, sure } = ask(topic, question);
    slow = Math.max(slow, performance.now() - t);
    part.of++;
    if (right.split(' ').includes(id)) part.right++;
    else if (process.argv.includes('-v')) console.log(`${question} -> ${id} (${sure.toFixed(2)}), right: ${right}`);
  }
}
for (const [name, s] of Object.entries(score)) console.log(`${name}: ${s.right} of ${s.of} right`);
console.log(`slowest answer ${Math.round(slow)} ms`);
for (const [name, s] of Object.entries(score))
  assert.ok(s.right / s.of >= (name === 'must' ? 1 : 0.8), `${name}: too many wrong answers`);
