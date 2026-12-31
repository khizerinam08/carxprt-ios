import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, Extrapolation, FadeIn, interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { G } from "./Glyph";
import { useCars } from "./store";
import { C, TASKS, styled, twin } from "./theme";
import { CarPic, T, picRatio } from "./ui";

/* The one car (Figma 1913:8066 "the car shrinks on scroll and opens on tap"). It sits above the pages and never
   unmounts, so it can't blink: scrolling Home or My car shrinks it into the header, tapping it grows it into My car,
   and × shrinks it back. Tasks and the chat share the same small car. */

const CURVE = Easing.bezier(0.32, 0.72, 0, 1);
const LINE = Easing.linear;
const OPEN = 650, SHUT = 550;
export const MINE_SHRINK = 154; // how far you scroll My car before the car is fully small
/* Home's car area (Figma 1690:17132), measured from the safe area: it starts 16 under the name and trial label, and is
   230 high on a 402 screen, growing and shrinking with the car. `shrink` is how far you scroll before the car is fully
   small, which is when the first card has come up to 86 */
export const homeStage = (width: number) => { const h = Math.round(230 * (width - 32) / 370); return { y: 86, h, shrink: h + 16 }; };

export function useStage() {
  const p = useSharedValue(0); // 0 Home → 1 My car, on the curve
  const t = useSharedValue(0); // ms since the tap, for what fades on its own time
  const c = useSharedValue(SHUT); // ms since ×
  const closing = useSharedValue(1);
  const home = useSharedValue(0); // the two scroll offsets
  const mine = useSharedValue(0);
  const press = useSharedValue(1);
  const [open, setOpen] = useState(false);
  const after = useRef<(() => void) | null>(null);
  const done = useCallback(() => { const f = after.current; after.current = null; f?.(); }, []);
  const show = () => {
    closing.value = 0; t.value = 0; setOpen(true);
    press.value = withTiming(1, { duration: OPEN, easing: CURVE });
    p.value = withTiming(1, { duration: OPEN, easing: CURVE });
    t.value = withTiming(OPEN, { duration: OPEN, easing: LINE });
  };
  const hide = (then?: () => void) => {
    after.current = then ?? null;
    closing.value = 1; c.value = 0; setOpen(false);
    c.value = withTiming(SHUT, { duration: SHUT, easing: LINE });
    p.value = withTiming(0, { duration: SHUT, easing: CURVE }, (ok) => { if (ok) scheduleOnRN(done); });
  };
  const pressIn = () => { press.value = withTiming(0.94, { duration: 150 }); };
  const pressOut = () => { press.value = withTiming(1, { duration: 200 }); };
  return { p, t, c, closing, home, mine, press, open, show, hide, pressIn, pressOut };
}
export type Stage = ReturnType<typeof useStage>;

// something that fades in during [a, b] ms of opening and out during [d, e] ms of closing
export function during(s: Pick<Stage, "t" | "c" | "closing">, a: number, b: number, d: number, e: number) {
  "worklet";
  return s.closing.value ? interpolate(s.c.value, [d, e], [1, 0], Extrapolation.CLAMP) : interpolate(s.t.value, [a, b], [0, 1], Extrapolation.CLAMP);
}
const part = (v: number, a: number, b: number) => { "worklet"; return Math.min(1, Math.max(0, (v - a) / (b - a))); };
const mix = (a: number, b: number, k: number) => { "worklet"; return a + (b - a) * k; };

