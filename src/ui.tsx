import { Image } from "expo-image";
import { AView, Raise, View, sheetEdge, sheetGray, useLifted } from "./Box";
import { Check, ChevronLeft, type LucideIcon } from "./sheetIcons";
import { cloneElement, isValidElement, useEffect, type ReactNode } from "react";
import { StyleSheet, Text, useWindowDimensions, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import {
  Easing, FadeIn, FadeOut, LayoutAnimationConfig, LinearTransition, SlideInDown, SlideInRight, SlideOutDown, SlideOutRight, useAnimatedKeyboard, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Press } from "./Press";
import type { Car } from "./store";
import { C, F, SPRING, isDark, styled, twin } from "./theme";

/* The pieces every full screen shares (Figma 1102:8287 "Add a car" and the profile screens): grey ground, white round
   buttons, 48-tall black actions, white cards with 36 corners and no outline, white sheets with 32 corners. */

export const EASE = Easing.out(Easing.cubic);

export function T({ s = 16, m, c = C.ink, lh, center, style, ...p }: TextProps & { s?: number; m?: boolean; c?: string; lh?: number; center?: boolean }) {
  const { word } = useLifted();
  return <Text {...p} style={[m ? F.medium : F.regular, { fontSize: s, lineHeight: lh ?? Math.round(s * 1.25), color: word(c) }, center && { textAlign: "center" }, style]} />;
}
export const H1 = ({ children }: { children: ReactNode }) => <T s={28} m lh={34}>{children}</T>;

export function Round({ Icon, label, onPress, dark, size = 44 }: { Icon: LucideIcon; label: string; onPress?: () => void; dark?: boolean; size?: number }) {
  return (
    <Press label={label} onPress={onPress}>
      <View style={[u.round, { width: size, height: size, borderRadius: size / 2 }, dark && { backgroundColor: "rgba(26,26,26,0.5)" }]}>
        <Icon size={20} color={dark ? "#FFF" : C.ink} strokeWidth={2} />
      </View>
    </Press>
  );
}

// the row of round buttons at the top of a screen
export function TopBar({ onBack, Icon = ChevronLeft, label = "Back", dark, right, title }: { onBack: () => void; Icon?: LucideIcon; label?: string; dark?: boolean; right?: ReactNode; title?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[u.top, { top: insets.top + 8 }]}>
      <Round Icon={Icon} label={label} onPress={onBack} dark={dark} />
      {title && <T s={18} m>{title}</T>}
      {right ?? (title ? <View style={{ width: 44 }} /> : null)}
    </View>
  );
}
// words that change where they are: the new ones fade in as the old ones fade out
export const Swap = ({ k, children, style }: { k: string | number; children: ReactNode; style?: StyleProp<ViewStyle> }) => <LayoutAnimationConfig skipEntering><AView key={k} entering={FadeIn.duration(200)} exiting={FadeOut.duration(200)} style={style}>{children}</AView></LayoutAnimationConfig>;
export const useTop = () => useSafeAreaInsets().top + 66; // where a screen's heading starts

export function Btn({ label, onPress, tone = "main", icon, h = 48, outer, dashed, off, r = 14 }: {
  label: string; onPress?: () => void; tone?: "main" | "white" | "line" | "soft" | "ink" | "half" | "black"; icon?: ReactNode; h?: number; outer?: StyleProp<ViewStyle>; dashed?: boolean; off?: boolean; r?: number;
}) {
  const { up } = useLifted(); // in a dark sheet the second button is a plain gray one
  const dark = tone === "main" || tone === "ink", bg = off ? C.soft : { main: C.ink, line: C.over, white: C.surface, soft: C.soft, ink: C.ink, half: twin("rgba(255,255,255,0.5)", "#FFFFFF"), black: C.onLime }[tone];
  return (
    <Press onPress={off ? undefined : onPress} scale={off ? 1 : 0.98} label={label} outer={outer}>
      <View style={[u.btn, { height: h, borderRadius: r, backgroundColor: bg }, tone === "line" && !up && u.line, dashed && u.dash]}>
        {dark && !off && isValidElement<{ color?: string }>(icon) ? cloneElement(icon, { color: C.onInk }) : icon}<T s={h < 40 ? 14 : 16} m lh={22} c={off ? twin("#9E9E9E", "#9A9A9A") : tone === "half" ? C.onLime : tone === "black" ? "#FFF" : dark ? C.onInk : C.ink}>{label}</T>
      </View>
    </Press>
  );
}
// a small pill: grey by default, dark when picked, dashed when it wants checking
export function Pill({ label, on, onPress, icon, end, dashed, h = 36, bg = C.soft, m }: { label: string; on?: boolean; onPress?: () => void; icon?: ReactNode; end?: ReactNode; dashed?: boolean; h?: number; bg?: string; m?: boolean }) {
  const body = (
    <View style={[u.pill, { height: h, backgroundColor: on ? C.ink : dashed ? C.surface : bg }, dashed && u.dash]}>
      {icon}<T s={14} lh={18} m={m || on || dashed} c={on ? C.onInk : C.ink}>{label}</T>{end}
    </View>
  );
  return onPress ? <Press label={label} onPress={onPress}>{body}</Press> : body;
}
export const Tick = ({ size = 28 }: { size?: number }) => (
  <View style={[u.tick, { width: size, height: size, borderRadius: size / 2 }]}><Check size={size / 2} color={C.onInkLime} strokeWidth={2.5} /></View>
);
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[u.panel, style]}>{children}</View>;

