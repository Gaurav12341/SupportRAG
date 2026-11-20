// Mastering for the narration: compressor -> make-up gain (solved to hit the loudness target) -> look-ahead limiter.
// Reads public/audio/raw/<beat>.wav (Kokoro output), writes public/audio/<beat>.wav and public/audio/levels.json.
// Usage: node scripts/master.mjs [targetLufs=-14.8] [ceilingDb=-2]
import fs from "node:fs";
import { compress, limit, lufs, peakDb, readWav, writeWav } from "./audiolib.mjs";

const target = Number(process.argv[2] ?? -14.8), ceil = Number(process.argv[3] ?? -2);
const beats = JSON.parse(fs.readFileSync("public/audio/beats.json", "utf8")).beats;
const raw = beats.map((b) => ({ id: b.id, ...readWav(`public/audio/raw/${b.id}.wav`) }));
const rate = raw[0].fs;
const comp = raw.map((r) => compress(r.ch[0], rate));

const render = (gainDb) => comp.map((c) => limit(c.map((v) => v * 10 ** (gainDb / 20)), rate, ceil));
const measure = (outs) => {
  const total = outs.reduce((n, o) => n + o.length, 0), all = new Float32Array(total);
  let p = 0;
  for (const o of outs) { all.set(o, p); p += o.length; }
  return lufs([all], rate);
};

const before = measure(raw.map((r) => r.ch[0]));
let lo = 0, hi = 30, outs = null;
for (let i = 0; i < 14; i++) {
  const mid = (lo + hi) / 2;
  outs = render(mid);
  if (measure(outs) < target) lo = mid; else hi = mid;
}
const gain = (lo + hi) / 2;
outs = render(gain);
const after = measure(outs);
raw.forEach((r, i) => writeWav(`public/audio/${r.id}.wav`, [outs[i]], rate));
const peak = Math.max(...outs.map((o) => peakDb([o])));
fs.writeFileSync("public/audio/levels.json", JSON.stringify({ narrationLufsBefore: +before.toFixed(1), narrationLufsAfter: +after.toFixed(1), makeupGainDb: +gain.toFixed(1), peakDb: +peak.toFixed(1) }, null, 2));
console.log(`narration: ${before.toFixed(1)} LUFS -> ${after.toFixed(1)} LUFS (target ${target}), make-up ${gain.toFixed(1)} dB, peak ${peak.toFixed(1)} dBFS`);
