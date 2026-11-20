import React from "react";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { FastForward } from "lucide-react";
import { Scene } from "../common";
import { C, F, Pill, prog } from "../theme";
import { Cam, DEMO_SEGS, demoSegStart, FPS } from "../timeline";

// Browser window: a 1440x810 viewport onto the 1600x900 recording, moved and zoomed by a camera so text stays readable on a phone.
const WX = 240;
const WY = 40;
const BAR = 34;
const VW = 1440;
const VH = 810;
const S0 = VW / 1600; // zoom 1 = whole recording visible

// ---- camera: the pose of each segment is reached during its first frames; cam2 later in the segment ----
type Key = { f: number; cam: Cam; dur: number };
const KEYS: Key[] = [];
DEMO_SEGS.forEach((s, i) => {
  KEYS.push({ f: demoSegStart(i), cam: s.cam, dur: 16 });
  if (s.cam2) KEYS.push({ f: demoSegStart(i) + s.cam2.at, cam: s.cam2.cam, dur: 22 });
});
const ez = Easing.bezier(0.45, 0, 0.2, 1);
const camAt = (f: number): Cam => {
  let k = 0;
  for (let i = 0; i < KEYS.length; i++) if (KEYS[i].f <= f) k = i;
  const cur = KEYS[k];
  const prev = KEYS[Math.max(0, k - 1)].cam;
  const t = k === 0 ? 1 : ez(Math.min(1, Math.max(0, (f - cur.f) / cur.dur)));
  return [0, 1, 2].map((j) => prev[j] + (cur.cam[j] - prev[j]) * t) as Cam;
};

// ---- rings drawn in recording coordinates (so they stay glued to the UI) ----
const Ring: React.FC<{ x: number; y: number; w: number; h: number; color: string; at: number; until: number }> = ({ x, y, w, h, color, at, until }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 8) * (1 - prog(f, until - 8, until));
  if (p <= 0.01) return null;
  const pulse = 0.5 + 0.5 * Math.sin(f / 5);
  return (
    <div
      style={{
        position: "absolute",
        left: x - 5,
        top: y - 5,
        width: w + 10,
        height: h + 10,
        borderRadius: 9,
        border: `3px solid ${color}`,
        boxShadow: `0 0 ${10 + pulse * 16}px ${color}99`,
        opacity: p,
        transform: `scale(${0.97 + 0.03 * p})`,
      }}
    />
  );
};

// ---- screen-space tag (readable regardless of zoom) ----
const Tag: React.FC<{ at: number; until: number; color: string; children: React.ReactNode }> = ({ at, until, color, children }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, at + 9) * (1 - prog(f, until - 8, until));
  if (p <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: WX, width: VW + 4, top: WY + BAR + VH - 78, display: "flex", justifyContent: "center", opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
      <Pill color={color} size={32} style={{ background: C.bg, padding: "12px 28px", boxShadow: `0 10px 40px #000a, 0 0 30px ${color}44` }}>
        {children}
      </Pill>
    </div>
  );
};

const CHIPS: [number, number, number][] = [
  [129, 259, 22], // step 1 -> source 1
  [129, 333, 22], // step 2 -> source 2
  [129, 427, 48], // step 3 -> sources 1 and 2
  [129, 521, 22], // step 4 -> source 2
  [129, 596, 22], // step 5 -> source 1
];