export function CarStage({ stage, x }: { stage: Stage; x: SharedValue<number> }) {
  const { car } = useCars();
  const { width: W } = useWindowDimensions();
  const top = useSafeAreaInsets().top;
  const k = (W - 32) / 370;
  const { y: SY, shrink: HOME_SHRINK } = homeStage(W);
  const { p, home, mine, press, t, c, closing } = stage;
  const img = car?.img ?? null, r = picRatio(img);
  // width and centre in its three places: big on Home, big on My car, small in the header
  const hw = (img === "taycan" || img === "garage" ? 329 : img ? 280 : 374) * k, hh = hw * r;
  const hy = top + SY + (img ? 38 : 10) * k + hh / 2, hx = W / 2 - (img === "taycan" ? 9.5 * k : 0);
  const mw = Math.min(290, 128 / r), my = top + 90;
  const sw = 49.7 / r, sy = top + 33;
  const [nameW, setNameW] = useState(89);
  const launched = useRef(false); // the car is simply there at launch; only a switch to another car fades
  useEffect(() => { launched.current = true; }, []);

  // how small it is on the page behind My car: Home shrinks with scroll; Tasks and the chat are always small
  // (each style has to read a shared value itself, or a derived one, to be redrawn when it moves; a helper reading it isn't enough)
  const small = useDerivedValue(() => Math.max(part(home.value, 0, HOME_SHRINK), Math.min(1, Math.max(0, x.value))));
  const homeName = useDerivedValue(() => part(home.value, HOME_SHRINK * 0.6, HOME_SHRINK) * (1 - Math.min(1, Math.max(0, x.value))));
  const shrunk = useDerivedValue(() => part(mine.value, 0, MINE_SHRINK));
  // it stays put across Home, Chat and Tasks, and leaves with the page on the way to More
  const root = useAnimatedStyle(() => ({ transform: [{ translateX: -Math.max(0, x.value - TASKS) * W }] }));
  const body = useAnimatedStyle(() => {
    const s = small.value, m = shrunk.value, o = p.value;
    const w = mix(mix(hw, sw, s), mix(mw, sw, m), o);
    return { transform: [
      { translateX: mix(mix(hx, W / 2, s), W / 2, o) - hw / 2 },
      { translateY: mix(mix(hy, sy, s), mix(my, sy, m), o) - hh / 2 },
      { scale: (w / hw) * press.value },
    ] };
  });
  const shade = useAnimatedStyle(() => ({ opacity: (1 - part(small.value, 0, 0.7)) * (1 - part(p.value, 0, 0.5)) }));

  // the name: "Taycan" under the small car, growing into My car's title
  const place = (m: number, o: number) => {
    "worklet";
    const small2 = mix(1, m, o); // 1 = the small pill
    return { s: mix(1, 0.5, small2), x: mix(W / 2 - 13.5, W / 2, small2), y: mix(top + 190, top + 73, small2) };
  };
  const name = useAnimatedStyle(() => {
    const a = place(shrunk.value, p.value);
    return { opacity: homeName.value * (1 - p.value) + p.value, transform: [{ translateX: a.x - 150 }, { translateY: a.y - 16 }, { scale: a.s }] };
  });
  const pill = useAnimatedStyle(() => {
    const a = place(shrunk.value, p.value);
    const behind = closing.value ? part(c.value, 380, SHUT) : 1 - part(t.value, 0, 40);
    return { opacity: Math.max(homeName.value * behind, part(mine.value, MINE_SHRINK * 0.6, MINE_SHRINK) * p.value), width: nameW * a.s + 20, transform: [{ translateX: a.x - (nameW * a.s + 20) / 2 }, { translateY: a.y - 15 }] };
  });
  const arrow = useAnimatedStyle(() => {
    const a = place(shrunk.value, p.value);
    return { opacity: during(stage, 450, 650, 0, 100) * (1 - part(mine.value, 0, MINE_SHRINK * 0.4)), transform: [{ translateX: a.x + nameW / 2 + 6 }, { translateY: a.y - 9 }] };
  });

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, root]}>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: hw, height: hh }, body]}>
        {img === "taycan" && (
          <Animated.View style={[{ position: "absolute", left: 16 - 90 * k - (hx - hw / 2), top: top + SY - (hy - hh / 2) }, shade]}>
            <Svg width={(370 + 180) * k} height={230 * k}>
              <Defs><RadialGradient id="sh" cx="50%" cy="50%" rx="50%" ry="50%"><Stop offset="0" stopColor="#000" stopOpacity="1" /><Stop offset="1" stopColor="#000" stopOpacity="0" /></RadialGradient></Defs>
              {[{ x: -65, y: 158, w: 225, h: 44, o: 0.16 }, { x: 0, y: 172, w: 352, h: 24, o: 0.24 }].map((e, i) => (
                <Ellipse key={i} cx={(e.x + e.w / 2 + 90) * k} cy={(e.y + e.h / 2) * k} rx={(e.w / 2 + 14) * k} ry={(e.h / 2 + 8) * k} fill="url(#sh)" opacity={e.o * 1.4} />
              ))}
            </Svg>
          </Animated.View>
        )}
        <Animated.View key={`${car?.id ?? 0}${img}`} entering={launched.current ? FadeIn.duration(260) : undefined}><CarPic img={img} w={hw} hex={car?.hex} /></Animated.View>
      </Animated.View>
      <Animated.View style={[z.pill, pill]} />
      <Animated.View style={[z.name, name]}>
        <View onLayout={(e) => setNameW(e.nativeEvent.layout.width)}><T s={28} m lh={32} numberOfLines={1} style={{ letterSpacing: -0.4 }}>{car?.name ?? ""}</T></View>
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0 }, arrow]}><G n="open" size={18} /></Animated.View>
    </Animated.View>
  );
}

const z = styled(() => StyleSheet.create({
  name: { position: "absolute", left: 0, top: 0, width: 300, height: 32, alignItems: "center" },
  pill: { position: "absolute", left: 0, top: 0, height: 30, borderRadius: 13, backgroundColor: twin("rgba(250,250,250,0.86)", "rgba(28,28,28,0.86)"), borderWidth: StyleSheet.hairlineWidth, borderColor: C.surface, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
}));
