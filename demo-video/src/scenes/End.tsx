import React from "react";
import { useCurrentFrame } from "remotion";
import { Github, Linkedin } from "lucide-react";
import { Scene } from "../common";
import { C, F, Pill, prog, useSpring } from "../theme";
import { beat } from "../timeline";

const STACK = ["Qdrant", "bge-small", "BM25 + RRF", "Groq gpt-oss-120b", "FastAPI", "Next.js", "Free & local-first"];

export const End: React.FC = () => {
  const f = useCurrentFrame();
  const e1 = beat("end", "e1");
  const s = useSpring(e1.start + 2, { damping: 13, stiffness: 140, mass: 0.8 });
  const pulse = 0.5 + 0.5 * Math.sin(f / 9);
  const link = (at: number) => ({ opacity: prog(f, at, at + 14), transform: `translateY(${(1 - prog(f, at, at + 14)) * 26}px)` });
  return (
    <Scene id="end">
      <div style={{ position: "absolute", left: 0, right: 0, top: 96, textAlign: "center", fontFamily: F.sans }}>
        <div style={{ fontSize: 32, color: C.mint, fontWeight: 800, letterSpacing: 6, opacity: prog(f, 4, 16) }}>SUPPORTRAG</div>
        <div
          style={{
            fontSize: 172,
            fontWeight: 900,
            letterSpacing: -6,
            lineHeight: 1.18,
            paddingBottom: 12,
            opacity: Math.min(1, s * 1.6),
            transform: `translateY(${(1 - s) * 70}px) scale(${0.92 + 0.08 * s})`,
            background: `linear-gradient(90deg, ${C.text} 20%, ${C.blue})`,
            WebkitBackgroundClip: "text",
            color: "transparent",
          }}
        >
          Gaurav Raj
        </div>
        <div style={{ fontSize: 40, color: C.muted, fontWeight: 600, opacity: prog(f, e1.start + 12, e1.start + 28) }}>
          Backend &amp; Applied AI Engineer · RAG that <span style={{ color: C.mint }}>cites</span> or <span style={{ color: C.amber }}>refuses</span>
        </div>
        <div style={{ marginTop: 44, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={link(e1.start + 22)}>
            <Pill color={C.blue} size={40} style={{ padding: "16px 40px", boxShadow: `0 0 ${24 + pulse * 30}px ${C.blue}55` }}>
              <Linkedin size={42} /> linkedin.com/in/gaurav-raj-405a96237
            </Pill>
          </div>
          <div style={link(e1.start + 32)}>
            <Pill color={C.mint} size={40} style={{ padding: "16px 40px", boxShadow: `0 0 ${24 + (1 - pulse) * 30}px ${C.mint}44` }}>
              <Github size={42} /> github.com/Gaurav12341/SupportRAG
            </Pill>
          </div>
        </div>
        <div style={{ marginTop: 40, display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", padding: "0 120px" }}>
          {STACK.map((t, i) => {
            const p = prog(f, e1.start + 40 + i * 3, e1.start + 54 + i * 3);
            return (
              <div key={t} style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
                <Pill color={C.muted} size={22}>
                  {t}
                </Pill>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop: 26, fontSize: 20, color: "#5f6b7e", opacity: prog(f, e1.start + 64, e1.start + 80) }}>
          Access levels and demo users are simulated on public docs.
        </div>
      </div>
    </Scene>
  );
};
