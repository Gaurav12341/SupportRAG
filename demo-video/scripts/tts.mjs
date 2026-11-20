// Narration with Kokoro-82M (local, ONNX, CPU). One WAV per beat + public/audio/beats.json (durations).
// Usage: node scripts/tts.mjs [voice] [--sample]   (--sample = one short line to compare voices)
import { KokoroTTS } from "kokoro-js";
import fs from "node:fs";
import path from "node:path";

const cfg = JSON.parse(fs.readFileSync("narration.json", "utf8"));
const args = process.argv.slice(2);
const sample = args.includes("--sample");
const voice = args.find((a) => !a.startsWith("--")) ?? cfg.voice;

const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);

log("loading Kokoro-82M (q8), cached after the first run");
const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
  dtype: "q8",
  device: "cpu",
});
log(`model ready, voice=${voice}`);

if (sample) {
  fs.mkdirSync("public/audio/samples", { recursive: true });
  const text = cfg.beats[1].text + " " + cfg.beats[2].text;
  const a = await tts.generate(text, { voice, speed: cfg.speed });
  const f = `public/audio/samples/${voice}.wav`;
  a.save(f);
  log(`saved ${f}`);
  process.exit(0);
}

fs.mkdirSync("public/audio/raw", { recursive: true });
const out = [];
for (const b of cfg.beats) {
  const a = await tts.generate(b.text, { voice, speed: cfg.speed });
  const f = path.join("public/audio/raw", `${b.id}.wav`); // mastered later by scripts/master.mjs
  a.save(f);
  const dur = +(a.audio.length / a.sampling_rate).toFixed(3);
  out.push({ ...b, dur });
  log(`${b.id}: ${dur}s`);
}
const total = out.reduce((x, y) => x + y.dur, 0);
fs.writeFileSync("public/audio/beats.json", JSON.stringify({ voice, total, beats: out }, null, 2));
log(`narration total ${total.toFixed(1)}s over ${out.length} beats`);
