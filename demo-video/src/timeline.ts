// Frame-exact timing: every scene is laid out from the real narration audio (public/audio/beats.json).
import data from "../public/audio/beats.json";

export const FPS = 30;
const LEAD = 6; // frames of silence before a scene's first word
const GAP = 3; // frames between beats
const TAIL: Record<string, number> = { hook: 10, demo: 0, offline: 14, online: 14, proof: 16, end: 54 };

export type Beat = { id: string; scene: string; text: string; start: number; frames: number };
export type Scene = { id: string; from: number; frames: number; beats: Beat[] };

// The demo scene is cut from the real recording (public/footage/session.mp4, 151 s, one continuous session:
// guest question -> guest kubectl question -> real sign-in as a licensed member -> same question -> an unanswerable question).
// Typing / waiting is sped up (badge shows the factor); long model waits are cut (badge says so). `src` = start second in the recording.
// `cam` = camera pose [centre x, centre y (recording px), zoom] reached during the first frames of the segment; `cam2` = a later pose.
export type Cam = [number, number, number];
export type Seg = { src: number; rate: number; frames: number; cam: Cam; cam2?: { at: number; cam: Cam }; cut?: boolean };
const INPUT: Cam = [560, 790, 1.6];
const WAIT: Cam = [640, 430, 1.25];
export const DEMO_SEGS: Seg[] = [
  { src: 17.4, rate: 3.0, frames: 54, cam: INPUT }, // 0  type question 1 (guest)
  { src: 22.8, rate: 4.4, frames: 45, cam: WAIT }, // 1  wait for the answer
  { src: 29.4, rate: 1, frames: 120, cam: [640, 390, 1.5], cam2: { at: 58, cam: [1090, 360, 1.5] } }, // 2  cited answer, then the evidence panel
  { src: 34.4, rate: 3.2, frames: 60, cam: INPUT }, // 3  new conversation, type the kubectl question (guest)
  { src: 41.2, rate: 1, frames: 18, cam: WAIT, cut: true }, // 4  model wait skipped
  { src: 57.6, rate: 1, frames: 27, cam: WAIT, cut: true }, // 5
  { src: 58.5, rate: 1, frames: 78, cam: [640, 330, 1.45], cam2: { at: 36, cam: [1090, 380, 1.45] } }, // 6  guest answer: partial
  { src: 62.7, rate: 3.0, frames: 70, cam: [540, 430, 1.5] }, // 7  real sign-in
  { src: 70.1, rate: 4.0, frames: 45, cam: INPUT }, // 8  same question as a member
  { src: 76.0, rate: 1, frames: 15, cam: WAIT, cut: true }, // 9  model wait skipped
  { src: 120.4, rate: 1, frames: 24, cam: WAIT, cut: true }, // 10
  { src: 121.2, rate: 1, frames: 96, cam: [600, 290, 1.4], cam2: { at: 44, cam: [1090, 350, 1.5] } }, // 11 member answer: full
  { src: 125.6, rate: 4.0, frames: 40, cam: INPUT }, // 12 type the unanswerable question
  { src: 131.0, rate: 1, frames: 12, cam: WAIT, cut: true }, // 13 model wait skipped
  { src: 146.2, rate: 1, frames: 15, cam: WAIT, cut: true }, // 14
  { src: 146.7, rate: 1, frames: 66, cam: [640, 600, 1.3] }, // 15 refusal
];
export const demoSegStart = (i: number) => DEMO_SEGS.slice(0, i).reduce((s, x) => s + x.frames, 0);
const DEMO_FRAMES = demoSegStart(DEMO_SEGS.length);
const DEMO_STARTS: Record<string, number> = {
  d1: 6,
  d2: demoSegStart(3) + 2,
  d3: demoSegStart(7) + 4,
  d4: demoSegStart(11) - 52,
  d5: demoSegStart(12) + 2,
};

const order = ["hook", "demo", "offline", "online", "proof", "end"];
let cursor = 0;
export const SCENES: Record<string, Scene> = {};
for (const sid of order) {
  const bs = data.beats.filter((b: any) => b.scene === sid);
  let t = LEAD;
  const beats: Beat[] = [];
  for (const b of bs as any[]) {
    const frames = Math.ceil(b.dur * FPS);
    const start = sid === "demo" ? DEMO_STARTS[b.id] : t;
    beats.push({ id: b.id, scene: sid, text: b.text, start, frames });
    t = start + frames + GAP;
  }
  const frames = sid === "demo" ? DEMO_FRAMES : t + TAIL[sid];
  SCENES[sid] = { id: sid, from: cursor, frames, beats };
  cursor += frames;
}
export const TOTAL = cursor;

export const beat = (scene: string, id: string) => SCENES[scene].beats.find((b) => b.id === id)!;
export const beatEnd = (scene: string, id: string) => {
  const b = beat(scene, id);
  return b.start + b.frames;
};

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Frame (relative to the scene) at which `word` is spoken in beat `id`, by character position in the line. */
export const cue = (scene: string, id: string, word: string) => {
  const b = beat(scene, id);
  const target = norm(word);
  const words = b.text.split(/\s+/);
  let chars = 0;
  let hit = -1;
  for (const w of words) {
    if (norm(w) === target) {
      hit = chars;
      break;
    }
    chars += w.length + 1;
  }
  if (hit < 0) throw new Error(`cue: "${word}" not in beat ${id}`);
  return b.start + Math.round((hit / b.text.length) * b.frames);
};
