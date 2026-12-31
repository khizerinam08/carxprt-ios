import { Image } from "expo-image";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import Svg, { Defs, G as Group, LinearGradient, Stop } from "react-native-svg";
import { View, Circle, Line, Path, Rect } from "./Box";
import { G } from "./Glyph";
import { C, isDark, twin } from "./theme";
import { T } from "./ui";

/* The drawing on every widget and My car card (Figma 1981:8066, 1863:7398). Each one is laid over its card in the card's
   own points, so the numbers below are the ones in Figma. Black is what's there, grey is what isn't, and lime marks now. */

export type Shape = "square" | "large" | "wide";
export type ArtId = "onIt" | "battery" | "range" | "odometer" | "week" | "nextUp" | "upcoming" | "lock" | "charging" | "efficiency" | "tires" | "battery12"
  | "recalls" | "registration" | "insurance" | "warranty" | "last" | "spent";
type P = { z: Shape; w: number; empty?: boolean; v?: number };

// a lime dot on a white bar gets a thin black edge
const rim = () => (isDark() ? { stroke: C.radioOn, strokeWidth: 1 } : {});
const nowDot = () => ({ fill: C.lime, stroke: C.radioOn });
const Over = ({ children, h }: { children: ReactNode; h?: number }) => <Svg width="100%" height={h ?? "100%"} style={StyleSheet.absoluteFill} pointerEvents="none">{children}</Svg>;
// where a drawing sits: along the bottom of a card, on the right of a large one, or the right half of a wide one
function box({ z, w, empty }: P) {
  if (z === "wide") return { x: w - 170, y: 20, w: 150, h: 56 };
  if (z === "square") return empty ? { x: 20, y: 60, w: w - 40, h: 70 } : { x: 20, y: 122, w: w - 40, h: 66 };
  return empty ? { x: w - 140, y: 64, w: 120, h: 80 } : { x: 20, y: 122, w: w - 40, h: 66 };
}
// a round lime knob with a white edge; grey with a hole while there's nothing to show
const Knob = ({ x, y, r = 9, off }: { x: number; y: number; r?: number; off?: boolean }) => (
  <><Circle cx={x} cy={y} r={r + 2} fill={C.surface} />{off ? <><Circle cx={x} cy={y} r={r} fill={C.rule} /><Circle cx={x} cy={y} r={r * 0.44} fill={C.surface} /></> : <Circle cx={x} cy={y} r={r - 1} {...nowDot()} strokeWidth={2} />}</>
);
const at = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.sin((deg * Math.PI) / 180), cy - r * Math.cos((deg * Math.PI) / 180)] as const;

export function Cell({ x, y, w, h, pct }: { x: number; y: number; w: number; h: number; pct?: number }) {
  const off = pct == null, c = off ? C.track : C.cell, bw = w - 9;
  return <Over><Rect x={x} y={y} width={bw} height={h} rx={h * 0.32} fill={c} /><Rect x={x + bw + 3} y={y + h * 0.32} width={6} height={h * 0.36} rx={3} fill={c} />{!off && <Rect x={x + 6} y={y + 6} width={(bw - 12) * pct} height={h - 12} rx={h * 0.32 - 4} fill={C.lime} />}</Over>;
}
const Battery = (p: P) => { const b = box(p), h = Math.min(64, b.h); return <Cell x={b.x} y={p.z === "wide" ? b.y : p.empty ? b.y + (b.h - h) / 2 : 123} w={b.w} h={h} pct={p.empty ? undefined : 0.78} />; };

