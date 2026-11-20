import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export const C = {
  bg: "#090b10",
  panel: "#11151d",
  panel2: "#171c27",
  line: "#262d3b",
  text: "#eef2f8",
  muted: "#8b96aa",
  blue: "#5b9dff",
  mint: "#3ee6b0",
  amber: "#ffc24d",
  red: "#ff5d73",
  violet: "#a78bfa",
};

export const F = {
  sans: '"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif',
  mono: '"Cascadia Mono",Consolas,"Courier New",monospace',
};

export const ease = Easing.bezier(0.23, 1, 0.32, 1);

/** 0 -> 1 between frames a and b (eased, clamped). */
export const prog = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

/** Spring 0 -> 1 that starts at `delay` frames. */
export const useSpring = (delay = 0, cfg = { damping: 15, stiffness: 150, mass: 0.7 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: cfg });
};

export const card: React.CSSProperties = {
  background: C.panel,
  border: `1.5px solid ${C.line}`,
  borderRadius: 22,
};

export const Pill: React.FC<{ color: string; children: React.ReactNode; size?: number; mono?: boolean; style?: React.CSSProperties }> = ({
  color,
  children,
  size = 22,
  mono,
  style,
}) => (
  <span
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 10,
      padding: "8px 18px",
      borderRadius: 999,
      border: `1.5px solid ${color}66`,
      background: `${color}1c`,
      color,
      fontFamily: mono ? F.mono : F.sans,
      fontSize: size,
      fontWeight: 700,
      letterSpacing: 0.4,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </span>
);
