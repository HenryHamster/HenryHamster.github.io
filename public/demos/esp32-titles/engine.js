// The ESP32 title model in plain JS: same maths as the board firmware and sim.py (rms norm, 4-head causal attention, ReLU MLP,
// fixed sine positions, shared input/output embedding). Any width d and layer count L; weights as 10-bit codes (q10) or float32.
export const TitleEngine = (() => {
  const V = 256, T = 64, EPS = 1.1920929e-7;
  const shapes = (d, L) => Array.from({ length: L }, () => [[3 * d, d], [d, d], [4 * d, d], [d, 4 * d]]).flat();
  // spec = { kind, d, L, H } from models.json. q10: 13 float32 scales, then per matrix 2-bit codes (4 per byte) and f + 128 bytes
  // (one padding byte per row), embedding last. fp32: the matrices, then the embedding, as float32.
  function unpack(buf, spec) {
    const { d, L, H } = spec, mats = [];
    if (spec.kind === 'fp32') {
      const f = new Float32Array(buf); let o = 0;
      for (const [r, c] of shapes(d, L)) { mats.push(f.slice(o, o + r * c)); o += r * c; }
      return { d, L, H, mats, E: f.slice(o, o + V * d), pos: positions(d) };
    }
    const a = new Float32Array(buf, 0, 4 * L + 1), b = new Uint8Array(buf, 4 * (4 * L + 1)); let o = 0, n = 0;
    const take = (r, c) => { const w = new Float32Array(r * c), s = a[n++], fo = o + r * c / 4;
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { const q = i * c + j; w[q] = s * (((b[o + (q >> 2)] >> (2 * (q & 3))) & 3) - 1.5 + (b[fo + i * (c + 1) + j] - 128) / 256); }
      o = fo + r * (c + 1); return w; };
    for (const [r, c] of shapes(d, L)) mats.push(take(r, c));
    return { d, L, H, mats, E: take(V, d), pos: positions(d) };
  }
  function positions(d) {
    const pos = new Float32Array(T * d);
    for (let p = 0; p < T; p++) for (let i = 0; i < d; i += 2) { const a = p * Math.exp(-i * Math.log(1e4) / d); pos[p * d + i] = Math.sin(a); pos[p * d + i + 1] = Math.cos(a); }
    return pos;
  }
  const mv = (w, x, r, c, out) => { for (let i = 0; i < r; i++) { let s = 0; const q = i * c; for (let j = 0; j < c; j += 4) s += w[q + j] * x[j] + w[q + j + 1] * x[j + 1] + w[q + j + 2] * x[j + 2] + w[q + j + 3] * x[j + 3]; out[i] = s; } };
  const rms = (h, z, d) => { let s = 0; for (let i = 0; i < d; i++) s += h[i] * h[i]; s = 1 / Math.sqrt(s / d + EPS); for (let i = 0; i < d; i++) z[i] = h[i] * s; };
  class Run {                                  // one title: keys and values of earlier tokens are cached
    constructor(M) { const { d, L } = M; this.M = M; this.n = 0; this.k = []; this.v = []; for (let l = 0; l < L; l++) { this.k.push(new Float32Array(T * d)); this.v.push(new Float32Array(T * d)); }
      this.z = new Float32Array(d); this.q = new Float32Array(3 * d); this.u = new Float32Array(d); this.m = new Float32Array(4 * d); this.lg = new Float32Array(V); this.p = new Float32Array(T); }
    push(t) {
      const { mats, E, d, L, H, pos } = this.M, dh = d / H, { z, q, u, m, p } = this, n = this.n++, h = new Float32Array(d);
      for (let i = 0; i < d; i++) h[i] = E[t * d + i] + pos[n * d + i];
      for (let l = 0; l < L; l++) {
        const K = this.k[l], W = this.v[l]; rms(h, z, d); mv(mats[4 * l], z, 3 * d, d, q);
        K.set(q.subarray(d, 2 * d), n * d); W.set(q.subarray(2 * d, 3 * d), n * d); u.fill(0);
        for (let a = 0; a < H; a++) { const o = a * dh; let mx = -1e30, s = 0;
          for (let j = 0; j <= n; j++) { let e = 0; for (let i = 0; i < dh; i++) e += q[o + i] * K[j * d + o + i]; p[j] = e / Math.sqrt(dh); if (p[j] > mx) mx = p[j]; }
          for (let j = 0; j <= n; j++) s += p[j] = Math.exp(p[j] - mx);
          for (let j = 0; j <= n; j++) { const c = p[j] / s; for (let i = 0; i < dh; i++) u[o + i] += c * W[j * d + o + i]; } }
        mv(mats[4 * l + 1], u, d, d, z); for (let i = 0; i < d; i++) h[i] += z[i];
        rms(h, z, d); mv(mats[4 * l + 2], z, 4 * d, d, m); for (let i = 0; i < 4 * d; i++) if (m[i] < 0) m[i] = 0;
        mv(mats[4 * l + 3], m, d, 4 * d, z); for (let i = 0; i < d; i++) h[i] += z[i];
      }
      rms(h, z, d); mv(E, z, V, d, this.lg); for (let i = 0; i < V; i++) this.lg[i] /= Math.sqrt(d); return this.lg;
    }
  }
  function encode(tok, s) {
    const id = new Map(tok.pieces.map((p, i) => [p, i])), rank = tok.rank ??= new Map(tok.merges.map(([a, b], i) => [a + "\u0001" + b, i])), out = [];
    for (const w of s.match(/ ?[^ \n]+|\n| +/g) || []) { let t = [...w].filter(c => id.has(c));
      for (;;) { let best = 1e9; for (let i = 0; i + 1 < t.length; i++) best = Math.min(best, rank.get(t[i] + "\u0001" + t[i + 1]) ?? 1e9); if (best === 1e9) break;
        const [a, b] = tok.merges[best], r = []; for (let i = 0; i < t.length; i++) if (t[i] === a && t[i + 1] === b) { r.push(a + b); i++; } else r.push(t[i]); t = r; }
      out.push(...t.map(p => id.get(p))); }
    return out;
  }
  // One title after "\n<date>[ start]". score = mean log-probability per written character, closing newline included (the board's ranking score).
  function write(M, tok, date, start = "", temp = .6, topP = .9, rep = 1.2, rnd = Math.random) {
    const ids = encode(tok, "\n" + date + (start ? " " + start : "")), run = new Run(M), seen = new Set(), steps = []; let lg, lp = 0, nch = 0, text = start ? " " + start : "", done = false;
    for (const t of ids) { lg = run.push(t); if (tok.pieces[t] !== "\n") seen.add(t); }
    while (run.n < T) {
      let mx = -1e30, s = 0; for (const x of lg) if (x > mx) mx = x; for (const x of lg) s += Math.exp(x - mx); const lse = mx + Math.log(s);
      const a = Array.from(lg, (x, i) => [i, (seen.has(i) ? (x > 0 ? x / rep : x * rep) : x) / temp]).sort((x, y) => y[1] - x[1]), m0 = a[0][1]; let tot = 0; for (const e of a) tot += e[1] = Math.exp(e[1] - m0);
      let cum = 0, k = 0; while (k < a.length && cum < topP * tot) cum += a[k++][1];
      let u = rnd() * cum, t = a[0][0]; for (let i = 0; i < k; i++) { t = a[i][0]; if ((u -= a[i][1]) < 0) break; }
      lp += lg[t] - lse; nch += tok.pieces[t].length; if (tok.pieces[t] === "\n") { done = true; break; }
      text += tok.pieces[t]; steps.push(tok.pieces[t]); seen.add(t); lg = run.push(t);
    }
    return { date, text: text.trim(), score: lp / Math.max(nch, 1), done, steps };
  }
  return { unpack, encode, write, Run };
})();
