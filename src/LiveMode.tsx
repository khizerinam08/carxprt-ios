import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { Check, ChevronRight, MessageCircle, Mic, MicOff, PhoneOff, Sparkle, SwitchCamera, Video, X, type LucideIcon } from "./sheetIcons";
import { useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Ellipse, Path } from "react-native-svg";
import { useTicker } from "./Overlays";
import { Press } from "./Press";
import { useCars } from "./store";
import { C, styled } from "./theme";
import { CarPic, T, u } from "./ui";

/* Live mode (Figma 991:8288, 1115:12743): the camera on your wheel. You ask out loud; it takes a picture, circles the
   part and answers. The camera and the answer are played with a sample photo. */

const RED = "#E5484D";
const PHOTO = { w: 864, h: 1536 }; // the wheel photo
const WHEEL = require("../assets/img/wheel.jpg");
const CORNERS = "M1.5 21.5V7.5C1.5 5.9 2.1 4.4 3.3 3.3 4.4 2.1 5.9 1.5 7.5 1.5H21.5M73.5 1.5H87.5C89.1 1.5 90.6 2.1 91.7 3.3 92.9 4.4 93.5 5.9 93.5 7.5V21.5M93.5 73.5V87.5C93.5 89.1 92.9 90.6 91.7 91.7 90.6 92.9 89.1 93.5 87.5 93.5H73.5M21.5 93.5H7.5C5.9 93.5 4.4 92.9 3.3 91.7 2.1 90.6 1.5 89.1 1.5 87.5V73.5";
// the picture settles in from a touch larger, like a photo being put down
const frameIn = () => {
  "worklet";
  const o = { duration: 360, easing: Easing.out(Easing.cubic) };
  return { initialValues: { opacity: 0, transform: [{ scale: 1.08 }] }, animations: { opacity: withTiming(1, { duration: 220 }), transform: [{ scale: withTiming(1, o) }] } };
};

