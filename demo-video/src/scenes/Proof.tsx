import React from "react";
import { useCurrentFrame } from "remotion";
import { BadgeCheck, ShieldCheck, ShieldAlert } from "lucide-react";
import { Scene } from "../common";
import { C, card, F, Pill, prog, useSpring } from "../theme";
import { beat, cue } from "../timeline";

const Tile: React.FC<{ at: number; color: string; icon: React.ReactNode; big: string; label: string; sub: string; w: number }> = ({ at, color, icon, big, label, sub, w }) => {
  const s = useSpring(at, { damping: 14, stiffness: 140, mass: 0.8 });
  return (
    <div
      style={{
        ...card,
        width: w,
        padding: "34px 38px",
        borderColor: color,
        boxShadow: `0 0 ${60 * Math.max(0, 1 - (0 + s)) + 30}px ${color}33`,
        opacity: Math.min(1, s * 1.8),
        transform: `translateY(${(1 - s) * 70}px) scale(${0.9 + 0.1 * s})`,
        fontFamily: F.sans,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18, color }}>{icon}</div>
      <div style={{ fontSize: 124, fontWeight: 900, color, letterSpacing: -4, lineHeight: 1.05, marginTop: 8 }}>{big}</div>
      <div style={{ fontSize: 31, fontWeight: 700, color: C.text, marginTop: 6 }}>{label}</div>
      <div style={{ fontSize: 22, color: C.muted, marginTop: 6 }}>{sub}</div>
    </div>
  );
};

export const Proof: React.FC = () => {
  const f = useCurrentFrame();
  const p1 = beat("proof", "p1");
  const p2 = beat("proof", "p2");
  const accAt = cue("proof", "p2", "seventynine");
  const unAt = cue("proof", "p2", "twelve");
  const titleIn = prog(f, p1.start, p1.start + 12);
  const titleUp = prog(f, p2.start - 6, p2.start + 10);
  const count = prog(f, accAt, accAt + 40);
  const ci = prog(f, accAt + 30, accAt + 50);
  return (
    <Scene id="proof">
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 520 - titleUp * 420,
          textAlign: "center",
          fontFamily: F.sans,
          opacity: titleIn,
          transform: `scale(${1 - titleUp * 0.45})`,
          transformOrigin: "50% 0%",
        }}
      >
        <span style={{ fontSize: 120, fontWeight: 900, letterSpacing: -3, color: C.text }}>
          Measured, <span style={{ color: C.mint }}>not claimed.</span>
        </span>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", gap: 36 }}>
        <Tile
          at={accAt - 4}
          color={C.mint}
          icon={<BadgeCheck size={54} />}
          big={`${(78.9 * count).toFixed(1)}%`}
          label="answer accuracy, held-out test set"
          sub={ci > 0.05 ? "30 / 38 held-out questions · 95% CI 63.7–88.9% · run once" : "scored by an LLM judge"}
          w={620}
        />
        <Tile
          at={unAt - 4}
          color={C.amber}
          icon={<ShieldAlert size={54} />}
          big="12 / 12"
          label="unanswerable questions refused"
          sub="including 4 near-miss traps"
          w={520}
        />
        <Tile
          at={cue("proof", "p2", "refused") + 6}
          color={C.red}
          icon={<ShieldCheck size={54} />}
          big="20 / 20"
          label="test prompts blocked"
          sub="my own 20 attack prompts · 0 / 20 normal ones wrongly blocked"
          w={520}
        />
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 770,
          textAlign: "center",
          opacity: prog(f, cue("proof", "p2", "refused") + 16, cue("proof", "p2", "refused") + 30),
        }}
      >
        <Pill color={C.muted} size={22} mono>
          every number copied from eval/results/ · LLM judge qwen3.8-27b · n = 38
        </Pill>
      </div>
    </Scene>
  );
};