export const DemoScene: React.FC = () => {
  const f = useCurrentFrame();
  const st = (i: number) => demoSegStart(i);
  const [cx, cy, z] = camAt(f);
  const s = S0 * z;
  const tx = Math.min(0, Math.max(VW - 1600 * s, VW / 2 - cx * s));
  const ty = Math.min(0, Math.max(VH - 900 * s, VH / 2 - cy * s));

  let badge: string | null = null;
  DEMO_SEGS.forEach((g, i) => {
    if (f >= st(i) && f < st(i) + g.frames) badge = g.cut ? "model wait skipped" : g.rate > 1.2 ? `${g.rate}× speed` : null;
  });
  const inW = prog(f, 0, 14);

  return (
    <Scene id="demo">
      <AbsoluteFill style={{ opacity: inW, transform: `translateY(${(1 - inW) * 40}px) scale(${0.97 + 0.03 * inW})` }}>
        <div
          style={{
            position: "absolute",
            left: WX - 2,
            top: WY - 2,
            width: VW + 4,
            height: VH + BAR + 4,
            borderRadius: 18,
            overflow: "hidden",
            border: `2px solid ${C.line}`,
            boxShadow: `0 40px 120px #000a, 0 0 80px ${C.blue}22`,
            background: "#fff",
          }}
        >
          <div style={{ height: BAR, background: "#1a1f2b", display: "flex", alignItems: "center", gap: 9, padding: "0 16px", borderBottom: `1px solid ${C.line}` }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
              <div key={c} style={{ width: 12, height: 12, borderRadius: 6, background: c }} />
            ))}
            <div style={{ marginLeft: 18, padding: "3px 18px", borderRadius: 8, background: "#0e121a", color: C.muted, fontFamily: F.mono, fontSize: 15 }}>
              localhost:3000 · live session
            </div>
          </div>
          <div style={{ position: "relative", width: VW, height: VH, overflow: "hidden", background: "#f2f4f7" }}>
            <div style={{ position: "absolute", left: 0, top: 0, width: 1600, height: 900, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
              {DEMO_SEGS.map((g, i) => (
                <Sequence key={i} from={st(i)} durationInFrames={g.frames}>
                  <OffthreadVideo src={staticFile("footage/session.mp4")} startFrom={Math.round(g.src * FPS)} playbackRate={g.rate} muted style={{ width: 1600, height: 900 }} />
                </Sequence>
              ))}
              {/* rings, in recording px */}
              {CHIPS.map(([x, y, w], i) => (
                <Ring key={i} x={x - 2} y={y - 2} w={w + 4} h={22} color={C.blue} at={st(2) + 12 + i * 5} until={st(2) + 60} />
              ))}
              <Ring x={1206} y={186} w={366} h={96} color={C.mint} at={st(2) + 66} until={st(2) + 118} />
              <Ring x={174} y={14} w={140} h={20} color={C.blue} at={st(6) + 4} until={st(6) + 34} />
              <Ring x={1210} y={660} w={180} h={22} color={C.amber} at={st(6) + 40} until={st(6) + 76} />
              <Ring x={174} y={14} w={122} h={20} color={C.violet} at={st(11) + 4} until={st(11) + 42} />
              <Ring x={1206} y={186} w={250} h={46} color={C.mint} at={st(11) + 48} until={st(11) + 94} />
              <Ring x={1210} y={602} w={130} h={22} color={C.mint} at={st(11) + 66} until={st(11) + 94} />
              <Ring x={82} y={610} w={1100} h={100} color={C.amber} at={st(15) + 6} until={st(15) + 64} />
            </div>
          </div>
        </div>

        {badge && (
          <div style={{ position: "absolute", right: 250, top: 58, zIndex: 5 }}>
            <Pill color={C.blue} size={24} style={{ background: C.bg }}>
              <FastForward size={26} /> {badge}
            </Pill>
          </div>
        )}

        <Tag at={st(2) + 10} until={st(2) + 62} color={C.blue}>
          every step cites its source: 2 different docs
        </Tag>
        <Tag at={st(2) + 64} until={st(2) + 118} color={C.mint}>
          6 passages read, 2 cited
        </Tag>
        <Tag at={st(6) + 3} until={st(6) + 36} color={C.blue}>
          not signed in: public docs only
        </Tag>
        <Tag at={st(6) + 38} until={st(6) + 78} color={C.amber}>
          covers the question: partial
        </Tag>
        <Tag at={st(11) + 3} until={st(11) + 44} color={C.violet}>
          signed in: member with 4 licenses
        </Tag>
        <Tag at={st(11) + 46} until={st(11) + 96} color={C.mint}>
          official, locked doc: covers the question fully
        </Tag>
        <Tag at={st(15) + 5} until={st(15) + 66} color={C.amber}>
          no document answers it, so no guess
        </Tag>
      </AbsoluteFill>
    </Scene>
  );
};
