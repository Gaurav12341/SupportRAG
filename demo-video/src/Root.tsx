import React from "react";
import { AbsoluteFill, Audio, Composition, Sequence, staticFile } from "remotion";
import { Background } from "./common";
import { FPS, SCENES, TOTAL } from "./timeline";
import { Hook } from "./scenes/Hook";
import { DemoScene } from "./scenes/DemoScene";
import { Offline } from "./scenes/Offline";
import { Online } from "./scenes/Online";
import { Proof } from "./scenes/Proof";
import { End } from "./scenes/End";

const COMPS: Record<string, React.FC> = { hook: Hook, demo: DemoScene, offline: Offline, online: Online, proof: Proof, end: End };

// Music bed (already mastered 14 dB under the narration by scripts/music.mjs): fades in/out and ducks another 3 dB while the narrator speaks.
const SPEECH = Object.values(SCENES).flatMap((s) => s.beats.map((b) => [s.from + b.start, s.from + b.start + b.frames] as const));
const musicVolume = (f: number) => {
  const fade = Math.min(1, f / 45, (TOTAL - f) / 75);
  let duck = 1;
  for (const [a, b] of SPEECH) {
    const d = Math.min(1, Math.max(0, (f - (a - 8)) / 8)) * Math.min(1, Math.max(0, (b + 10 - f) / 10));
    duck = Math.min(duck, 1 - 0.3 * d);
  }
  return Math.max(0, fade) * duck;
};

const Video: React.FC = () => (
  <AbsoluteFill>
    <Background />
    <Audio src={staticFile("audio/music_bed.wav")} volume={musicVolume} />
    {Object.values(SCENES).map((s) => {
      const C = COMPS[s.id];
      return (
        <Sequence key={s.id} from={s.from} durationInFrames={s.frames}>
          <C />
        </Sequence>
      );
    })}
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <Composition id="Demo" component={Video} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} />
);
