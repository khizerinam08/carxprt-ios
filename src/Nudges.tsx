import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from "react-native-reanimated";
import { Button } from "./MyCarCards";
import { C, F } from "./theme";

/* What the car could do next, on the chat's opening screen. Closed, it's one card with the next peeking out under it; tap
   it and the same cards slide apart into a full list, each with what it does and a button. `p` is 0 closed, 1 open. */
export type Nudge = { icon: ReactNode; title: string; hint: string; body: string; btn: string; go: () => void };
const SHUT = 78; // a card's height in the stack

export function Nudges({ list, open, p, onOpen, width }: { list: Nudge[]; open: boolean; p: SharedValue<number>; onOpen: () => void; width: number }) {
  const all = useAnimatedStyle(() => ({ marginBottom: list.length > 1 ? interpolate(p.value, [0, 1], [-18, 0]) : 0 })); // the peek doesn't count when it's centred
  return (
    <Animated.View style={[{ width, marginTop: 24 }, all]}>
      {list.map((n, i) => <One key={n.title} n={n} i={i} p={p} width={width} open={open} />)}
      {!open && <Pressable accessibilityRole="button" accessibilityLabel={`${list[0].title}. ${list[0].hint}`} onPress={list.length > 1 ? onOpen : list[0].go} style={[StyleSheet.absoluteFill, { zIndex: 9 }]} />}
    </Animated.View>
  );
}

function One({ n, i, p, width, open }: { n: Nudge; i: number; p: SharedValue<number>; width: number; open: boolean }) {
  const full = useSharedValue(200);
  const card = useAnimatedStyle(() => ({
    height: interpolate(p.value, [0, 1], [SHUT, full.value]),
    marginTop: i ? interpolate(p.value, [0, 1], [i === 1 ? 18 - SHUT : -SHUT, 14]) : 0,
    opacity: i > 1 ? Math.min(1, p.value * 4) : 1,
    transform: [{ scaleX: i ? interpolate(p.value, [0, 1], [(width - 16) / width, 1]) : 1 }],
  }));
  const inside = useAnimatedStyle(() => ({ opacity: i ? interpolate(p.value, [0.15, 0.6], [0, 1], "clamp") : 1 }));
  const hint = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0, 0.35], [1, 0], "clamp") }));
  const title = useAnimatedStyle(() => ({ transform: [{ translateY: 10 * p.value }] })); // to the middle, once the hint is gone
  const more = useAnimatedStyle(() => ({ opacity: interpolate(p.value, [0.35, 0.9], [0, 1], "clamp") }));
  return (
    <Animated.View style={[s.card, { zIndex: 8 - i }, card]}>
      <View style={s.clip}>
        <Animated.View style={[s.inner, inside]} onLayout={(e) => { full.value = e.nativeEvent.layout.height; }}>
          <View style={s.head}>
            <View style={s.ill}>{n.icon}</View>
            <View style={{ flex: 1 }}>
              <Animated.View style={title}><Text style={s.title} numberOfLines={1}>{n.title}</Text></Animated.View>
              <Animated.View style={hint}><Text style={s.hint} numberOfLines={1}>{n.hint}</Text></Animated.View>
            </View>
          </View>
          <Animated.View style={[{ paddingHorizontal: 10, paddingBottom: 10 }, more]} accessibilityElementsHidden={!open} importantForAccessibility={open ? "auto" : "no-hide-descendants"}>
            <Text style={s.body}>{n.body}</Text>
            <Button tone={i ? "soft" : "main"} h={48} label={n.btn} onPress={n.go} />
          </Animated.View>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  clip: { flex: 1, borderRadius: 24, borderCurve: "continuous", overflow: "hidden" },
  inner: { position: "absolute", left: 0, right: 0, top: 0, padding: 11 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, height: 56 },
  ill: { width: 56, height: 56, alignItems: "center", justifyContent: "center" },
  title: { ...F.medium, fontSize: 16, lineHeight: 20, color: C.ink },
  hint: { ...F.regular, fontSize: 14, lineHeight: 18, color: C.ink, marginTop: 2 },
  body: { ...F.regular, fontSize: 16, lineHeight: 22, color: C.grey, marginTop: 8, marginBottom: 16 },
});
