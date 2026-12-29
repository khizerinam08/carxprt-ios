import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedProps, useAnimatedReaction, useSharedValue, type SharedValue } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { Press } from "./Press";
import { C, F } from "./theme";

/* Scrolling up past the top of a new chat brings back the conversation before it. The circle fills with the pull; once it's
   whole, letting go opens the conversation, and easing back up first calls it off. Tapping the hint opens it too. */
const FULL = 80; // how far past the top fills the circle

/* The list hands in its scroll position and whether a finger is on it: a flick that bounces off the top doesn't count */
export function usePull(on: boolean, go: () => void) {
  const y = useSharedValue(0);
  const drag = useSharedValue(false);
  // a soft buzz for as long as you're pulling, even held still, then one firm thump when the circle closes
  const beat = useRef<ReturnType<typeof setInterval> | null>(null);
  const buzz = (now: boolean) => {
    if (beat.current) clearInterval(beat.current);
    beat.current = now ? setInterval(() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft); }, 60) : null;
  };
  useEffect(() => () => buzz(false), []);
  const [full, setFull] = useState(false);
  const mark = (now: boolean) => { setFull(now); if (now) { buzz(false); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); } };
  useAnimatedReaction(() => on && drag.value && y.value < -6 && y.value > -FULL, (now, was) => { if (now !== !!was) scheduleOnRN(buzz, now); });
  useAnimatedReaction(() => on && drag.value && y.value <= -FULL, (now, was) => { if (now !== !!was) scheduleOnRN(mark, now); });
  // the finger has let go; a little slack, since it slips as it lifts
  const end = (at: number) => { "worklet"; drag.value = false; if (on && at <= -FULL * 0.9) scheduleOnRN(go); };
  return { y, drag, end, full };
}

const Arc = Animated.createAnimatedComponent(Circle);
const R = 9, ROUND = 2 * Math.PI * R;
export function PullHint({ y, full, onPress }: { y: SharedValue<number>; full: boolean; onPress: () => void }) {
  const arc = useAnimatedProps(() => { const p = Math.min(1, Math.max(0, -y.value / FULL)); return { strokeDashoffset: ROUND * (1 - p), strokeOpacity: p > 0.01 ? 1 : 0 }; }); // no speck at rest
  return (
    <Press label="Show previous conversation" onPress={onPress} style={{ alignSelf: "center" }}>
      <View style={{ alignItems: "center", gap: 6 }}>
        <Svg width={22} height={22} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={11} cy={11} r={R} stroke="#CFCFCF" strokeWidth={2.5} fill="none" />
          <Arc animatedProps={arc} cx={11} cy={11} r={R} stroke={C.ink} strokeWidth={2.5} fill="none" strokeDasharray={[ROUND, ROUND]} />
        </Svg>
        <Text style={{ ...F.regular, fontSize: 12, lineHeight: 16, color: C.mute }}>{full ? "Let go to open it" : "Scroll up to show previous conversation"}</Text>
      </View>
    </Press>
  );
}
