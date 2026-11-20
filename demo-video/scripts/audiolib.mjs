// Small audio toolkit (no dependencies): WAV I/O, BS.1770-4 integrated loudness (LUFS), compressor, look-ahead limiter.
import fs from "node:fs";

export function readWav(file) {
  const b = fs.readFileSync(file);
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === "fmt ") fmt = { tag: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), fs: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === "data") { data = b.subarray(p + 8, Math.min(b.length, p + 8 + size)); break; }
    p += 8 + size + (size & 1);
  }
  if (!fmt || !data) throw new Error("bad wav " + file);
  const bytes = fmt.bits / 8, n = Math.floor(data.length / bytes / fmt.ch);
  const ch = Array.from({ length: fmt.ch }, () => new Float32Array(n));
  for (let i = 0; i < n; i++)
    for (let c = 0; c < fmt.ch; c++) {
      const o = (i * fmt.ch + c) * bytes;
      ch[c][i] = fmt.tag === 3 ? data.readFloatLE(o) : fmt.bits === 16 ? data.readInt16LE(o) / 32768 : data.readInt32LE(o) / 2147483648;
    }
  return { fs: fmt.fs, ch };
}

export function writeWav(file, ch, rate) {
  const n = ch[0].length, nc = ch.length, buf = Buffer.alloc(44 + n * nc * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * nc * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(nc, 22); buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * nc * 2, 28); buf.writeUInt16LE(nc * 2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * nc * 2, 40);
  for (let i = 0; i < n; i++)
    for (let c = 0; c < nc; c++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767))), 44 + (i * nc + c) * 2);
  fs.writeFileSync(file, buf);
}

function biquad(x, [b0, b1, b2, a0, a1, a2]) {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
function kWeight(x, rate) {
  const A = 10 ** (4 / 40), w0 = (2 * Math.PI * 1681.974450955533) / rate, al = Math.sin(w0) / (2 * 0.7071752369554196), c = Math.cos(w0), sA = Math.sqrt(A);
  const shelf = [A * ((A + 1) + (A - 1) * c + 2 * sA * al), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - 2 * sA * al), (A + 1) - (A - 1) * c + 2 * sA * al, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - 2 * sA * al];
  const w1 = (2 * Math.PI * 38.13547087602444) / rate, a1 = Math.sin(w1) / (2 * 0.5003270373238773), c1 = Math.cos(w1);
  const hp = [(1 + c1) / 2, -(1 + c1), (1 + c1) / 2, 1 + a1, -2 * c1, 1 - a1];
  return biquad(biquad(x, shelf), hp);
}

/** Integrated loudness in LUFS (BS.1770-4, gated). `ch` = array of Float32Array (channels weighted 1). */
export function lufs(ch, rate) {
  const w = ch.map((c) => kWeight(c, rate));
  const blk = Math.round(0.4 * rate), hop = Math.round(0.1 * rate), n = w[0].length, ms = [];
  for (let s = 0; s + blk <= n; s += hop) {
    let z = 0;
    for (const c of w) { let a = 0; for (let i = s; i < s + blk; i++) a += c[i] * c[i]; z += a / blk; }
    ms.push(z);
  }
  const L = (z) => -0.691 + 10 * Math.log10(z);
  const abs = ms.filter((z) => L(z) > -70);
  if (!abs.length) return -Infinity;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const g = abs.filter((z) => L(z) > rel);
  return L(g.reduce((a, b) => a + b, 0) / g.length);
}

export const peakDb = (ch) => 20 * Math.log10(Math.max(1e-9, ...ch.map((c) => c.reduce((m, v) => Math.max(m, Math.abs(v)), 0))));

/** Feed-forward compressor (peak detector, soft knee). */
export function compress(x, rate, { thresh = -26, ratio = 3, knee = 6, attack = 0.004, release = 0.12 } = {}) {
  const out = new Float32Array(x.length), aA = Math.exp(-1 / (attack * rate)), aR = Math.exp(-1 / (release * rate));
  let env = 0;
  for (let i = 0; i < x.length; i++) {
    const a = Math.abs(x[i]);
    env = a > env ? aA * env + (1 - aA) * a : aR * env + (1 - aR) * a;
    const d = 20 * Math.log10(Math.max(env, 1e-9)), o = d - thresh;
    let gr = 0;
    if (2 * o < -knee) gr = 0;
    else if (2 * Math.abs(o) <= knee) gr = ((1 - 1 / ratio) * (o + knee / 2) ** 2) / (2 * knee);
    else gr = (1 - 1 / ratio) * o;
    out[i] = x[i] * 10 ** (-gr / 20);
  }
  return out;
}

/** Look-ahead brick-wall limiter. */
export function limit(x, rate, ceilDb = -2, { look = 0.003, release = 0.08 } = {}) {
  const ceil = 10 ** (ceilDb / 20), L = Math.max(1, Math.round(look * rate)), n = x.length;
  const need = new Float32Array(n);
  for (let i = 0; i < n; i++) need[i] = Math.min(1, ceil / Math.max(Math.abs(x[i]), 1e-9));
  const out = new Float32Array(n), aR = Math.exp(-1 / (release * rate));
  let g = 1;
  for (let i = 0; i < n; i++) {
    let m = 1;
    for (let k = 0; k <= L && i + k < n; k++) if (need[i + k] < m) m = need[i + k];
    g = m < g ? m : aR * g + (1 - aR) * m; // instant attack (look-ahead), smooth release
    out[i] = x[i] * Math.min(g, need[i]);
  }
  return out;
}
