import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C, F, prog } from "./theme";
import { SCENES } from "./timeline";

export const Background: React.FC = () => {
  const f = useCurrentFrame();
  const x = 50 + Math.sin(f / 90) * 14;
  const y = 40 + Math.cos(f / 120) * 12;
  const mask = "radial-gradient(ellipse at center, black 25%, transparent 78%)";
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 620px at ${x}% ${y}%, rgba(91,157,255,0.16), transparent 60%), radial-gradient(760px 520px at ${100 - x}% ${100 - y}%, rgba(62,230,176,0.09), transparent 60%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line}66 1px, transparent 1px), linear-gradient(90deg, ${C.line}66 1px, transparent 1px)`,
          backgroundSize: "72px 72px",
          backgroundPosition: `${-f * 0.35}px ${-f * 0.35}px`,
          maskImage: mask,
          WebkitMaskImage: mask,
        }}
      />
    </AbsoluteFill>
  );
};

/** Word-by-word captions, highlighted as the line is spoken (position by character count). */
export const Captions: React.FC<{ scene: string }> = ({ scene }) => {
  const f = useCurrentFrame();
  const b = SCENES[scene].beats.find((x) => f >= x.start - 2 && f < x.start + x.frames + 8);
  if (!b) return null;
  const words = b.text.split(" ");
  const total = b.text.length;
  const p = (f - b.start) / b.frames;
  let chars = 0;
  const opacity = prog(f, b.start - 2, b.start + 4) * (1 - prog(f, b.start + b.frames + 2, b.start + b.frames + 8));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", opacity }}>
      <div
        style={{
          maxWidth: 1560,
          textAlign: "center",
          padding: "14px 34px",
          borderRadius: 18,
          background: "rgba(9,11,16,0.78)",
          border: `1px solid ${C.line}`,
          backdropFilter: "blur(8px)",
          fontFamily: F.sans,
          fontSize: 38,
          fontWeight: 600,
          lineHeight: 1.25,
        }}
      >
        {words.map((w, i) => {
          const spoken = (chars + w.length / 2) / total <= p + 0.03;
          chars += w.length + 1;
          return (
            <span key={i} style={{ color: spoken ? C.text : "#5d687b" }}>
              {w}{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const SceneAudio: React.FC<{ scene: string }> = ({ scene }) => (
  <>
    {SCENES[scene].beats.map((b) => (
      <Sequence key={b.id} from={b.start} durationInFrames={b.frames + 6}>
        <Audio src={staticFile(`audio/${b.id}.wav`)} volume={1} />
      </Sequence>
    ))}
  </>
);

/** Fade in/out, narration audio and captions for one scene. */
export const Scene: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
  const f = useCurrentFrame();
  const total = SCENES[id].frames;
  const o = Math.min(prog(f, 0, 7), 1 - prog(f, total - 7, total));
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: o }}>{children}</AbsoluteFill>
      <SceneAudio scene={id} />
      <Captions scene={id} />
    </AbsoluteFill>
  );
};

export const PhaseTag: React.FC<{ n: string; title: string; sub: string; color: string; at: number }> = ({ n, title, sub, color, at }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 14);
  return (
    <div
      style={{
        position: "absolute",
        left: 96,
        top: 56,
        display: "flex",
        alignItems: "center",
        gap: 22,
        opacity: p,
        transform: `translateX(${(1 - p) * -40}px)`,
        fontFamily: F.sans,
      }}
    >
      <div
        style={{
          width: 74,
          height: 74,
          borderRadius: 20,
          background: `${color}22`,
          border: `2px solid ${color}`,
          color,
          display: "grid",
          placeItems: "center",
          fontSize: 38,
          fontWeight: 800,
        }}
      >
        {n}
      </div>
      <div>
        <div style={{ fontSize: 46, fontWeight: 800, color: C.text, letterSpacing: -0.5 }}>{title}</div>
        <div style={{ fontSize: 24, color: C.muted, marginTop: 2 }}>{sub}</div>
      </div>
    </div>
  );
};
