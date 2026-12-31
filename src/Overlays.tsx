import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import {
  AudioLines, Calendar, Camera, Ellipsis, Focus, Images, MessageCircle, Mic, MicOff, Paperclip, PhoneOff, Plug, Volume2,
} from "./sheetIcons";
import { useEffect, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Easing, Extrapolation, FadeIn, FadeInDown, FadeOut, FadeOutDown, LinearTransition, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming, type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { AView, Raise, View, sheetEdge, sheetGray } from "./Box";
import { CALENDARS, HOMES, HOME_ASK, MOVED } from "./Agent";
import { Glass } from "./Glass";
import { G } from "./Glyph";
import { Press } from "./Press";
import { answersLine, openAnswers, useCars } from "./store";
import { C, F, SPRING, isDark, styled, twin } from "./theme";
import { SvgXml } from "react-native-svg";
import { APPLE, toned } from "./svgs";
import { CarPic } from "./ui";

/* Things that open over the chat: the + menu (Figma 983:8287), a voice call (983:8390)
   and the calendar sheet (988:8451). Shell decides which one is up. */

const RED = "#E5484D";

export const useTicker = (on: boolean) => {
  const [n, setN] = useState(0);
  useEffect(() => { if (!on) return; setN(0); const t = setInterval(() => setN((v) => v + 1), 1000); return () => clearInterval(t); }, [on]);
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
};

// ── 2a · the + menu: a glass panel that grows out of the + ──
export type AddPick = "camera" | "photos" | "files" | "live" | "connectors";
const ADD: [typeof Camera, string, AddPick][] = [
  [Camera, "Camera", "camera"], [Images, "Add Photos", "photos"], [Paperclip, "Add Files", "files"], [AudioLines, "Live Mode", "live"], [Plug, "Connectors", "connectors"],
];
// it grows out of the + with an ease (no spring overshoot). Only scale moves: iOS's liquid glass goes blank
// while anything above it is see-through, so there's no fade
const menuIn = () => {
  "worklet";
  return { initialValues: { transform: [{ scale: 0.5 }] }, animations: { transform: [{ scale: withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }) }] } };
};
const menuOut = () => {
  "worklet";
  return { initialValues: { transform: [{ scale: 1 }] }, animations: { transform: [{ scale: withTiming(0.01, { duration: 170, easing: Easing.in(Easing.cubic) }) }] } };
};
type AddMenuProps = { bottom: number; rest: number; kb: SharedValue<number>; onPick: (p: AddPick) => void; onClose: () => void };
export const AddMenu = ({ open, ...p }: AddMenuProps & { open: boolean }) => (open ? <AddItems {...p} /> : null);
function AddItems({ bottom, rest, kb, onPick, onClose }: AddMenuProps) {
  const low = useWindowDimensions().height < 760; // a small phone: tighter rows, so it all fits above the keyboard
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, kb.value + 8 - rest) }] }));
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      {/* it sits just above the composer and rides up with it, so it's never under the keyboard. The ride and the
          grow are both transforms, so each gets its own view: on one view the grow wipes out the ride */}
      <AView style={[s.addWrap, { bottom }, lift]}>
      <AView entering={menuIn} exiting={menuOut} style={{ transformOrigin: "left bottom" }}>
        <Glass style={s.add} tint={twin("rgba(255,255,255,0.55)", "rgba(255,255,255,0.09)")}>
          {ADD.map(([Icon, label, key]) => (
            <Press key={key} scale={0.97} label={label} onPress={() => onPick(key)}>
              <View style={[s.addItem, low && { paddingVertical: 3 }]}>
                <View style={[s.addIcon, { backgroundColor: key === "live" ? C.ink : C.surface }]}>
                  <Icon size={22} color={key === "live" ? C.onInkLime : C.ink} strokeWidth={2} />
                </View>
                <Text style={s.addText}>{label}</Text>
              </View>
            </Press>
          ))}
        </Glass>
      </AView>
      </AView>
    </View>
  );
}