// the car itself: its cut-out, your own photo of it, or a car under a cover while there's no picture
const PICS = {
  taycan: { source: require("../assets/img/car.png"), r: 0.4425, round: false },
  garage: { source: require("../assets/img/garage.jpg"), r: 0.4425, round: true },
  highlander: { source: require("../assets/img/highlander.png"), night: require("../assets/img/dark/Highlander.png"), r: 0.56, round: false },
  cover: { source: require("../assets/img/car-covered.png"), night: require("../assets/img/dark/car-covered.png"), r: 0.5622, round: false },
};
export const picRatio = (img: Car["img"] | "cover") => PICS[img ?? "cover"].r;
// a colour other than the one in the picture is painted on: the colour through a mask of the bodywork, then its light and shade
const BASE = "#46484C"; // Volcano Grey, as photographed
export const isPainted = (img: Car["img"] | "cover", hex?: string) => img === "taycan" && !!hex && hex.toUpperCase() !== BASE;
export function Paint({ hex, w }: { hex: string; w: number }) {
  const size = { position: "absolute" as const, left: 0, top: 0, width: w, height: w * PICS.taycan.r };
  return <><Image source={require("../assets/img/car-tint.png")} tintColor={hex} style={size} contentFit="contain" /><Image source={require("../assets/img/car-shade.png")} style={size} contentFit="contain" /></>;
}
export function CarPic({ img, w, style, onDisplay, hex }: { hex?: string; img: Car["img"] | "cover"; w: number; style?: StyleProp<ViewStyle>; onDisplay?: () => void }) {
  const p = PICS[img ?? "cover"];
  return (
    <View style={[p.round && { borderRadius: Math.min(20, w * 0.12), overflow: "hidden" }, style]}>
      <Image source={"night" in p && isDark() ? p.night : p.source} style={{ width: w, height: w * p.r }} contentFit={p.round ? "cover" : "contain"} contentPosition={img === "garage" ? { left: "50%", top: "35%" } : "center"} onDisplay={onDisplay} />
      {isPainted(img, hex) && <Paint hex={hex!} w={w} />}
    </View>
  );
}

// moves something up with the keyboard
export function useLift(rest = 0) {
  const kb = useAnimatedKeyboard();
  return useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, kb.height.value - rest) }] }));
}

// a white sheet that belongs to the screen: it changes height smoothly while its content swaps
export function Bottom({ id, children, pad = 20, car, onMap }: { onMap?: boolean; // over the map it keeps its darker gray
  id: string; children: ReactNode; pad?: number; car?: ReactNode }) {
  const insets = useSafeAreaInsets();
  const lift = useLift(insets.bottom);
  return (
    <AView entering={SlideInDown.duration(380).easing(EASE)} exiting={SlideOutDown.duration(240).easing(Easing.in(Easing.cubic))} style={[u.bottom, lift]}>
      <AView layout={LinearTransition.duration(320).easing(EASE)} style={[u.sheet, !onMap && [sheetEdge(), { backgroundColor: sheetGray(C.surface) }], { paddingTop: pad, paddingBottom: Math.max(16, insets.bottom + 6) }]}>
        {car}
        <AView key={id} entering={FadeIn.duration(240)}>{onMap ? children : <Raise by="card">{children}</Raise>}</AView>
      </AView>
    </AView>
  );
}

