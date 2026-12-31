import { createContext, useContext, type ComponentProps, type ReactNode } from "react";
import { TextInput as RNInput, View as RNView } from "react-native";
import Animated from "react-native-reanimated";
import * as Svg from "react-native-svg";
import { C, isDark } from "./theme";

/* A sheet over the page is a step lighter than a card on it, so in dark every gray inside a sheet moves up one step too
   (Figma, dark page 2184:3814). Views, words and drawings do that here, so a card or a button needs no colours of its own
   for when it's in a sheet. Light never changes.
   "card": the sheet is a card's gray. "page": it's the page's gray, with cards on it. */
export type Lift = "card" | "page" | null;
const EDGE = "#484848", ON: Record<string, string> = { "rgba(255,255,255,0.08)": "#3B3B3B", "rgba(255,255,255,0.1)": EDGE, "rgba(255,255,255,0.12)": EDGE, "#333333": EDGE, "#3B3B3B": EDGE };
const STEPS: Record<"card" | "page", Record<string, string>> = {
  card: { ...ON, "#0C0C0C": "#292929", "#1C1C1C": "#292929", "#292929": "#3B3B3B" },
  page: { ...ON, "#0C0C0C": "#292929", "#1C1C1C": "#3B3B3B", "#292929": EDGE },
};
const WORDS: Record<string, string> = { "#6E6E6E": "#B0B0B0", "#9A9A9A": "#B0B0B0" };

const Up = createContext<Lift>(null);
export const Raise = ({ by, children }: { by: "card" | "page"; children: ReactNode }) => <Up.Provider value={isDark() ? by : null}>{children}</Up.Provider>;
// a colour as it looks where this is drawn
export function useLifted() { const up = useContext(Up); return { up: !!up, tone: (c: string) => (up && STEPS[up][c]) || c, word: (c: string) => (up && WORDS[c]) || c }; }

const KEYS = ["backgroundColor", "borderColor", "borderTopColor", "borderBottomColor"];
function lift(style: unknown, up: "card" | "page"): unknown {
  if (Array.isArray(style)) return style.map((x) => lift(x, up));
  if (!style || typeof style !== "object") return style;
  let out: Record<string, unknown> | null = null;
  for (const k of KEYS) { const v = (style as Record<string, unknown>)[k], to = typeof v === "string" && STEPS[up][v]; if (to) (out ??= { ...style })[k] = to; }
  return out ?? style;
}

export type ViewRef = RNView;
export function View(p: ComponentProps<typeof RNView>) { const up = useContext(Up); return <RNView {...p} style={up ? (lift(p.style, up) as typeof p.style) : p.style} />; }
export function AView(p: ComponentProps<typeof Animated.View>) { const up = useContext(Up); return <Animated.View {...p} style={up ? (lift(p.style, up) as typeof p.style) : p.style} />; }

export type Input = RNInput;
export function TextInput(p: ComponentProps<typeof RNInput>) { const up = useContext(Up), c = p.placeholderTextColor; return <RNInput {...p} style={up ? (lift(p.style, up) as typeof p.style) : p.style} placeholderTextColor={up && typeof c === "string" ? WORDS[c] ?? c : c} />; }

function drawn<P extends { fill?: unknown; stroke?: unknown }>(Shape: React.ComponentType<P>) {
  return function Drawn(p: P) {
    const up = useContext(Up), to = (c: unknown) => (up && typeof c === "string" && STEPS[up][c]) || c;
    return <Shape {...p} {...(up && p.fill ? { fill: to(p.fill) } : null)} {...(up && p.stroke ? { stroke: to(p.stroke) } : null)} />;
  };
}
export const Path = drawn(Svg.Path), Rect = drawn(Svg.Rect), Circle = drawn(Svg.Circle), Line = drawn(Svg.Line);
export const sheetEdge = () => (isDark() ? { borderTopWidth: 1, borderColor: EDGE } : null); // the line along a sheet's top
export const sheetGray = (bg: string) => (isDark() && (bg === C.surface || bg === C.bg) ? "#292929" : bg);