// a full-screen layer that rises in and drops away
function Layer({ open, children, bg }: { open: boolean; children: ReactNode; bg: string }) {
  if (!open) return null;
  return (
    <AView entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: bg }]}>
      {children}
    </AView>
  );
}
// ── 2b · Voice call ──
export function VoiceCall({ open, onClose, onLive }: { open: boolean; onClose: () => void; onLive: () => void }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { car, tasks, papers, setPapers, setTask } = useCars();
  const time = useTicker(open);
  const [speaker, setSpeaker] = useState(false);
  const [muted, setMuted] = useState(false);
  // it asks out loud for an answer it's missing, a few seconds in (Figma 2125:11103)
  const missing = !papers.home && !!papers.zip && tasks.some((t) => t.id === "registration" && t.state === "needs" && t.line === answersLine(openAnswers(papers)));
  const [q, setQ] = useState<"open" | "later" | "saved" | null>(null), [got, setGot] = useState(""), asks = q === "open";
  useEffect(() => { if (!open) return setQ(null); if (!missing) return; const t = setTimeout(() => setQ("open"), 3000); return () => clearTimeout(t); }, [open, missing]);
  const answer = (home: string) => { setPapers({ home, ...(home === MOVED && { zip: undefined }) }); setTask("registration", "needs", answersLine(papers.own ? 0 : 1), { news: papers.own ? "Check the DMV form" : "Registration needs one answer" }); setGot(home === MOVED ? "we moved" : "same place"); setQ("saved"); };
  // the rings breathe while it listens
  const pulse = useSharedValue(0);
  useEffect(() => { if (open) pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.quad) }), -1, true); }, [open]);
  const ringA = useAnimatedStyle(() => ({ transform: [{ scale: 0.96 + pulse.value * 0.06 }] }));
  const ringB = useAnimatedStyle(() => ({ transform: [{ scale: 0.98 + pulse.value * 0.04 }] }));
  const k = Math.min(1, (width - 84) / 318);
  // the car makes room for the question, and comes back after
  const room = useSharedValue(0);
  useEffect(() => { room.value = withTiming(asks ? 1 : 0, { duration: 360, easing: Easing.out(Easing.cubic) }); }, [asks]);
  const small = useAnimatedStyle(() => ({ transform: [{ translateY: -40 * room.value }, { scale: 1 - 0.32 * room.value }] }));
  const ctrl: [typeof Camera, string, () => void, string?, boolean?][] = [
    [Volume2, "Speaker", () => setSpeaker((v) => !v), undefined, speaker],
    [Focus, "Live mode", onLive, C.ink],
    [muted ? MicOff : Mic, "Mute", () => setMuted((v) => !v), undefined, muted],
    [MessageCircle, "Type", onClose],
    [PhoneOff, "End", onClose, RED],
    [Ellipsis, "More", () => {}],
  ];
  return (
    <Layer open={open} bg={C.bg}>
      <View style={[s.callTop, { paddingTop: insets.top + 8 }]}>
        <View style={{ alignItems: "center", gap: 4 }}>
          <Text style={s.callName} numberOfLines={1}>{car?.name ?? "CarXprt"}</Text>
          <Text style={s.callSub}>{asks ? "Waiting for you" : muted ? "Muted" : "Listening"} · {time}</Text>
        </View>
      </View>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 260 }}>
        <AView style={[{ width: 318 * k, height: 318 * k, alignItems: "center", justifyContent: "center" }, small]}>
          <AView style={[s.ring, { width: 367 * k, height: 367 * k, backgroundColor: twin("rgba(231,248,82,0.18)", "rgba(255,255,255,0.03)") }, ringA]} />
          <AView style={[s.ring, { width: 313 * k, height: 313 * k, backgroundColor: twin("rgba(231,248,82,0.35)", "rgba(255,255,255,0.06)") }, ringB]} />
          <View style={[s.ring, { width: 259 * k, height: 259 * k, backgroundColor: C.lime }]} />
          <CarPic img={car?.img ?? null} w={245 * k} />
        </AView>
      </View>
      <AView layout={LinearTransition.duration(320)} style={[s.controls, { bottom: insets.bottom + 6 }]}>
        {(q === "later" || q === "saved") && (
          <AView key={q} entering={FadeIn.duration(240)} exiting={FadeOut.duration(140)} style={{ alignItems: "center" }}>
            <Press label={q === "later" ? HOME_ASK : `Saved: ${got}`} onPress={q === "later" ? () => setQ("open") : undefined}><View style={{ height: 36, borderRadius: 18, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, backgroundColor: q === "later" ? C.lime : C.soft }}><G n={q === "later" ? "info" : "check"} size={16} color={q === "later" ? C.onLime : C.ink} /><Text style={{ ...F.medium, fontSize: 14, lineHeight: 18, color: q === "later" ? C.onLime : C.ink }}>{q === "later" ? HOME_ASK : `Saved: ${got}`}</Text></View></Press>
          </AView>
        )}
        {asks && (
          <AView entering={FadeInDown.duration(320)} exiting={FadeOutDown.duration(180)} style={{ gap: 10 }}>
            <Text style={[s.callName, { fontSize: 20, lineHeight: 24, textAlign: "center" }]}>{HOME_ASK}</Text>
            <Text style={[s.callSub, { fontSize: 16, lineHeight: 22, textAlign: "center" }]}>Say it, or tap one.</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, rowGap: 10 }}>
              {HOMES.map((t) => <Press key={t} label={t} onPress={() => answer(t)} outer={{ flexBasis: "47%", flexGrow: 1 }}><View style={{ height: 48, borderRadius: 14, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><Text style={{ ...F.medium, fontSize: 14, lineHeight: 18, color: C.ink }}>{t}</Text></View></Press>)}
            </View>
            <Press label="Hide for now" onPress={() => setQ("later")}><View style={{ height: 40, alignItems: "center", justifyContent: "center" }}><Text style={{ ...F.medium, fontSize: 16, lineHeight: 22, color: C.ink }}>Hide for now</Text></View></Press>
          </AView>
        )}
        {(asks ? [[ctrl[3], ctrl[4], [Ellipsis, "More", () => setQ("later")] as typeof ctrl[number]]] : [ctrl.slice(0, 3), ctrl.slice(3)]).map((row, ri) => (
          <View key={ri} style={{ flexDirection: "row", justifyContent: "space-between" }}>
            {row.map(([Icon, label, onPress, bg, on]) => (
              <Press key={label} label={label} onPress={onPress} style={{ width: 96, alignItems: "center", gap: 8 }}>
                <View style={[s.ctrl, { backgroundColor: on ? C.ink : bg ?? C.soft }]}>
                  <Icon size={24} color={on || bg ? C.onInk : C.ink} strokeWidth={2} />
                </View>
                <Text style={s.ctrlText}>{label}</Text>
              </Press>
            ))}
          </View>
        ))}
      </AView>
    </Layer>
  );
}

