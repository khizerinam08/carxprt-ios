import type { ReactNode } from "react";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { AView, View, useLifted } from "./Box";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { C } from "./theme";
import { Swap, T, u } from "./ui";

/* A white card of lines, split by thin rules, with whatever ends each one: a pencil, a switch, an arrow, a pill */
export const RowCard = ({ children, r = 24, bg = C.surface }: { children: ReactNode; r?: number; bg?: string }) => <View style={{ borderRadius: r, borderCurve: "continuous", backgroundColor: bg, paddingHorizontal: r > 20 ? 18 : 16, paddingVertical: 5 }}>{children}</View>;
export const Pencil = ({ label, onPress, icon = "edit", on, white }: { label: string; onPress: () => void; icon?: GlyphName; on?: boolean; white?: boolean }) => { const { up } = useLifted(); return (
  <Press label={label} onPress={onPress}><View style={{ width: 40, height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: on ? C.ink : white ? (up ? C.up : C.surface) : C.soft, alignItems: "center", justifyContent: "center" }}><G n={icon} size={18} color={on ? C.onInk : C.ink} /></View></Press>
); };
// small says the label sits above its answer; otherwise the line is a name with a note under it
export function Row({ first, t, v, end, onPress, label }: { first?: boolean; t: string; v?: string; end?: ReactNode; onPress?: () => void; label?: string }) {
  const body = (
    <View style={[u.row, { gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderColor: C.div }]}>
      <View style={{ flex: 1, gap: 2 }}>{v !== undefined && <T s={14} lh={18} c={C.grey}>{t}</T>}<T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{v ?? t}</T></View>
      {end}
    </View>
  );
  return onPress ? <Press scale={0.985} label={label ?? t} onPress={onPress}>{body}</Press> : body;
}
export function Note({ first, t, sub, end, onPress }: { first?: boolean; t: string; sub?: string; end?: ReactNode; onPress?: () => void }) {
  const body = (
    <View style={[u.row, { gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderColor: C.div }]}>
      <View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T>{sub && <T s={14} lh={18} c={C.grey}>{sub}</T>}</View>
      {end}
    </View>
  );
  return onPress ? <Press scale={0.985} label={t} onPress={onPress}>{body}</Press> : body;
}
export const PillTag = ({ t, lime }: { t: string; lime?: boolean }) => <View style={{ height: 26, borderRadius: 13, justifyContent: "center", paddingHorizontal: 10, backgroundColor: lime ? C.lime : C.soft }}><T s={12} m lh={16} c={lime ? C.onLime : C.grey}>{t}</T></View>;
// what just changed, with a way back
export const Said = ({ t, onUndo }: { t: string; onUndo?: () => void }) => (
  <AView entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} layout={LinearTransition.duration(280)} accessibilityLiveRegion="polite" style={[u.row, { minHeight: 52, borderRadius: 26, backgroundColor: C.surface, gap: 10, paddingLeft: 8, paddingRight: 8, paddingVertical: 8 }]}>
    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><G n="check" size={18} color={C.onLime} /></View>
    <Swap k={t} style={{ flex: 1 }}><T s={14} m lh={18}>{t}</T></Swap>
    {onUndo && <Press label="Undo" onPress={onUndo}><View style={{ height: 36, borderRadius: 18, paddingHorizontal: 16, justifyContent: "center", backgroundColor: C.ink }}><T s={14} m lh={18} c={C.onInk}>Undo</T></View></Press>}
  </AView>
);
// a line you pick, in a sheet
export const Option = ({ t, sub, on, onPress }: { t: string; sub?: string; on: boolean; onPress: () => void }) => (
  <Press scale={0.98} label={t} onPress={onPress}>
    <View style={[u.between, { minHeight: 52, borderRadius: 16, borderCurve: "continuous", backgroundColor: C.soft, paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderWidth: 1.5, borderColor: on ? C.ink : C.soft }]}>
      <View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T>{sub && <T s={14} lh={18} c={C.grey}>{sub}</T>}</View>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 6 : 1.5, borderColor: on ? C.radioOn : C.radio, backgroundColor: on ? C.lime : C.hole }} />
    </View>
  </Press>
);
export const Chip = ({ t, on, onPress, bg = C.soft }: { t: string; on: boolean; onPress: () => void; bg?: string }) => <Press label={t} onPress={onPress}><View style={{ height: 44, borderRadius: 14, borderCurve: "continuous", paddingHorizontal: 16, justifyContent: "center", backgroundColor: on ? C.ink : bg }}><T s={14} m lh={18} c={on ? C.onInk : C.ink}>{t}</T></View></Press>;