// a full screen over the app: slides in from the right (or up), and goes back with a swipe from the left edge
export function Push({ children, onBack, up, bg = C.bg }: { children: ReactNode; onBack: () => void; up?: boolean; bg?: string }) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const pan = usePanGesture({
    enabled: !up, hitSlop: { left: 0, width: 28 }, activeOffsetX: [-1000, 8], failOffsetY: [-14, 14],
    onUpdate: (e) => { "worklet"; x.value = Math.max(0, e.translationX); },
    onDeactivate: (e) => {
      "worklet";
      if (x.value > width * 0.35 || e.velocityX > 600) x.value = withTiming(width, { duration: 200, easing: Easing.out(Easing.cubic) }, (done) => { if (done) scheduleOnRN(onBack); });
      else x.value = withSpring(0, SPRING);
    },
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <AView entering={(up ? SlideInDown : SlideInRight).duration(380).easing(EASE)} exiting={(up ? SlideOutDown : SlideOutRight).duration(260).easing(Easing.in(Easing.quad))} style={StyleSheet.absoluteFill}>
      <GestureDetector gesture={pan}>
        <AView style={[{ flex: 1, backgroundColor: bg, overflow: "hidden" }, style]}>{children}</AView>
      </GestureDetector>
    </AView>
  );
}

// a track with a thumb you drag; v runs 0 to 1
export function Slider({ v, onChange, track, thumb, h = 28 }: { v: number; onChange: (v: number) => void; track: ReactNode; thumb: string; h?: number }) {
  const w = useSharedValue(1);
  const at = useSharedValue(v);
  const from = useSharedValue(0);
  const held = useSharedValue(false);
  useEffect(() => { if (!held.value) at.value = withTiming(v, { duration: 260, easing: EASE }); }, [v]);
  const pan = usePanGesture({
    activeOffsetX: [-4, 4], failOffsetY: [-20, 20],
    onBegin: () => { "worklet"; from.value = at.value; },
    onActivate: () => { "worklet"; held.value = true; },
    onUpdate: (e) => { "worklet"; at.value = Math.min(1, Math.max(0, from.value + e.translationX / w.value)); scheduleOnRN(onChange, at.value); },
    onFinalize: () => { "worklet"; held.value = false; },
  });
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * w.value }] }));
  return (
    <GestureDetector gesture={pan}>
      <View hitSlop={12} accessibilityRole="adjustable" style={{ height: h, justifyContent: "center" }} onLayout={(e) => { w.value = e.nativeEvent.layout.width - h; }}>
        {track}
        <AView style={[{ position: "absolute", left: 0, width: h, height: h, borderRadius: h / 2, backgroundColor: thumb, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } }, style]}>
          {thumb !== "#FFFFFF" && <View style={[StyleSheet.absoluteFill, { borderRadius: h / 2, borderWidth: 4, borderColor: "#FFF" }]} />}
        </AView>
      </View>
    </GestureDetector>
  );
}

// the black odometer: leading zeros are dim, the rest lime
export function Odometer({ miles, big }: { miles: number; big?: boolean }) {
  const d = String(Math.min(999999, Math.round(miles))).padStart(6, "0").split("");
  const lead = d.findIndex((x) => x !== "0");
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {d.map((x, i) => (
        <View key={i} style={{ width: big ? 42 : 40, height: big ? 60 : 52, borderRadius: 10, backgroundColor: twin("#343434", "#3B3B3B"), alignItems: "center", justifyContent: "center" }}>
          <T s={big ? 32 : 28} m c={lead >= 0 && i >= lead ? twin(C.lime, "#F2F2F2") : twin("#8A8A8A", "#B0B0B0")} style={{ fontVariant: ["tabular-nums"] }}>{x}</T>
        </View>
      ))}
      <T s={16} m c="#FFF" style={{ marginLeft: big ? 0 : 6 }}>mi</T>
    </View>
  );
}

// three or so choices in one track
export function Segments({ items, at, onPick, bg = C.surface }: { items: string[]; at: number; onPick: (i: number) => void; bg?: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 4, padding: 4, height: 48, borderRadius: 14, backgroundColor: bg }}>
      {items.map((t, i) => (
        <Press key={t} outer={{ flex: 1 }} label={t} onPress={() => onPick(i)}>
          <View style={{ height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: at === i ? C.ink : "transparent" }}>
            <T s={15} m={at === i} c={at === i ? C.onInk : C.ink}>{t}</T>
          </View>
        </Press>
      ))}
    </View>
  );
}

export const u = styled(() => StyleSheet.create({
  round: { backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  top: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  btn: { borderCurve: "continuous", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14 },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 99, paddingHorizontal: 14 },
  dash: { borderWidth: 1.5, borderColor: C.ink, borderStyle: "dashed" },
  tick: { backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  panel: { backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous" },
  line: { borderWidth: 1, borderColor: C.edge },
  bottom: { position: "absolute", left: 0, right: 0, bottom: 0 },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 20 },
  row: { flexDirection: "row", alignItems: "center" },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  hair: { height: 1, backgroundColor: C.hair },
}));