const AnimatedBlur = Animated.createAnimatedComponent(BlurView);
export function Soften({ p, drag }: { p: SharedValue<number>; drag: SharedValue<number> }) {
  const blur = useAnimatedProps(() => ({ intensity: Math.max(0, 25 * Math.min(1, p.value) * interpolate(drag.value, [0, 400], [1, 0], Extrapolation.CLAMP)) }));
  return <AnimatedBlur tint="dark" animatedProps={blur} style={StyleSheet.absoluteFill} pointerEvents="none" />;
}
// ── a sheet from the bottom over a dim; × or a tap on the dim or a drag down closes it ──
// scrolls: what’s inside scrolls, so only the top of the sheet drags it closed
export function Sheet({ open, onClose, children, scrolls, bg = C.surface, dim = 0.3 }: { scrolls?: boolean; open: boolean; onClose: () => void; children: ReactNode; bg?: string; dim?: number }) {
  const { height } = useWindowDimensions();
  const p = useSharedValue(0);
  const drag = useSharedValue(0);
  const [shown, setShown] = useState(open);
  useEffect(() => {
    if (open) { setShown(true); drag.value = 0; p.value = withSpring(1, SPRING); }
    else p.value = withSpring(0, SPRING, (done) => { if (done) scheduleOnRN(setShown, false); });
  }, [open]);
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => { "worklet"; drag.value = Math.max(0, e.translationY); },
    onDeactivate: (e) => { "worklet"; if (drag.value > 120 || e.velocityY > 800) scheduleOnRN(onClose); else drag.value = withSpring(0, SPRING); },
  });
  const dimStyle = useAnimatedStyle(() => ({ opacity: p.value * interpolate(drag.value, [0, 400], [1, 0], Extrapolation.CLAMP) }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * height * 0.7 + drag.value }] }));
  if (!shown) return null;
  const grab = <View style={s.grabRow}><View style={s.grabber} /></View>, by = bg === C.bg ? "page" : "card", look = [{ backgroundColor: sheetGray(bg) }, sheetEdge()];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"}>
      {/* in dark the page behind goes soft as well. The blur grows itself: iOS drops a blur that sits under anything see-through */}
      {isDark() && <Soften p={p} drag={drag} />}
      <AView style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(0,0,0,${dim})` }, dimStyle]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
      </AView>
      {scrolls ? (
        <AView style={[s.sheet, look, { paddingTop: 0 }, sheet]}>
          <View style={{ marginTop: 13 }}><Raise by={by}>{children}</Raise></View>
          <GestureDetector gesture={pan}><View style={{ position: "absolute", left: 0, right: 0, top: 0, height: 34, paddingTop: 8 }}>{grab}</View></GestureDetector>
        </AView>
      ) : (
        <GestureDetector gesture={pan}>
          <AView style={[s.sheet, look, sheet]}>
            {grab}
            <Raise by={by}>{children}</Raise>
          </AView>
        </GestureDetector>
      )}
    </View>
  );
}

// ── 8a-2 · Connect your calendar ──
export function CalendarSheet({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (i: number) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 24, paddingTop: 20, paddingBottom: insets.bottom + 12, alignItems: "center" }}>
        <View style={s.calTile}><Calendar size={28} color={C.onInkLime} strokeWidth={2} /></View>
        <Text style={s.calTitle}>Connect your calendar</Text>
        <Text style={s.calText}>I’ll only book times you’re free and add the booking to your calendar. I never change your other events.</Text>
        <View style={{ alignSelf: "stretch", gap: 10, marginTop: 24 }}>
          {CALENDARS.map((c, i) => (
            <Press key={c.name} scale={0.98} label={`Add ${c.name}`} onPress={() => onPick(i)}>
              <View style={s.calBtn}>{isDark() && i === 2 ? <SvgXml xml={toned(APPLE)} width={20} height={24} /> : <Image source={c.logo} style={{ width: 24, height: 24 }} contentFit="contain" />}<Text style={s.calBtnText}>Add {c.name}</Text></View>
            </Press>
          ))}
        </View>
        <Press label="Not now" onPress={onClose} outer={{ alignSelf: "stretch", marginTop: 14 }}>
          <View style={{ height: 48, alignItems: "center", justifyContent: "center" }}><Text style={[s.calBtnText, { color: C.grey }]}>Not now</Text></View>
        </Press>
      </View>
    </Sheet>
  );
}

const s = styled(() => StyleSheet.create({
  addWrap: { position: "absolute", left: 16, width: 250 },
  add: { borderRadius: 32, padding: 10, gap: 2, shadowOpacity: 0.14, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  addItem: { flexDirection: "row", alignItems: "center", gap: 16, padding: 8, borderRadius: 22 },
  addIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  addText: { ...F.regular, fontSize: 17, lineHeight: 22, color: C.ink },
  callTop: { alignItems: "center", paddingHorizontal: 24 },
  callName: { ...F.medium, fontSize: 24, lineHeight: 30, color: C.ink },
  callSub: { ...F.regular, fontSize: 15, lineHeight: 20, color: C.grey },
  ring: { position: "absolute", borderRadius: 999 },
  controls: { position: "absolute", left: 16, right: 16, backgroundColor: C.surface, borderRadius: 32, paddingHorizontal: 20, paddingVertical: 22, gap: 18 },
  ctrl: { width: 68, height: 68, borderRadius: 34, alignItems: "center", justifyContent: "center" },
  ctrlText: { ...F.regular, fontSize: 13, lineHeight: 16, color: C.ink },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 8 },
  grabRow: { alignItems: "center" },
  grabber: { width: 36, height: 5, borderRadius: 3, backgroundColor: twin("#D9D9D9", "#484848") },
  calTile: { width: 64, height: 64, borderRadius: 18, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  calTitle: { ...F.medium, fontSize: 24, lineHeight: 30, color: C.ink, textAlign: "center", marginBottom: 8 },
  calText: { ...F.regular, fontSize: 15, lineHeight: 22, color: C.grey, textAlign: "center" },
  calBtn: { height: 52, borderRadius: 14, backgroundColor: C.soft, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12 },
  calBtnText: { ...F.medium, fontSize: 16, lineHeight: 20, color: C.ink },
}));
