import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { AView, View } from "./Box";
import { Camera, Gauge } from "./sheetIcons";
import { Keyboard, StyleSheet, useWindowDimensions } from "react-native";
import Animated, { FadeOut, useAnimatedKeyboard, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CarHeader } from "./CarHeader";
import { G } from "./Glyph";
import { Nudges, type Nudge } from "./Nudges";
import type { Msg } from "./Agent";
import { Chat } from "./Chat";
import { ProgressiveBlur } from "./ProgressiveBlur";
import { PullHint, usePull } from "./Pull";
import { toned, WRENCH } from "./svgs";
import { useCars } from "./store";
import { C, F, styled } from "./theme";
import { EASE } from "./ui";

/* The chat tab (Figma 879:8394, 1690:20914): the car on top, a greeting and the agent's nudge card.
   The composer and tab bar live in Shell; the Home tab itself is CarPage */

type Props = { onMenu: () => void; onCall: () => void; onCar: () => void; onPressIn: () => void; onPressOut: () => void; onAsk: (q: string) => void; onReceipt: () => void; active: boolean; bottom: number; over: number; onAway: (v: boolean) => void; back: number; msgs: Msg[]; prev: boolean; onPrev: () => void; typing: boolean; streamId: number | null; status: string | null };

/* A greeting until you send something; then it becomes the chat (bubbles styled like Figma 904:18975) */
export function ChatHome({ onMenu, onCall, onCar, onPressIn, onPressOut, onAsk, onReceipt, active, bottom, over, onAway, back, msgs, prev, onPrev, typing, streamId, status }: Props) {
  const chat = msgs.length > 0;
  const { car, push, who } = useCars();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // the stack of cards opens into a list, with a cross where the menu was
  const [open, setOpen] = useState(false);
  const [shade, setShade] = useState(false); // the header’s blur stays until the list has folded up
  useEffect(() => { if (open) { setShade(true); return; } const t = setTimeout(() => setShade(false), 480); return () => clearTimeout(t); }, [open]);
  const p = useSharedValue(0);
  const list = useRef<any>(null);
  const spread = (on: boolean, pulled?: boolean) => { if (on) Keyboard.dismiss(); else if (!pulled) list.current?.scrollTo({ y: 0, animated: true }); setOpen(on); p.value = withTiming(on ? 1 : 0, { duration: 460, easing: EASE }); };
  // scrolling up past the top and letting go folds it too; just coming back up to the first card doesn't
  const release = (at: number) => { if (open && at < -40) { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); spread(false, true); } };
  // with the cards folded, the same pull fills the circle and brings back your last conversation
  const rise = useRef(false); // the old conversation springs up from below; any other chat just appears
  useEffect(() => { if (!chat) rise.current = false; }, [chat]);
  const openPrev = () => { rise.current = true; onPrev(); };
  const pull = usePull(prev && !open && !chat, openPrev);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => { pull.y.value = e.contentOffset.y; },
    onBeginDrag: () => { pull.drag.value = true; },
    onEndDrag: (e) => { pull.end(e.contentOffset.y); scheduleOnRN(release, e.contentOffset.y); },
  });
  const hint = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, p.value * 3) }));
  useEffect(() => { if (open && (chat || !active)) { setOpen(false); p.value = withTiming(0, { duration: 460, easing: EASE }); } }, [chat, active]);
  // while you type the cards are out of the way: they fade as the keyboard comes up, and the greeting glides to the
  // middle of what's left between the car and the composer. An open list folds up first
  const kb = useAnimatedKeyboard();
  const room = useDerivedValue(() => Math.max(0, kb.height.value + 56 - bottom)); // how far the keyboard lifts the composer
  const mid = useAnimatedStyle(() => ({ paddingTop: 52 * p.value, transform: [{ translateY: (1 - p.value) * (67 * Math.min(1, room.value / 200) - room.value / 2) }] })); // 67: half the space the cards leave, and it sits a little high at rest
  const cards = useAnimatedStyle(() => ({ opacity: interpolate(room.value, [0, 110], [1, 0], "clamp"), pointerEvents: room.value > 40 ? "none" : "auto" }));
  useEffect(() => { if (!open) return; const l = Keyboard.addListener("keyboardWillShow", () => spread(false)); return () => l.remove(); }, [open]);
  const header = <CarHeader key="head" onMenu={onMenu} onClose={open && !chat ? () => spread(false) : undefined} onCall={onCall} onCar={onCar} onPressIn={onPressIn} onPressOut={onPressOut} sub={status ?? undefined} />;

  // what to do next, the most pressing first
  const nudges: Nudge[] = car?.full ? [
    { icon: <View style={{ transform: [{ rotate: "-38deg" }] }}><SvgXml xml={toned(WRENCH)} width={48} height={18} /></View>, title: "Brake pads due in 2 days", hint: "Want me to find a slot?", body: "I’ll find a time that fits your week. You approve the cost before I book.", btn: "Find a slot", go: () => onAsk("Find a slot for my brake pads") },
    { icon: <G n="receipt" size={28} />, title: "File my invoice", hint: "From the wheel alignment", body: "My wheel alignment is done. Send me the invoice and I’ll keep it with my records.", btn: "Upload the invoice", go: onReceipt },
    { icon: <G n="document" size={28} />, title: "Renew my registration", hint: "I can do it online", body: "Virginia lets me renew online. I’ll fill in the form and you approve it.", btn: "Start my renewal", go: () => onAsk("Renew my registration") },
  ] : car ? [
    { icon: <Gauge size={28} color={C.ink} strokeWidth={1.75} />, title: "Let me look myself over", hint: "I don’t know myself well yet.", body: "I’ll go through what I know and tell you what’s missing.", btn: "Look me over", go: () => onAsk("Analyse my car") },
    ...(!car.plate && !car.vin ? [{ icon: <G n="idCard" size={28} />, title: "Add my plate or VIN", hint: "It fills in the rest", body: "It tells me my service dates, recalls and registration.", btn: "Add my details", go: () => push({ k: "edit", id: car.id }) }] : []),
    { icon: <G n="calendar" size={28} />, title: "Connect your calendar", hint: "So I know when you’re free", body: "I’ll only suggest times when you’re free.", btn: "Connect my apps", go: () => push({ k: "connectors" }) },
  ] : [{ icon: <Camera size={28} color={C.ink} strokeWidth={1.75} />, title: "Take a photo of your car", hint: "I’ll fill in the rest.", body: "", btn: "Add my car", go: () => push({ k: "add" }) }];

  // in a chat the conversation scrolls up under the header, which floats on a progressive blur
  const HEAD = 98; // car + chip, and the space above them
  if (chat) return (
    <View style={[s.root, { backgroundColor: C.bg }]}>
      <Chat key="chat" rise={rise.current} msgs={msgs} typing={typing} streamId={streamId} onPrev={prev ? onPrev : undefined} bottom={bottom} over={over} onAway={onAway} back={back} top={insets.top + HEAD + 34} />
      <ProgressiveBlur height={insets.top + HEAD + 44} tint={C.bg} />
      {header}
    </View>
  );

  return (
    <View style={s.root}>
      {/* greeting and the nudge. It's a scroll view only so a swipe down pulls the keyboard away with the finger,
          the way Messages does */}
      <Animated.ScrollView key="hello" exiting={FadeOut.duration(160)} ref={list} onScroll={onScroll} scrollEventThrottle={16} style={{ flex: 1 }} contentContainerStyle={[s.middle, { paddingTop: insets.top + 96, paddingBottom: bottom + 60 + over }]} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" alwaysBounceVertical showsVerticalScrollIndicator={false}>
        <AView style={[{ alignItems: "center" }, mid]}>
        <Animated.Text style={s.hey}>Hey {who}!</Animated.Text>
        <Animated.Text style={s.sub}>{car ? `Any updates on your ${car.name}?` : "Let’s add your first car."}</Animated.Text>
        <AView style={cards}><Nudges key={car?.id ?? 0} list={nudges} open={open} p={p} onOpen={() => spread(true)} width={width - 44} /></AView>
        </AView>
      </Animated.ScrollView>
      {prev && <AView key="hint" exiting={FadeOut.duration(120)} pointerEvents={open ? "none" : "box-none"} style={[{ position: "absolute", left: 0, right: 0, top: insets.top + HEAD + 2 }, hint]}><PullHint drop y={pull.y} full={pull.full} onPress={openPrev} /></AView>}
      {shade && <ProgressiveBlur height={insets.top + HEAD + 44} tint={C.bg} />}
      {header}
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  middle: { flexGrow: 1, alignItems: "center", justifyContent: "center" },
  hey: { ...F.medium, fontSize: 28, color: C.ink, letterSpacing: -0.5 },
  sub: { ...F.regular, fontSize: 20, lineHeight: 25, color: C.grey, marginTop: 4, marginHorizontal: 24, textAlign: "center" },
}));
