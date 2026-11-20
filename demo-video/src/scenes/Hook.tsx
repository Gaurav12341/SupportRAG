import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Bot, CircleHelp, ShieldCheck, FileCheck2 } from "lucide-react";
import { Scene } from "../common";
import { C, F, Pill, prog, useSpring } from "../theme";
import { beat, cue } from "../timeline";

const Word: React.FC<{ at: number; children: React.ReactNode; color?: string; size?: number; weight?: number }> = ({
  at,
  children,
  color = C.text,
  size = 120,
  weight = 800,
}) => {
  const s = useSpring(at, { damping: 14, stiffness: 170, mass: 0.6 });
  return (
    <span
      style={{
        display: "inline-block",
        marginRight: size * 0.26,
        fontSize: size,
        fontWeight: weight,
        color,
        opacity: Math.min(1, s * 1.6),
        transform: `translateY(${(1 - s) * 60}px) scale(${0.9 + 0.1 * s})`,
        letterSpacing: -2,
      }}
    >
      {children}
    </span>
  );
};

const Floating: React.FC<{ x: number; y: number; at: number; i: number; color: string }> = ({ x, y, at, i, color }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 12);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + Math.sin((f + i * 17) / 14) * 12,
        opacity: p * 0.9,
        transform: `rotate(${Math.sin((f + i * 9) / 20) * 14}deg) scale(${p})`,
        color,
      }}
    >
      <CircleHelp size={72 + (i % 3) * 18} strokeWidth={2.2} />
    </div>
  );
};

const NameTag: React.FC = () => {
  const f = useCurrentFrame();
  const p = prog(f, 8, 22) * (1 - prog(f, 168, 184));
  return (
    <div style={{ position: "absolute", left: 96, top: 54, opacity: p, transform: `translateX(${(1 - p) * -30}px)`, fontFamily: F.sans }}>
      <Pill color={C.blue} size={28} style={{ background: "#0d1320" }}>
        Gaurav Raj <span style={{ color: C.muted, fontWeight: 600 }}>· Backend &amp; Applied AI Engineer</span>
      </Pill>
    </div>
  );
};

export const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const h1 = beat("hook", "h1");
  const h2 = beat("hook", "h2");
  const slam = h1.start + Math.round(h1.frames * 0.5);
  const aOut = prog(f, h2.start - 8, h2.start + 6);

  // glitch for the word "guess."
  const since = f - slam;
  const decay = since < 0 ? 0 : Math.max(0, 1 - since / 42);
  const gs = useSpring(slam, { damping: 9, stiffness: 220, mass: 0.7 });
  const jx = Math.sin(f * 2.9) * 10 * decay;
  const jy = Math.cos(f * 3.7) * 6 * decay;
  const split = 9 * decay;

  const citesAt = cue("hook", "h2", "cites");
  const orAt = cue("hook", "h2", "or");
  const knowAt = cue("hook", "h2", "I");
  const pulse = 0.5 + 0.5 * Math.sin(f / 7);
  const bIn = prog(f, h2.start - 2, h2.start + 8);

  return (
    <Scene id="hook">
      <NameTag />
      {/* PART A: the problem */}
      <AbsoluteFill style={{ opacity: 1 - aOut, transform: `translateY(${-aOut * 70}px) scale(${1 - aOut * 0.06})`, filter: `blur(${aOut * 8}px)` }}>
        {[...Array(7)].map((_, i) => (
          <Floating
            key={i}
            i={i}
            at={slam + 4 + i * 3}
            color={i % 2 ? C.red : C.amber}
            x={[190, 1540, 330, 1420, 120, 1700, 900][i]}
            y={[170, 230, 760, 700, 450, 520, 90][i]}
          />
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", fontFamily: F.sans }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}>
            <Bot size={96} color={C.muted} strokeWidth={1.8} style={{ opacity: prog(f, h1.start, h1.start + 10) }} />
          </div>
          <div>
            {["Most", "AI", "support", "bots"].map((w, i) => (
              <Word key={w} at={h1.start + i * 5} size={118}>
                {w}
              </Word>
            ))}
          </div>
          <div
            style={{
              fontSize: 330,
              fontWeight: 900,
              lineHeight: 1.0,
              letterSpacing: -10,
              color: C.red,
              opacity: since < 0 ? 0 : 1,
              transform: `translate(${jx}px, ${jy}px) scale(${0.55 + 0.45 * gs + (1 - gs) * 0.9})`,
              textShadow: `${split}px 0 0 ${C.blue}, ${-split}px 0 0 ${C.mint}, 0 0 ${60 * decay + 20}px ${C.red}88`,
            }}
          >
            guess.
          </div>
        </div>
      </AbsoluteFill>

      {/* PART B: the answer */}
      <AbsoluteFill style={{ opacity: bIn }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: F.sans }}>
          <div style={{ marginBottom: 0 }}>
            <Word at={h2.start + 2} size={64} color={C.muted} weight={600}>
              This
            </Word>
            <Word at={h2.start + 6} size={64} color={C.muted} weight={600}>
              one
            </Word>
          </div>
          <div style={{ position: "relative", display: "inline-block" }}>
            <div
              style={{
                fontSize: 168,
                fontWeight: 900,
                letterSpacing: -5,
                lineHeight: 1.08,
                background: `linear-gradient(90deg, ${C.mint}, ${C.blue})`,
                WebkitBackgroundClip: "text",
                color: "transparent",
                opacity: Math.min(1, useSpring(citesAt - 2) * 1.5),
                transform: `translateY(${(1 - useSpring(citesAt - 2)) * 50}px)`,
              }}
            >
              cites its sources
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 4,
                background: `linear-gradient(90deg, ${C.mint}, ${C.blue})`,
                width: `${prog(f, citesAt + 6, citesAt + 26) * 100}%`,
                marginTop: 2,
              }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "center", gap: 20, marginTop: 34, height: 70 }}>
            {["1", "2", "3"].map((n, i) => {
              const p = prog(f, citesAt + 14 + i * 6, citesAt + 26 + i * 6);
              return (
                <div key={n} style={{ opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${0.8 + 0.2 * p})` }}>
                  <Pill color={C.mint} mono size={34}>
                    <FileCheck2 size={34} /> [{n}]
                  </Pill>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 40 }}>
            <Word at={orAt} size={64} color={C.muted} weight={600}>
              …or says
            </Word>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 30,
              opacity: Math.min(1, useSpring(knowAt - 2) * 1.5),
              transform: `scale(${0.85 + 0.15 * useSpring(knowAt - 2)})`,
            }}
          >
            <ShieldCheck size={120} color={C.amber} strokeWidth={2} />
            <span
              style={{
                fontSize: 150,
                fontWeight: 900,
                letterSpacing: -4,
                color: C.amber,
                textShadow: `0 0 ${30 + pulse * 40}px ${C.amber}77`,
              }}
            >
              “I don’t know.”
            </span>
          </div>
        </div>
      </AbsoluteFill>
    </Scene>
  );
};
