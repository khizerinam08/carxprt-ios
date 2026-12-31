import { useEffect, useRef, useState } from "react";
import { Text, useWindowDimensions, type LayoutChangeEvent } from "react-native";
import Animated, { FadeIn, scrollTo, useAnimatedKeyboard, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { Image } from "expo-image";
import { AView, View } from "./Box";
import type { Msg, Pic } from "./Agent";
import { scheduleOnRN } from "react-native-worklets";
import { Card } from "./Cards";
import { Typing, s } from "./Intro";
import { PullHint, usePull } from "./Pull";
import { C, F } from "./theme";

/* The conversation on Home: you write on the right in lime, the car answers on the left in grey,
   after a beat of typing dots, word by word like ChatGPT or Claude. Front-end only: answers are canned. */

type Props = { msgs: Msg[]; typing: boolean; streamId: number | null; bottom: number; over: number; onAway: (v: boolean) => void; back: number; top: number; onPrev?: () => void; rise: boolean };

// one spring for both the list and the message, so the message travels in a single smooth arc
const RISE = { damping: 24, stiffness: 190, mass: 0.9 };
// a looser one for the old conversation coming back: it goes a little too far, then settles
const SETTLE = { damping: 16, stiffness: 130, mass: 1 };

/* Like Messages: the newest message always rests just above the composer, and the keyboard lifts them together. There's
   nothing below it to scroll into. `end` is how much taller the talk is than the screen: below zero it's pushed down
   to the composer, above zero it's scrolled. One spring moves it, so short and long chats behave the same. */
const GAP = 16; // between the newest message and the composer
export function Chat({ msgs, typing, streamId, bottom, over, onAway, back, top, onPrev, rise }: Props) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const { height: winH } = useWindowDimensions();
  // pulling past the top brings the conversation before this one back above it
  const pulled = useRef(0);
  const older = () => { pulled.current = Math.max(0, -y.value); onPrev?.(); };
  const { y, drag, end: letGo, full } = usePull(!!onPrev, older);
  // opened from the greeting, the whole conversation springs up from below the screen, a touch too far, and settles
  const up = useSharedValue(rise ? winH * 0.85 : 0);
  useEffect(() => { if (rise) up.value = withSpring(0, SETTLE); }, []);
  const end = useSharedValue(0);
  const view = useRef(winH), tall = useRef(0);
  const stick = useSharedValue(true); // off while you're reading further up

  const kb = useAnimatedKeyboard();
  const composerAt = bottom - 48; // the composer's resting bottom edge, above the tab row
  const room = useDerivedValue(() => Math.max(0, kb.height.value + 8 - composerAt)); // as much as the composer is lifted
  const kbRoom = useAnimatedStyle(() => ({ height: room.value }));
  const push = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(0, -end.value) + up.value }] }));
  useAnimatedReaction(() => Math.max(0, end.value) + room.value, (to, was) => { if (stick.value && to !== was) scrollTo(ref, 0, to, false); });
  const settle = () => { "worklet"; stick.value = y.value >= Math.max(0, end.value) + room.value - 80; }; // a little more than the banner takes
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { y.value = e.contentOffset.y; }, onBeginDrag: () => { stick.value = false; drag.value = true; }, onEndDrag: (e) => { letGo(e.contentOffset.y); settle(); }, onMomentumEnd: settle });

  const head = useRef(msgs[0]?.id);
  const fit = (was = tall.current) => {
    if (!tall.current) return;
    // older messages came in on top: stay where you were, with the end of them in sight
    if (was && msgs[0]?.id !== head.current) {
      const to = tall.current - view.current, at = Math.max(0, Math.min(to, tall.current - was - 120));
      stick.value = at >= to - 60; end.value = to;
      ref.current?.scrollTo({ y: at, animated: false });
      // carry on from where the pull left it, and spring the rest of the way
      up.value = pulled.current - (stick.value ? 0 : 120); up.value = withSpring(0, SETTLE);
      head.current = msgs[0]?.id;
      return;
    }
    const to = tall.current - view.current, first = !y.value && end.value === 0;
    end.value = first || !stick.value ? to : withSpring(to, RISE);
  };
  const last = msgs[msgs.length - 1];
  // a booking that's counting down: when its ring scrolls out of sight, the banner counts instead
  const clock = msgs.reduce((x, m) => (m.card === "count" ? m.id : x), -1), spot = useSharedValue(-1);
  useAnimatedReaction(() => { const at = spot.value - y.value + Math.max(0, -end.value) + 40; return spot.value >= 0 && (at < top - 20 || at > winH - bottom - room.value); }, (out, was) => { if (out !== was) scheduleOnRN(onAway, out); });
  useEffect(() => () => onAway(false), []);
  useEffect(() => { if (!back) return; stick.value = false; ref.current?.scrollTo({ y: Math.max(0, spot.value - top - 12), animated: true }); }, [back]);
  // at is the new message's place in the list; ty is its own offset, started at the composer
  const onSent = (at: number, ty: SharedValue<number>) => {
    stick.value = true;
    const now = at - end.value - room.value; // where it would show up on screen
    ty.value = withSequence(withTiming(winH - bottom - room.value - now, { duration: 0 }), withSpring(0, RISE));
  };

  return (
    <AView entering={FadeIn.duration(220)} style={{ flex: 1 }}>
      <Animated.ScrollView ref={ref} style={{ flex: 1 }} onScroll={onScroll} scrollEventThrottle={16} onLayout={(e) => { view.current = e.nativeEvent.layout.height; fit(); }}
        keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" alwaysBounceVertical showsVerticalScrollIndicator={false} scrollIndicatorInsets={{ top }}>
        <AView style={push}>
          <View style={{ paddingHorizontal: 28, paddingTop: top, paddingBottom: bottom + over + GAP }} onLayout={(e) => { const was = tall.current; tall.current = e.nativeEvent.layout.height; fit(was); }}>
            {onPrev && <View style={{ marginTop: -32, marginBottom: 8 }}><PullHint y={y} full={full} onPress={older} /></View>}
            {msgs.map((m, i) => {
              // 24 between turns, 10 between the parts of one answer (a line and its card), as in Figma
              const gap = i === 0 ? 0 : m.from === "car" && msgs[i - 1].from === "car" ? 10 : 24;
              if (m.mark) return <Text key={m.id} style={{ ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey, textAlign: "center", marginTop: 24 }}>{m.mark}</Text>;
              // your message measures its own place in the list, so it carries the gap itself
              if (m.from === "me") return <Mine key={m.id} gap={gap} text={m.text} pic={m.pic} rise={m.id === last?.id} onSent={onSent} />;
              return (
                <View key={m.id} style={{ marginTop: gap }} onLayout={m.id === clock ? (e) => { spot.value = e.nativeEvent.layout.y; } : undefined}>
                  {m.card ? <AView entering={FadeIn.duration(260)}><Card id={m.id} kind={m.card} /></AView>
                    : <Reply text={m.text ?? ""} stream={m.id === streamId} />}
                </View>
              );
            })}
            {typing && <View style={{ marginTop: 24 }}><Typing /></View>}
          </View>
        </AView>
        <AView style={kbRoom} />
      </Animated.ScrollView>
    </AView>
  );
}

