import React from "react";
import { useCurrentFrame } from "remotion";
import { Binary, Database, Eraser, EyeOff, FileText, KeyRound, Scissors } from "lucide-react";
import { PhaseTag, Scene } from "../common";
import { C, card, F, Pill, prog, useSpring } from "../theme";
import { beat, cue } from "../timeline";

const NW = 214;
const NG = 36;
const NX0 = (1920 - (7 * NW + 6 * NG)) / 2;
const NY = 392;
const NH = 232;

const NODES = [
  { icon: FileText, title: "Parse", sub: "HTML · MD · Q&A", color: C.blue, at: cue("offline", "f2", "parsed") },
  { icon: Eraser, title: "Clean", sub: "dedupe: one copy of every page", color: C.blue, at: cue("offline", "f2", "cleaned") },
  { icon: EyeOff, title: "Mask", sub: "secrets · emails · PII", color: C.amber, at: cue("offline", "f2", "masked") },
  { icon: Scissors, title: "Chunk", sub: "500 tokens, 50 overlap", color: C.violet, at: cue("offline", "f3", "chunked") },
  { icon: KeyRound, title: "Access level", sub: "public / internal / restricted", color: C.violet, at: cue("offline", "f3", "tagged") },
  { icon: Binary, title: "Embed", sub: "bge-small, 384-dim", color: C.mint, at: cue("offline", "f3", "embedded") },
  { icon: Database, title: "Qdrant", sub: "vectors + metadata", color: C.mint, at: cue("offline", "f3", "Qdrant") },
];

const SOURCES = [
  ["Kubernetes", 100],
  ["PostgreSQL", 78],
  ["Kafka", 65],
  ["GitHub Docs", 94],
  ["Stack Overflow Q&A", 200],
] as const;

const Node: React.FC<{ i: number }> = ({ i }) => {
  const n = NODES[i];
  const Icon = n.icon;
  const s = useSpring(n.at - 2, { damping: 13, stiffness: 170, mass: 0.7 });
  const f = useCurrentFrame();
  const glow = Math.max(0, 1 - (f - n.at) / 30);
  return (
    <div
      style={{
        ...card,
        position: "absolute",
        left: NX0 + i * (NW + NG),
        top: NY,
        width: NW,
        height: NH,
        padding: "22px 16px",
        textAlign: "center",
        opacity: Math.min(1, s * 1.8),
        transform: `translateY(${(1 - s) * 50}px) scale(${0.85 + 0.15 * s})`,
        borderColor: glow > 0.02 ? n.color : C.line,
        boxShadow: `0 0 ${50 * glow}px ${n.color}66`,
        fontFamily: F.sans,
      }}
    >
      <div
        style={{
          width: 86,
          height: 86,
          margin: "0 auto 14px",
          borderRadius: 24,
          background: `${n.color}20`,
          border: `2px solid ${n.color}`,
          display: "grid",
          placeItems: "center",
          color: n.color,
        }}
      >
        <Icon size={46} strokeWidth={2} />
      </div>
      <div style={{ fontSize: 30, fontWeight: 800, color: C.text, lineHeight: 1.1, whiteSpace: "nowrap" }}>{n.title}</div>
      <div style={{ fontSize: 18, color: C.muted, marginTop: 8, lineHeight: 1.2 }}>{n.sub}</div>
    </div>
  );
};

const Link: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const a = NODES[i + 1].at;
  const p = prog(f, a - 12, a);
  const x0 = NX0 + i * (NW + NG) + NW;
  // a travelling packet along the finished links
  const t = ((f * 0.045 + i * 0.37) % 1) * NG;
  return (
    <>
      <div style={{ position: "absolute", left: x0, top: NY + NH / 2 - 2, width: NG, height: 4, background: C.line, borderRadius: 2 }} />
      <div
        style={{
          position: "absolute",
          left: x0,
          top: NY + NH / 2 - 2,
          width: NG * p,
          height: 4,
          background: `linear-gradient(90deg, ${NODES[i].color}, ${NODES[i + 1].color})`,
          borderRadius: 2,
        }}
      />
      {p >= 1 && (
        <div
          style={{
            position: "absolute",
            left: x0 + t - 5,
            top: NY + NH / 2 - 6,
            width: 12,
            height: 12,
            borderRadius: 6,
            background: C.text,
            boxShadow: `0 0 14px ${NODES[i + 1].color}`,
          }}
        />
      )}
    </>
  );
};

const Stat: React.FC<{ at: number; x: number; big: React.ReactNode; label: string; color: string; w?: number; size?: number }> = ({ at, x, big, label, color, w = 520, size = 50 }) => {
  const s = useSpring(at, { damping: 15, stiffness: 140, mass: 0.8 });
  return (
    <div
      style={{
        ...card,
        position: "absolute",
        left: x,
        top: 720,
        width: w,
        padding: "20px 28px",
        opacity: Math.min(1, s * 1.8),
        transform: `translateY(${(1 - s) * 40}px)`,
        fontFamily: F.sans,
        borderColor: `${color}77`,
      }}
    >
      <div style={{ fontSize: size, fontWeight: 800, color, letterSpacing: -1, whiteSpace: "nowrap" }}>{big}</div>
      <div style={{ fontSize: 22, color: C.muted, marginTop: 4 }}>{label}</div>
    </div>
  );
};

export const Offline: React.FC = () => {
  const f = useCurrentFrame();
  const f1 = beat("offline", "f1");
  const f2 = beat("offline", "f2");
  const flow = prog(f, f2.start, f2.start + 22);
  return (
    <Scene id="offline">
      <PhaseTag n="1" title="Ingestion" sub="offline · runs once, before any question" color={C.blue} at={f1.start} />

      {/* source docs flowing in */}
      <div style={{ position: "absolute", left: NX0, top: 236, display: "flex", gap: 16, fontFamily: F.sans }}>
        {SOURCES.map(([name, pages], i) => {
          const p = prog(f, f1.start + 12 + i * 4, f1.start + 26 + i * 4);
          const out = prog(f, f2.start + 8 + i * 3, f2.start + 28 + i * 3);
          return (
            <div key={name} style={{ opacity: p * (1 - out * 0.65), transform: `translateY(${(1 - p) * 30 + out * 40}px)` }}>
              <Pill color={C.blue} size={22}>
                {name} <span style={{ color: C.muted, fontWeight: 600 }}>{pages}</span>
              </Pill>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: NX0, top: 322, width: 7 * NW + 6 * NG, height: 6, opacity: flow * 0.9 }}>
        <div style={{ width: `${flow * 100}%`, height: 3, background: `linear-gradient(90deg, ${C.blue}, ${C.mint})`, borderRadius: 2 }} />
      </div>

      {[...Array(6)].map((_, i) => (
        <Link key={i} i={i} />
      ))}
      {NODES.map((_, i) => (
        <Node key={i} i={i} />
      ))}

      <Stat at={cue("offline", "f2", "masked") + 4} x={NX0} big="21" label="emails & secrets masked" color={C.amber} w={470} />
      <Stat at={cue("offline", "f3", "chunked") + 6} x={NX0 + 502} big="537 pages → 2,602 chunks" label="small, searchable passages" color={C.violet} w={640} size={42} />
      <Stat
        at={cue("offline", "f3", "tagged") + 6}
        x={NX0 + 1174}
        big="1,749 · 596 · 257"
        label="public · internal · restricted (simulated)"
        color={C.mint}
        w={540} size={46}
      />
    </Scene>
  );
};
