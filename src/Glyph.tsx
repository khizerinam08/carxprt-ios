import Svg, { Path } from "react-native-svg";
import { GLYPHS } from "./glyphs";
import { C } from "./theme";

/* The filled icons from the Figma icon sheet. `size` is the box they sit in */
export type GlyphName = keyof typeof GLYPHS;
export function G({ n, size = 20, color = C.ink }: { n: GlyphName; size?: number; color?: string }) {
  const w = n === "car" ? 37.33 : 32;
  return (
    <Svg width={(size * w) / 32} height={size} viewBox={`0 0 ${w} 32`}>
      {(GLYPHS[n] as readonly (readonly [string, number, number])[]).map(([d, sw, eo], i) =>
        <Path key={i} d={d} fill={sw ? "none" : color} fillRule={eo ? "evenodd" : "nonzero"} stroke={sw ? color : undefined} strokeWidth={sw || undefined} strokeLinecap="round" strokeLinejoin="round" />)}
    </Svg>
  );
}