export function LiveMode({ open, onClose }: { open: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const { car } = useCars();
  const { width: W, height: H } = useWindowDimensions();
  const time = useTicker(open);
  const [phase, setPhase] = useState<"look" | "asked" | "picture">("look");
  const [muted, setMuted] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!open) return;
    setPhase("look"); setSaved(false); setMuted(false);
    const a = setTimeout(() => setPhase("asked"), 1400);
    const b = setTimeout(() => setPhase("picture"), 4200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [open]);
  if (!open) return null;
  const pic = phase === "picture";
  // Figma's focus mark (on a 402 x 874 frame, photo filling it) moved onto this screen, so it stays on the caliper
  const fk = 874 / PHOTO.h, fx = (402 - PHOTO.w * fk) / 2;
  const sk = Math.max(W / PHOTO.w, H / PHOTO.h), sx = (W - PHOTO.w * sk) / 2, sy = (H - PHOTO.h * sk) / 2;
  const focus = { left: ((232 - fx) / fk) * sk + sx, top: (380 / fk) * sk + sy, width: (96 / fk) * sk, height: (96 / fk) * sk };
  // the framed picture: 263 x 376, a little smaller on short screens
  const k = Math.min(1, (H - insets.top - insets.bottom - 400) / 376), fw = 263 * k, fh = 376 * k;
  const ctrl: [LucideIcon, string, () => void, string, string][] = [
    [Video, "Take a picture", () => { setSaved(false); setPhase("picture"); }, C.lime, "#1A1A1A"],
    [muted ? MicOff : Mic, muted ? "Unmute" : "Mute", () => setMuted(!muted), muted ? "rgba(26,26,26,0.5)" : "#FFF", muted ? "#FFF" : "#1A1A1A"],
    [MessageCircle, "Type", onClose, "rgba(26,26,26,0.5)", "#FFF"],
    [PhoneOff, "End", onClose, RED, "#FFF"],
  ];
  return (
    <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]}>
      <StatusBar style="light" />
      <Image source={WHEEL} style={StyleSheet.absoluteFill} contentFit="cover" />
      {pic && <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={StyleSheet.absoluteFill}><BlurView intensity={45} tint="dark" style={StyleSheet.absoluteFill} /></Animated.View>}
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.45)", "rgba(0,0,0,0)"]} style={[s.scrim, { top: 0, height: 170 }]} />
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]} style={[s.scrim, { bottom: 0, height: 360 }]} />

      {!pic && (
        <Animated.View entering={FadeIn} exiting={FadeOut} pointerEvents="none" style={[{ position: "absolute" }, focus]}>
          <Svg width="100%" height="100%" viewBox="0 0 95 95"><Path d={CORNERS} stroke="#FFF" strokeWidth={3} strokeLinecap="round" fill="none" /></Svg>
        </Animated.View>
      )}
      {pic && (
        <Animated.View entering={frameIn} exiting={FadeOut.duration(160)} style={{ position: "absolute", left: (W - fw) / 2, top: insets.top + 124, width: fw, height: fh }}>
          <View style={[StyleSheet.absoluteFill, { borderRadius: 22.5, overflow: "hidden" }]}>
            <Image source={WHEEL} style={{ position: "absolute", left: -70.7 * k, top: -146.6 * k, width: 369 * k, height: 656 * k }} contentFit="cover" />
            <Svg style={{ position: "absolute", left: 149 * k, top: 92 * k }} width={82 * k} height={173 * k}><Ellipse cx="50%" cy="50%" rx={38.5 * k} ry={84 * k} stroke={RED} strokeWidth={5} fill="none" /></Svg>
          </View>
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 22.5, borderWidth: 2.2, borderColor: "rgba(255,255,255,0.35)" }]} />
          <View style={{ position: "absolute", left: 11, right: 11, bottom: 11 }}>
            <Press scale={0.98} label={saved ? "Saved" : "Save picture"} onPress={() => setSaved(true)}><View style={s.save}>{saved && <Check size={16} color="#1A1A1A" strokeWidth={2.25} />}<T s={15} m c="#1A1A1A">{saved ? "Saved" : "Save"}</T></View></Press>
          </View>
          <View style={{ position: "absolute", right: -14, top: -14 }}><Press label="Close picture" onPress={() => setPhase("asked")}><View style={[u.round, { backgroundColor: "#FFFFFF", width: 34, height: 34, borderRadius: 17 }]}><X size={14} color="#1A1A1A" strokeWidth={2} /></View></Press></View>
        </Animated.View>
      )}

      <View style={[s.top, { top: insets.top + 8 }]}>
        <Press label="Back to the chat" onPress={onClose}>
          <View style={s.name}>
            <View style={s.avatar}><CarPic img={car?.img ?? null} w={28} /></View><T m lh={20} c="#FFF" numberOfLines={1} style={{ flexShrink: 1, maxWidth: 170 }}>{car?.name ?? "CarXprt"}</T><T s={14} lh={18} c="rgba(255,255,255,0.75)" style={{ fontVariant: ["tabular-nums"] }}>{time}</T><ChevronRight size={16} color="#FFF" strokeWidth={2} />
          </View>
        </Press>
        <Press label="Flip camera"><View style={s.flip}><SwitchCamera size={20} color="#FFF" strokeWidth={2} /></View></Press>
      </View>
      {pic && (
        <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)} style={{ position: "absolute", left: 16, top: insets.top + 62 }}>
          <Press label="Close the picture" onPress={() => setPhase("asked")}><View style={s.from}><T s={13} m lh={16} c="#FFF">Picture from 9:41</T><X size={14} color="#FFF" strokeWidth={2} /></View></Press>
        </Animated.View>
      )}

      <View style={{ position: "absolute", right: 16, bottom: insets.bottom + 4, gap: 12 }}>
        {ctrl.map(([Icon, label, on, bg, ink]) => <Press key={label} label={label} onPress={on}><View style={[s.ctrl, { backgroundColor: bg }]}><Icon size={22} color={ink} strokeWidth={2} /></View></Press>)}
      </View>
      {phase !== "look" && (
        <Animated.View key={phase} entering={FadeIn.duration(240)} style={{ position: "absolute", left: 16, right: 84, bottom: insets.bottom + 14 }}>
          {pic ? (
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><Sparkle size={18} color="#1A1A1A" strokeWidth={2} /></View>
              <View style={{ flex: 1 }}><T s={17} m lh={23} c="#FFF">It’s the red caliper behind the spokes. The pads sit inside it.</T></View>
            </View>
          ) : <View style={{ gap: 4 }}><T s={13} lh={16} c="rgba(255,255,255,0.75)">You</T><T s={17} m lh={23} c="#FFF">Where are the front brake pads on this wheel?</T></View>}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const DARK = { backgroundColor: "rgba(26,26,26,0.5)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" };
const s = styled(() => StyleSheet.create({
  scrim: { position: "absolute", left: 0, right: 0 },
  top: { position: "absolute", left: 16, right: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { ...DARK, height: 46, borderRadius: 23, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 6, paddingRight: 14 },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.lime, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  flip: { ...DARK, width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  from: { ...DARK, height: 38, borderRadius: 19, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14 },
  ctrl: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  save: { height: 45, borderRadius: 13, backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
}));