function Range({ z, w, empty }: P) {
  const [cx, cy, r] = z === "wide" ? [w - 82, 96, 62] : empty ? (z === "square" ? [w / 2, 132, 62] : [w - 84, 150, 60]) : z === "square" ? [w / 2, 208, 86] : [w - 102, 208, 100];
  const arc = (k: number) => `M${cx - k} ${cy} A${k} ${k} 0 0 1 ${cx + k} ${cy}`, [kx, ky] = at(cx, cy, r, 36);
  return <Over>{isDark() && !empty && <><Fade id="range" /><Path d={`${arc(r)}Z`} fill="url(#range)" /></>}<Path d={arc(r / 3)} fill="none" stroke={C.rule} strokeWidth={2} /><Path d={arc((r * 2) / 3)} fill="none" stroke={C.rule} strokeWidth={2} /><Path d={arc(r)} fill="none" stroke={empty ? C.rule : C.ink} strokeWidth={3} strokeLinecap={empty ? "round" : "butt"} /><Path d={arc(r * 0.12)} fill={empty ? C.rule : C.ink} /><Knob x={kx} y={ky} off={empty} /></Over>;
}

// what's under a line: a hint of black, or in dark a light grey that fades out (Figma 2208:8577)
const Fade = ({ id }: { id: string }) => <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={twin(C.ink, "#BBBBBB")} stopOpacity={isDark() ? 0.94 : 0.12} /><Stop offset="1" stopColor={twin(C.ink, "#BBBBBB")} stopOpacity={0} /></LinearGradient></Defs>;
const HILL = [31, 30, 27.4, 22.2, 14.8, 8, 3.5, 0.4, -3.6, -9.4, -14.3]; // y at every tenth of the way
const hill = (t: number) => { const i = Math.min(9, Math.floor(t * 10)), f = t * 10 - i, g = (k: number) => HILL[Math.max(0, Math.min(10, k))], [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
function Odometer({ z, w, empty, v = 0.712 }: P) {
  const b = box({ z, w, empty }), full = !empty && z !== "wide";
  const x0 = full ? -1 : b.x, x1 = full ? w + 1 : b.x + b.w, k = full ? 1 : z === "wide" ? 0.85 : 1.06, y0 = full ? 150.3 : empty ? (z === "square" ? 90.4 : 99.6) : 43;
  const line = (a: number, e: number) => Array.from({ length: 31 }, (_, i) => { const t = a + ((e - a) * i) / 30; return `${i ? "L" : "M"}${(x0 + (x1 - x0) * t).toFixed(1)} ${(y0 + hill(t) * k).toFixed(1)}`; }).join("");
  return (
    <Over>
      {full && <><Fade id="hill" /><Path d={`${line(0, 1)}L${x1} 209L${x0} 209Z`} fill="url(#hill)" /></>}
      <Path d={line(0, v)} fill="none" stroke={empty ? C.rule : C.ink} strokeWidth={3} strokeLinecap="round" />
      <Path d={line(v, 1)} fill="none" stroke={C.rule} strokeWidth={3} strokeLinecap="round" />
      <Knob x={x0 + (x1 - x0) * v} y={y0 + hill(v) * k} off={empty} />
    </Over>
  );
}

const DAYS = ["M", "T", "W", "T", "F", "S", "S"], MILES = [0.42, 0.74, 0.3, 1, 0.52, 0.26, 0.22];
function Week({ z, w, empty }: P) {
  const b = box({ z, w, empty }), bw = z === "large" && !empty ? 18 : 13, base = empty ? (z === "square" ? 108 : 122) : z === "wide" ? 76 : 166, max = z === "wide" ? 56 : 62, x = (i: number) => b.x + ((b.w - bw) / 6) * i;
  return (
    <><Over>{DAYS.map((_, i) => { const h = empty ? bw : Math.max(bw, MILES[i] * max), now = !empty && i === 3, s = now ? 0.75 : 0; return <Rect key={i} x={x(i) + s} y={base - h + s} width={bw - s * 2} height={h - s * 2} rx={bw / 2 - s} {...(now ? nowDot() : { fill: empty ? C.track : C.ink })} strokeWidth={now ? 1.5 : 0} />; })}</Over>
      {z !== "wide" && DAYS.map((d, i) => <View key={i} pointerEvents="none" style={{ position: "absolute", left: x(i) + bw / 2 - 12, top: base + 6, width: 24, alignItems: "center" }}><T s={12} lh={16} m={!empty && i === 3} c={!empty && i === 3 ? C.ink : C.grey}>{d}</T></View>)}</>
  );
}

// a month of dots: black from today up to the day, lime on the day itself
export type Span = { y: number; m: number; from: number; to: number };
export function MonthDots({ x, y, d, gap, of }: { x: number; y: number; d: number; gap: number; of: Span }) {
  const first = new Date(of.y, of.m, 1).getDay(), n = new Date(of.y, of.m + 1, 0).getDate(), sw = d > 10 ? 1.5 : 1;
  return <Over>{Array.from({ length: n }, (_, i) => { const day = i + 1, c = first + i, hit = day === of.to; return <Circle key={i} cx={x + gap * (c % 7) + d / 2} cy={y + gap * Math.floor(c / 7) + d / 2} r={hit ? (d - sw) / 2 : d / 2} {...(hit ? { fill: C.lime, stroke: C.ink, strokeWidth: sw } : { fill: day >= of.from && day < of.to ? C.ink : twin("#E0E0E0", "#3B3B3B") })} />; })}</Over>;
}
function ComingUp({ z, w, empty, days = { y: 2026, m: 10, from: 0, to: 0 } }: P & { days?: Span }) {
  const [x, y, d, gap] = empty ? (z === "square" ? [(w - 111) / 2, 58, 9, 17] : [w - 146, 84, 12, 19]) : z === "square" ? [20, 116, 9, 15.5] : z === "wide" ? [w - 100, 20, 8, 12] : [w - 166, 68, 14, 22];
  return <MonthDots x={x} y={y} d={d} gap={gap} of={empty ? { ...days, from: 0, to: 0 } : days} />;
}

function Upcoming({ z, w, empty, dates = ["Nov 17", "Dec 10", "Mar 31"] }: P & { dates?: string[] }) {
  const a = z === "wide" ? w - 160 : empty && z === "large" ? w - 122 : 38, e = z === "wide" ? w - 30 : w - 38, y = z === "wide" ? 48 : empty ? (z === "square" ? 83 : 92) : 143, xs = [a, (a + e) / 2, e];
  return (
    <><Over><Line x1={a} y1={y} x2={e} y2={y} stroke={C.rule} strokeWidth={2} />{xs.slice(1).map((x) => <Circle key={x} cx={x} cy={y} r={6.75} fill={C.surface} stroke={empty ? C.rule : C.ink} strokeWidth={2.5} />)}<Knob x={a} y={y} r={10} off={empty} /></Over>
      {!empty && z !== "wide" && dates.map((d, i) => <View key={d} pointerEvents="none" style={{ position: "absolute", left: xs[i] - 28, top: 163, width: 56, alignItems: "center" }}><T s={12} lh={16} m={!i} c={i ? C.grey : C.ink}>{d}</T></View>)}</>
  );
}

// the car from above, 80 by 140, with a mark on every door, the frunk and the hatch
const Body = () => <><Rect x={12.5} y={5} width={55} height={130} rx={25} fill={twin("#E4E4E4", "#3B3B3B")} /><Path d="M20 45C33.3 38.4 46.7 38.4 60 45L57.5 62.500L22.500 62.500Z" fill={twin("#9E9E9E", "#9A9A9A")} /><Rect x={22.5} y={65} width={35} height={27.5} rx={5} fill={twin("#D2D2D2", "#484848")} /><Path d="M22.500 95L57.500 95L60 107.500C46.700 112.500 33.300 112.500 20 107.500Z" fill={twin("#9E9E9E", "#9A9A9A")} /></>;
function Lock({ z, w, empty }: P) {
  const marks = [[12.5, 67.5], [67.5, 67.5], [12.5, 90], [67.5, 90], [40, 17.5], [40, 123.8]];
  // lying down: the top of the car points left
  const lay = (x: number, y: number, k: number) => `translate(${x} ${y + 80 * k}) rotate(-90) scale(${k})`;
  const t = z === "wide" ? lay(w - 118, 20, 0.7) : empty ? (z === "square" ? lay(w / 2 - 61, 60, 0.875) : lay(w - 140, 70, 0.857)) : z === "square" ? lay(20, 106, (w - 40) / 140) : `translate(${w - 130} 34)`;
  return <Over><Group transform={t}>{[[7.5, 25], [63.8, 25], [7.5, 95], [63.8, 95]].map(([x, y]) => <Rect key={`${x}${y}`} x={x} y={y} width={8.8} height={21.3} rx={3.8} fill={C.faint} />)}<Body />{marks.map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={5.2} fill={empty ? "#FFF" : C.lime} stroke={empty ? C.rule : C.radioOn} strokeWidth={1.9} />)}</Group></Over>;
}

const TRIPS = [2, 3, 3, 4, 3, 4, 5];
function Efficiency({ z, w, empty }: P) {
  const [x0, x1, y0, dy, d] = z === "wide" ? [w - 170, w - 28, 68, 12, 8] : empty ? (z === "square" ? [20, w - 31, 119, 14.8, 10.8] : [w - 140, w - 32, 132, 17, 12]) : z === "square" ? [20, w - 32, 176, 18, 12] : [w - 160, w - 32, 162, 32, 12];
  return <Over>{TRIPS.map((n, i) => [0, 1, 2, 3, 4].map((j) => { const now = !empty && i === 6 && j === 4; return <Circle key={`${i}${j}`} cx={x0 + ((x1 - x0) / 6) * i + d / 2} cy={y0 - dy * j + d / 2} r={now ? d / 2 - 0.75 : d / 2} {...(now ? nowDot() : { fill: !empty && j < n ? C.ink : C.track })} strokeWidth={now ? 1.5 : 0} />; }))}</Over>;
}

const PSI = ["42", "42", "41", "42"];
function Tires({ z, w, empty }: P) {
  const [x0, x1, y0, gap, tw, th] = z === "wide" ? [w - 156, w - 34, 20, 31.4, 14, 24.6] : empty ? (z === "square" ? [24, w - 24, 60, 40.6, 20, 29.4] : [w - 136, w - 24, 64, 46.4, 20, 33.6]) : z === "square" ? [24, w - 24, 104, 48.7, 20, 35.3] : [w - 156, w - 24, 34, 81.2, 20, 58.8];
  const a = y0 + th / 2, b = a + gap, m = (x0 + x1) / 2, r = tw * 0.36;
  const spots = [[x0, y0], [x1 - tw, y0], [x0, y0 + gap], [x1 - tw, y0 + gap]];
  return (
    <><Over><Path d={`M${x0 + tw} ${a}H${x1 - tw}M${x0 + tw} ${b}H${x1 - tw}M${m} ${a}V${b}`} stroke={C.track} strokeWidth={4} fill="none" />{spots.map(([x, y]) => <Rect key={`${x}${y}`} x={x} y={y} width={tw} height={th} rx={r} fill={empty ? C.rule : C.ink} />)}</Over>
      {!empty && spots.map(([x, y], i) => <View key={i} pointerEvents="none" style={{ position: "absolute", left: i % 2 ? x - 27 : x + tw + 5, top: y + th / 2 - 9, width: 22, backgroundColor: C.surface, alignItems: "center" }}><T s={14} m lh={18}>{PSI[i]}</T></View>)}</>
  );
}

const PULSE = [[0, 0.555], [0.17, 0.555], [0.21, 0.361], [0.25, 0.555], [0.29, 0], [0.34, 1], [0.38, 0.555], [0.67, 0.555], [0.71, 0.361], [0.75, 0.555], [0.79, 0], [0.84, 1], [0.88, 0.555], [1, 0.555]];
const PULSE_L = [0, 0.085, 0.105, 0.125, 0.145, 0.17, 0.19]; // the long one beats four times
function Pulse({ z, w, empty }: P) {
  const b = box({ z, w, empty });
  const [x, y, pw, ph] = empty ? [b.x + 14, b.y + b.h * 0.23, b.w - 28, b.h * 0.485] : z === "wide" ? [b.x + 1.5, 33, b.w - 10, 27.2] : [21.5, 137.2, b.w - 10, 32.1];
  const pts = z === "large" && !empty ? [0, 1, 2, 3].flatMap((k) => PULSE_L.map((t, i) => [k * 0.25 + t, PULSE[i][1]])).concat([[1, 0.555]]) : PULSE;
  const d = pts.map(([a, c], i) => `${i ? "L" : "M"}${(x + a * pw).toFixed(1)} ${(y + c * ph).toFixed(1)}`).join("");
  return <Over>{empty && <Rect x={b.x} y={b.y} width={b.w} height={b.h} rx={20} fill={C.track} />}{isDark() && !empty && <><Fade id="pulse" /><Path d={`${d}L${x + pw} ${y + ph + 22}L${x} ${y + ph + 22}Z`} fill="url(#pulse)" /></>}<Path d={d} fill="none" stroke={empty ? twin("#FFF", "#484848") : C.ink} strokeWidth={empty ? 2.5 : 3} strokeLinejoin="round" strokeLinecap="round" />{!empty && <Circle cx={x + pw} cy={y + 0.555 * ph} r={7} {...nowDot()} strokeWidth={2} />}</Over>;
}

// a ring of short marks
export function Ring({ cx, cy, r, len, n = 60, from = 0, to = n, color, sw = 2 }: { cx: number; cy: number; r: number; len: number; n?: number; from?: number; to?: number; color: string; sw?: number }) {
  return <Path d={Array.from({ length: to - from }, (_, i) => { const a = ((i + from) / n) * 360, [x, y] = at(cx, cy, r, a), [p, q] = at(cx, cy, r - len, a); return `M${x.toFixed(1)} ${y.toFixed(1)}L${p.toFixed(1)} ${q.toFixed(1)}`; }).join("")} stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none" />;
}
function Recalls({ z, w, empty }: P) {
  const [cx, cy, r] = z === "wide" ? [w - 48, 48, 28] : empty ? (z === "square" ? [w / 2, 95, 35] : [w - 80, 104, 40]) : z === "square" ? [w / 2, 146, 42] : [w - 90, 104, 70], q = r * 0.7;
  return <Over><Ring cx={cx} cy={cy} r={r} len={r * 0.07} n={36} color={C.rule} /><Circle cx={cx} cy={cy} r={q} fill={empty ? C.track : C.ink} /><Path d={`M${cx - q * 0.43} ${cy}l${q * 0.316} ${q * 0.306}l${q * 0.575} ${-q * 0.613}`} fill="none" stroke={empty ? twin("#FFF", "#9A9A9A") : C.onInkLime} strokeWidth={Math.max(3, r * 0.09)} strokeLinecap="round" strokeLinejoin="round" /></Over>;
}
function Registration({ z, w, empty, v = 139 }: P) {
  const [cx, cy, r, len] = z === "wide" ? [w - 48, 48, 25, 5.6] : empty ? (z === "square" ? [w / 2, 95, 32, 7] : [w - 80, 104, 37, 8]) : z === "square" ? [w / 2, 123, 62, 13] : [w - 90, 104, 67, 14], n = z === "wide" ? 36 : 60, on = Math.round((v / 365) * n), [x, y] = at(cx, cy, r - len / 2, (on / n) * 360);
  return <Over>{empty ? <Ring cx={cx} cy={cy} r={r} len={len} color={C.rule} /> : <><Ring cx={cx} cy={cy} r={r - 0.5} len={len - 0.5} n={n} from={on + 1} color={C.rule} /><Ring cx={cx} cy={cy} r={r} len={len} n={n} to={on} color={C.ink} sw={2.5} /><Knob x={x} y={y} r={z === "wide" ? 5.5 : 8} /></>}</Over>;
}
function Insurance({ z, w, empty, v = 7 }: P) {
  const [x0, x1, y, d, gap] = z === "wide" ? [w - 170, w - 20, 25, 20, 26] : empty ? (z === "square" ? [20, w - 20, 73.8, 18.2, 24.2] : [w - 140, w - 20, 86, 15, 21]) : z === "square" ? [20, w - 20, 133.8, 18.2, 24.2] : [w - 160, w - 20, 82.7, 18.3, 24.3];
  return <Over>{Array.from({ length: 12 }, (_, i) => { const now = !empty && !i; return <Circle key={i} cx={x0 + ((x1 - x0 - d) / 5) * (i % 6) + d / 2} cy={y + (i > 5 ? gap : 0) + d / 2} r={now ? d / 2 - 0.75 : d / 2} {...(now ? nowDot() : { fill: !empty && i < v ? C.ink : C.track })} strokeWidth={now ? 1.5 : 0} />; })}</Over>;
}
function Warranty({ z, w, empty, v = 0.632 }: P) {
  const b = box({ z, w, empty }), y = z === "wide" ? 30 : empty ? (z === "square" ? 77 : 86) : 137, x = z === "large" && !empty ? 20 : b.x, bw = (b.w - 14) * v;
  return <Over><Rect x={x} y={y} width={b.w} height={36} rx={18} fill={C.track} />{!empty && <><Rect x={x + 7} y={y + 7} width={bw} height={22} rx={11} fill={C.ink} /><Circle cx={x + 7 + bw - 11} cy={y + 18} r={5} fill={C.lime} {...rim()} /></>}</Over>;
}
export function Receipts({ x, y, h, empty }: { x: number; y: number; h: number; empty?: boolean }) {
  const w = h * 0.8, k = h * 0.15, c = empty ? [C.track, C.track, C.rule] : [C.rule, twin("#9E9E9E", "#9A9A9A"), C.ink], i = h * 0.4;
  return <><Over>{[2, 1, 0].map((n, j) => <Rect key={n} x={x + k * n} y={y + h * 0.06 * n} width={w} height={h * (1 - 0.12 * n)} rx={h * 0.16} fill={c[j]} stroke={n < 2 ? C.surface : undefined} strokeWidth={n < 2 ? 3 : 0} />)}</Over><View pointerEvents="none" style={{ position: "absolute", left: x + (w - i) / 2, top: y + (h - i) / 2 }}><G n="service" size={i} color={empty ? twin("#FFF", "#9A9A9A") : C.onInkLime} /></View></>;
}
const Last = ({ z, w, empty }: P) => (z === "wide" ? <Receipts x={w - 82} y={20} h={56} /> : empty ? (z === "square" ? <Receipts x={22} y={60} h={70} empty /> : <Receipts x={w - 108} y={64} h={80} empty />) : z === "square" ? <Receipts x={22} y={122} h={66} /> : <Receipts x={w - 152} y={44} h={120} />);
function Spent({ z, w, empty }: P) {
  const b = box({ z, w, empty }), bw = z === "large" ? (empty ? 6.2 : 16) : z === "wide" ? 7.8 : 7.2, max = z === "wide" ? 56 : 66, base = z === "wide" ? 76 : empty ? (z === "square" ? 130 : 144) : 188;
  return <Over>{Array.from({ length: 12 }, (_, i) => { const h = empty ? bw : i === 2 ? max * 0.62 : i === 8 ? max : bw, now = !empty && i === 8, s = now ? 0.75 : 0; return <Rect key={i} x={b.x + ((b.w - bw) / 11) * i + s} y={base - h + s} width={bw - s * 2} height={h - s * 2} rx={bw / 2 - s} {...(now ? nowDot() : { fill: h > bw ? C.ink : C.track })} strokeWidth={now ? 1.5 : 0} />; })}</Over>;
}
function OnIt({ z, w, empty }: P) {
  const b = empty && z === "square" ? { x: 20, y: 60, w: w - 40, h: 70 } : box({ z, w, empty }), gap = 8, bw = (b.w - gap * 4) / 5;
  return <Over>{[0, 1, 2, 3, 4].map((i) => { const on = !empty && i < 2, x = b.x + (bw + gap) * i; return [<Rect key={i} x={x} y={b.y} width={bw} height={b.h} rx={bw / 2} fill={on ? C.ink : C.track} />, on && <Circle key={`${i}d`} cx={x + bw / 2} cy={b.y + bw / 2} r={bw * 0.21} fill={C.lime} {...rim()} />]; })}</Over>;
}

const ALL: Record<ArtId, (p: P & { dates?: string[]; days?: Span }) => ReactNode> = {
  onIt: OnIt, battery: Battery, charging: Battery, range: Range, odometer: Odometer, week: Week, nextUp: ComingUp, upcoming: Upcoming, lock: Lock, efficiency: Efficiency, tires: Tires,
  battery12: Pulse, recalls: Recalls, registration: Registration, insurance: Insurance, warranty: Warranty, last: Last, spent: Spent,
};
export function Art({ id, ...p }: { id: ArtId; dates?: string[]; days?: Span } & P) { const A = ALL[id]; return <A {...p} />; }

// ── only on My car ──
// brake pads: a thick ring that runs down, 136 across
export function Gauge({ x, y, v }: { x: number; y: number; v: number }) {
  const r = 57, c = 68, len = 2 * Math.PI * r, [kx, ky] = at(c, c, r, v * 360);
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x, top: y, width: 136, height: 136, alignItems: "center", justifyContent: "center" }}>
      <Svg width={140} height={140} viewBox="-2 -2 140 140" style={{ position: "absolute" }}><Circle cx={c} cy={c} r={r} fill="none" stroke={C.track} strokeWidth={22} /><Circle cx={c} cy={c} r={r} fill="none" stroke={C.ink} strokeWidth={22} strokeLinecap="round" strokeDasharray={`${len * v} ${len}`} transform={`rotate(-90 ${c} ${c})`} /><Circle cx={kx} cy={ky} r={15} {...nowDot()} strokeWidth={2} /></Svg>
      <G n="brakes" size={36} />
    </View>
  );
}
export const Years = ({ w, on = 6, n = 8 }: { w: number; on?: number; n?: number }) => <Over>{Array.from({ length: n }, (_, i) => { const x = 20 + ((w - 40 - 11.6) / (n - 1)) * i; return [<Rect key={i} x={x} y={130} width={11.6} height={56} rx={5.8} fill={i < on ? C.ink : C.track} />, i === on - 1 && <Circle key="n" cx={x + 5.8} cy={138} r={3} fill={C.lime} {...rim()} />]; })}</Over>;
export function Rotate({ w }: { w: number }) {
  const l = w / 2 - 48, r = w / 2 + 32;
  return <Over><Path d={`M${l + 15} 136L${r + 1} 176M${r + 1} 136L${l + 15} 176`} stroke={C.rule} strokeWidth={2} />{[[l, 118], [r, 118], [l, 158], [r, 158]].map(([x, y], i) => <Rect key={i} x={i === 1 ? x + 1 : x} y={i === 1 ? y + 1 : y} width={i === 1 ? 14 : 16} height={i === 1 ? 32 : 34} rx={i === 1 ? 5 : 6} {...(i === 1 ? nowDot() : { fill: C.ink })} strokeWidth={i === 1 ? 2 : 0} />)}</Over>;
}
// a scale of 500-mile marks with where the car is now
export const Scale = ({ w, v = 0.84 }: { w: number; v?: number }) => { const n = 20, k = Math.round(v * n), x = (i: number) => 20 + ((w - 42.6) / (n - 1)) * i; return <Over>{Array.from({ length: n }, (_, i) => (i === k - 1 ? <Rect key={i} x={x(i) - 1.5} y={126.75} width={5.5} height={58.5} rx={2.75} {...nowDot()} strokeWidth={1.5} /> : <Rect key={i} x={x(i)} y={142} width={2.6} height={44} rx={1.3} fill={i < k ? C.ink : C.rule} />))}</Over>; };
export function Arc({ w, v = 0.34 }: { w: number; v?: number }) {
  const r = Math.min(64, (w - 40) / 2), k = r * 0.91, cx = w / 2, cy = 192, a = v * 180, [ex, ey] = at(cx, cy, k, a - 90);
  return <Over><Path d={`M${cx - k} ${cy}A${k} ${k} 0 0 1 ${cx + k} ${cy}`} fill="none" stroke={C.track} strokeWidth={r * 0.18} /><Path d={`M${cx - k} ${cy}A${k} ${k} 0 0 1 ${ex} ${ey}`} fill="none" stroke={C.ink} strokeWidth={r * 0.18} /><Circle cx={ex} cy={ey} r={9} {...nowDot()} strokeWidth={2} /></Over>;
}
export const Price = ({ w, v = 0.48, empty }: { w: number; v?: number; empty?: boolean }) => { const a = 29, e = w - 29, x = a + (e - a) * v; return <Over><Line x1={a} y1={156} x2={e} y2={156} stroke={C.track} strokeWidth={18} strokeLinecap="round" />{!empty && <><Line x1={a} y1={156} x2={x} y2={156} stroke={C.ink} strokeWidth={18} strokeLinecap="round" /><Circle cx={x} cy={156} r={12} {...nowDot()} strokeWidth={2} /></>}</Over>; };
// tread left on each tire: 6, 6, 6 and a new 10
export function Tread({ x, y, empty }: { x: number; y: number; empty?: boolean }) {
  const tires = [[36.3, 19.1, 20.4, "6/32"], [108, 19.1, 20.4, "6/32"], [36.3, 89, 20.4, "6/32"], [108, 89, 34, "10/32"]] as const;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x, top: y, width: 163, height: 140 }}>
      <Over><Group transform="translate(37.7 0)"><Body /></Group>{tires.map(([tx, ty, h], i) => [<Rect key={i} x={tx} y={ty} width={11.1} height={34} rx={3} fill={empty ? C.track : twin("#D9D9D9", "#484848")} />, !empty && <Rect key={`${i}t`} x={i === 3 ? tx + 0.75 : tx} y={ty + 34 - h + (i === 3 ? 0.75 : 0)} width={i === 3 ? 9.6 : 11.1} height={i === 3 ? 32.5 : h} rx={3} {...(i === 3 ? nowDot() : { fill: C.ink })} strokeWidth={i === 3 ? 1.5 : 0} />])}</Over>
      {!empty && tires.map(([tx, ty, , t], i) => <View key={i} style={{ position: "absolute", left: i % 2 ? 126 : 0, top: ty + 8, width: 40 }}><T s={14} m lh={18}>{t}</T></View>)}
    </View>
  );
}
// a quiet drawing of streets, with the shop pinned in the middle
export function Streets({ style, big, pin = true }: { style?: object; big?: boolean; pin?: boolean }) {
  const s = big ? 13 : 5;
  return (
    <View pointerEvents="none" style={[{ backgroundColor: C.track, overflow: "hidden", alignItems: "center", justifyContent: "center" }, style]}>
      <Svg width="100%" height="100%" viewBox={big ? "0 0 163 168" : "0 0 128 66"} preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
        <Path d={big ? "M-90 37L270 68M-90 125L270 141M-2 -20L-18 183M160 -20L175 183M60 -20L52 183" : "M-4 18L134 30M-4 52L134 58M30 -4L24 70M98 -4L104 70"} stroke={twin("#FFF", "#484848")} strokeWidth={s} fill="none" />
      </Svg>
      {pin && <View style={{ width: big ? 42 : 26, height: big ? 42 : 26, borderRadius: 21, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><View style={{ width: big ? 14 : 9, height: big ? 14 : 9, borderRadius: 7, backgroundColor: twin(C.lime, C.onInk) }} /></View>}
    </View>
  );
}
export const CarTop = ({ w = 71, style }: { w?: number; style?: object }) => <Image source={require("../assets/img/car-top.png")} style={[{ width: w, height: w * 0.352, transform: [{ rotate: "180deg" }] }, style]} contentFit="contain" />; // the picture faces left; it drives right, toward what’s next