// your message; when you've just sent it, it starts hidden and the list animates it up from the composer
function Mine({ text, pic, rise, onSent, gap }: { gap: number; text?: string; pic?: Pic; rise: boolean; onSent: (y: number, ty: SharedValue<number>) => void }) {
  const [riseOnce] = useState(rise); // only on the render it was sent in
  const ty = useSharedValue(0);
  const op = useSharedValue(riseOnce ? 0 : 1);
  const style = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ translateY: ty.value }] }));
  const onLayout = (e: LayoutChangeEvent) => {
    if (!riseOnce || op.value === 1) return;
    onSent(e.nativeEvent.layout.y, ty);
    op.value = withTiming(1, { duration: 120 });
  };
  return (
    <AView onLayout={onLayout} style={[pic && !text ? { alignSelf: "flex-end" } : [s.bubble, s.mine, pic && { gap: 16, borderRadius: 31 }], { marginTop: gap }, style]}>
      {/* a photo you sent: in the bubble above its caption (Figma 915:8434), or on its own (985:8398) */}
      {pic && <Image source={require("../assets/img/brake-photo.png")} style={text ? { width: 243, height: 200, borderRadius: 24 } : { width: 241, height: 140, borderRadius: 24 }} contentFit="cover" />}
      {text ? <Text style={[s.text, { color: C.onLime }]}>{text}</Text> : null}
    </AView>
  );
}

// the car's answer, revealed a few words at a time when it's the newest one
function Reply({ text, stream }: { text: string; stream: boolean }) {
  const words = text.split(" ");
  const [n, setN] = useState(stream ? 0 : words.length);
  useEffect(() => {
    if (n >= words.length) return;
    const t = setTimeout(() => setN((v) => Math.min(words.length, v + 2)), 45);
    return () => clearTimeout(t);
  }, [n]);
  return <View style={s.bubble}><Text style={s.text}>{words.slice(0, Math.max(1, n)).join(" ")}</Text></View>;
}
