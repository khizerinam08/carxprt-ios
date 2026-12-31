import { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, useWindowDimensions } from "react-native";
import { FadeIn, FadeOut, LinearTransition, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { G, type GlyphName } from "./Glyph";
import { Button, MapArt } from "./MyCarCards";
import { Press } from "./Press";
import { useCars } from "./store";
import { C, F, twin, styled } from "./theme";
import { Btn, CarPic, T, u, useLift } from "./ui";

/* The first few minutes after Get started (Figma 1737:7397): the message card on Home, and the two things it asks
   for only when it needs them: AI data sharing before the first chat, and where you park before the first booking */

const Avatar = ({ size = 44, ring }: { size?: number; ring?: boolean }) => {
  const { car } = useCars();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.hair, borderWidth: ring ? 3 : 0, borderColor: twin("#D8D8D8", "#484848"), alignItems: "center", justifyContent: "center" }}><CarPic img={car?.img ?? "cover"} hex={car?.hex} w={size * 0.78} /></View>;
};
const Bubble = ({ children }: { children: string }) => <View style={{ alignSelf: "flex-start", maxWidth: 290, backgroundColor: C.bg, borderRadius: 22, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 12 }}><T lh={22}>{children}</T></View>;

export function SetupCard({ onLook }: { onLook: () => void }) {
  const { setup, setSetup, plan, push, car, who } = useCars();
  if (plan === "none") return <Row t="Start my free week" sub="Then I can book service for you" onPress={() => push({ k: "freeTrial" })} />;
  if (setup === "folded") return <Row t="See how I’ll book for you" sub="Takes about a minute" ring badge onPress={onLook} />;
  if (setup !== "open") return null;
  // it speaks from under the car (2042:11049)
  return (
    <AView layout={LinearTransition.duration(260)} entering={FadeIn.duration(320)} exiting={FadeOut.duration(140)} style={{ marginTop: 8 }}>
      <View style={{ position: "absolute", top: -8, alignSelf: "center", width: 26, height: 26, borderRadius: 6, backgroundColor: C.surface, transform: [{ rotate: "45deg" }] }} />
      <View style={s.card}>
        <View style={[u.row, { gap: 12 }]}><Avatar /><T s={20} m lh={24} numberOfLines={1} style={{ flex: 1 }}>{`Your ${car?.name ?? "car"}`}</T><View style={{ height: 28, borderRadius: 8, backgroundColor: C.lime, paddingHorizontal: 10, justifyContent: "center" }}><T s={14} lh={18} c={C.onLime}>2 new</T></View></View>
        <View style={{ gap: 8, marginTop: 16, marginBottom: 16 }}><Bubble>{`Hey ${who}, ${car && !car.full && !car.plate && !car.vin ? "good to be here" : "I’m all set up"}.`}</Bubble><Bubble>I’ve worked out how to book my own service. Want to see?</Bubble></View>
        <Btn r={18} label="Open chat" onPress={() => { setSetup("folded"); onLook(); }} />
      </View>
    </AView>
  );
}
function Row({ t, sub, ring, badge, onPress }: { t: string; sub: string; ring?: boolean; badge?: boolean; onPress: () => void }) {
  return (
    <AView entering={FadeIn.duration(240)}>
      <Press scale={0.98} label={t} onPress={onPress}>
        <View style={[s.card, u.row, { padding: 11, paddingRight: 16, gap: 14 }]}>
          <Avatar size={52} ring={ring} /><View style={{ flex: 1, gap: 3 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View>
          {badge && <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><T s={14} m lh={18} c={C.onInk}>1</T></View>}
          <G n="next" size={18} />
        </View>
      </Press>
    </AView>
  );
}

const Back = ({ onPress }: { onPress: () => void }) => { const { top } = useSafeAreaInsets(); return <View style={{ position: "absolute", left: 16, top: top + 8 }}><Press label="Back" onPress={onPress}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" }}><G n="back" size={20} /></View></Press></View>; };

// before the first chat (1737:8048)
const USES: [GlyphName, string, string][] = [["calendar", "Booking", "I find a time and book it"], ["liveMode", "Live mode", "Point your phone, I’ll explain"], ["chat", "Chat", "Ask me anything, anytime"]];
export function AiShare({ onAllow }: { onAllow: () => void }) {
  const { car, pop } = useCars();
  const { top, bottom } = useSafeAreaInsets();
  const low = useWindowDimensions().height < 760; // a small phone
  return (
    <View style={{ flex: 1, paddingTop: top + (low ? 52 : 68), paddingHorizontal: 20, paddingBottom: Math.max(16, bottom + 8) }}>
      <View style={{ height: low ? 84 : 106, alignItems: "center", justifyContent: "center" }}><CarPic img={car?.img ?? "cover"} hex={car?.hex} w={(car?.img === "taycan" ? 240 : 190) * (low ? 0.8 : 1)} /></View>
      <T s={28} m lh={32} style={{ marginTop: low ? 16 : 34, letterSpacing: -0.56 }}><T s={28} m lh={32} style={{ letterSpacing: -0.56 }}>{"I need AI for your tasks.\n"}</T><T s={28} m lh={32} c={C.grey} style={{ letterSpacing: -0.56 }}>Your data never trains AI.</T></T>
      <View style={{ marginTop: low ? 14 : 20, borderRadius: 24, backgroundColor: C.surface, padding: low ? 14 : 20, gap: low ? 10 : 20, flexShrink: 1, justifyContent: "center" }}>
        {USES.map(([n, t, sub]) => <View key={t} style={[u.row, { gap: 16 }]}><View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><G n={n} size={20} /></View><View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View></View>)}
      </View>
      <View style={{ flex: 1, justifyContent: "space-between", gap: 8, paddingTop: low ? 12 : 16, paddingBottom: low ? 12 : 21 }}><T s={14} m lh={18} c={C.grey} center>Read the privacy policy</T><T s={14} lh={18} c={C.grey} center>{"Without it, I can’t book or chat for you.\nYou can turn it on later."}</T></View>
      <View style={{ gap: 10 }}><Button tone="main" h={48} label="Allow AI data sharing" onPress={onAllow} /><Button tone="white" h={48} label="Not now" onPress={pop} /></View>
      <Back onPress={pop} />
    </View>
  );
}

// before the first booking (1737:9615). The location question copies iOS's own; nothing is really asked for or read
export function Parked({ onDone }: { onDone: () => void }) {
  const { car, pop, update } = useCars();
  const { top, bottom } = useSafeAreaInsets();
  const [ask, setAsk] = useState(false);
  const [zip, setZip] = useState<string | null>(null);
  const lift = useLift(0);
  const input = useRef<any>(null);
  useEffect(() => { if (zip === "") { const t = setTimeout(() => input.current?.focus(), 120); return () => clearTimeout(t); } }, [zip === ""]);
  const done = () => { if (car) update(car.id, { city: "Alexandria, VA · 2.4 mi away", dealer: "Riverside Porsche" }); onDone(); };
  const ok = zip?.length === 5;
  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: top + 68, paddingBottom: Math.max(16, bottom + 8) }}>
      <View style={{ height: 220, borderRadius: 24, overflow: "hidden" }}>
        <MapArt h={220} />
        <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}><View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><CarPic img={car?.img ?? "cover"} hex={car?.hex} w={76} /></View></View>
        <View style={{ position: "absolute", right: 12, bottom: 12 }}><Press label="My location" onPress={() => setAsk(true)}><View style={s.spot}><G n="myLocation" size={20} /></View></Press></View>
      </View>
      <T s={28} m lh={32} style={{ marginTop: 24, letterSpacing: -0.5 }}><T s={28} m lh={32}>{"Where do you park me?\n"}</T><T s={28} m lh={32} c={C.grey}>I’ll find service near there.</T></T>
      {zip !== null && <View style={{ marginTop: 20, height: 64, borderRadius: 16, borderWidth: 2, borderColor: C.ink, backgroundColor: C.surface, paddingHorizontal: 14, justifyContent: "center" }}><T s={14} lh={18} c={C.grey}>ZIP code</T><TextInput ref={input} value={zip} onChangeText={(t) => setZip(t.replace(/\D/g, "").slice(0, 5))} keyboardType="number-pad" accessibilityLabel="ZIP code" placeholder="22314" placeholderTextColor={twin("#B0B0B0", "#9A9A9A")} style={{ ...F.medium, fontSize: 16, height: 26, padding: 0, color: C.ink }} /></View>}
      <View style={{ flex: 1 }} />
      <AView style={[{ gap: 10 }, lift]}>
        {zip === null ? <><Button tone="main" h={48} label="Use my location" onPress={() => setAsk(true)} /><Button tone="white" h={48} label="Type a ZIP code" onPress={() => setZip("")} /></> : <Button tone={ok ? "main" : "white"} h={48} label="Find service near here" onPress={() => ok && done()} />}
      </AView>
      <Back onPress={pop} />
      {ask && (
        <AView entering={FadeIn.duration(160)} style={[StyleSheet.absoluteFill, { backgroundColor: C.dim, alignItems: "center", justifyContent: "center" }]}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={() => setAsk(false)} />
          <AView entering={ZoomIn.duration(220).withInitialValues({ transform: [{ scale: 1.08 }] })} style={{ width: 310, borderRadius: 30, backgroundColor: C.surface, padding: 20 }}>
            <T s={18} m lh={24} center>Allow “CarXprt” to use your location?</T><T s={14} lh={18} c={C.grey} center style={{ marginTop: 6 }}>I use it to find service near where you park.</T>
            <View style={{ height: 164, borderRadius: 18, overflow: "hidden", marginTop: 24, marginBottom: 14 }}><MapArt h={164} /><View style={[s.spot, { position: "absolute", right: 10, bottom: 26, width: 32, height: 32 }]}><G n="myLocation" size={14} /></View></View>
            <View style={{ gap: 8 }}>{["Allow Once", "Allow While Using App", "Don’t Allow"].map((t, i) => <Press key={t} label={t} scale={0.98} onPress={() => { setAsk(false); if (i < 2) done(); else setZip(""); }}><View style={{ height: 46, borderRadius: 12, backgroundColor: twin("#EEEEF0", "#3B3B3B"), alignItems: "center", justifyContent: "center" }}><T m lh={22} c={twin("#007AFF", "#0A84FF")}>{t}</T></View></Press>)}</View>
          </AView>
        </AView>
      )}
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  card: { borderRadius: 36, borderCurve: "continuous", backgroundColor: C.surface, padding: 20 },
  spot: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
}));
