// Background-music bed: decode the mp3, trim, and set its loudness a fixed number of dB UNDER the narration.
// Reads public/audio/levels.json (written by master.mjs); writes public/audio/music_bed.wav and adds musicLufs to levels.json.
// Usage: node scripts/music.mjs [dbBelowNarration=14] [seconds=100]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { lufs, peakDb, readWav, writeWav } from "./audiolib.mjs";

const below = Number(process.argv[2] ?? 14), seconds = Number(process.argv[3] ?? 100);
const mp3 = fs.readdirSync("public/audio").find((f) => f.endsWith(".mp3"));
if (!mp3) throw new Error("no .mp3 in public/audio");
const ffmpeg = (function find(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { const r = find(p); if (r) return r; } else if (e.name === "ffmpeg.exe") return p;
  }
})("node_modules/@remotion/compositor-win32-x64-msvc");
fs.mkdirSync("scratch", { recursive: true });
execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", `public/audio/${mp3}`, "-t", String(seconds), "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", "scratch/music_raw.wav"]);
const { fs: rate, ch } = readWav("scratch/music_raw.wav");
const levels = JSON.parse(fs.readFileSync("public/audio/levels.json", "utf8"));
const target = levels.narrationLufsAfter - below;
const cur = lufs(ch, rate), gainDb = target - cur, g = 10 ** (gainDb / 20);
const out = ch.map((c) => c.map((v) => v * g));
writeWav("public/audio/music_bed.wav", out, rate);
levels.musicLufsBefore = +cur.toFixed(1);
levels.musicLufsTarget = +target.toFixed(1);
levels.musicGainDb = +gainDb.toFixed(1);
levels.musicPeakDb = +peakDb(out).toFixed(1);
fs.writeFileSync("public/audio/levels.json", JSON.stringify(levels, null, 2));
console.log(`music (${mp3}): ${cur.toFixed(1)} LUFS -> ${target.toFixed(1)} LUFS (gain ${gainDb.toFixed(1)} dB, ${below} dB under the narration), peak ${peakDb(out).toFixed(1)} dBFS`);
