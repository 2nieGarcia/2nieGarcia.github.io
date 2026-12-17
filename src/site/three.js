// three.js, and letters as three.js shapes
import * as T from 'three';
import { holesOf, signed, turn, within } from './kit.js';
export { T };
T.ColorManagement.enabled = false; // palette values go to the screen as they are

const path = (k, at = [0, 0], Kind = T.Path) => {
  const v = [];
  for (let i = 0; i < k.length; i += 2) v.push(new T.Vector2(k[i] - at[0], k[i + 1] - at[1]));
  return new Kind(v);
};
// one glyph as three.js shapes, holes included. at is taken off every point
export function shapes(gl, at) {
  const m = turn(gl),
    holes = holesOf(gl);
  return gl.cs
    .filter((k) => Math.sign(signed(k)) === m)
    .map((o) => {
      const s = path(o, at, T.Shape);
      s.holes = holes.filter((h) => within(h[0], h[1], o)).map((h) => path(h, at));
      return s;
    });
}
