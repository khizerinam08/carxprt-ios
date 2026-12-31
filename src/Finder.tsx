import { AView, View } from "./Box";
import { ChevronLeft, Navigation, Plus, Search, Star, Wrench, X } from "./sheetIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, Pressable, StyleSheet, TextInput, useWindowDimensions } from "react-native";
import { GestureDetector, ScrollView, usePanGesture } from "react-native-gesture-handler";
import { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withDecay, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { Chev, f } from "./AddCarKit";
import { CityMap } from "./CityMap";
import { Press } from "./Press";
import { C, F, twin, styled } from "./theme";
import { Glass, GlassDot } from "./Glass";
import { Bottom, Btn, Round, T, u } from "./ui";

/* Find a service center on the map (Figma 1099:8353, 8484 and "add your own"): drag the map, tap a rating, search
   by name, or put your own pin down. */

export type Place = { name: string; city: string; rating: string; reviews: string; mi: string };
type Spot = Place & { addr: string; open: string; x: number; y: number }; // x, y: where it is on the 800 x 1000 map
const SPOTS: Spot[] = [
  { name: "Harborline European", city: "Alexandria, VA", addr: "418 King St, Alexandria, VA", rating: "4.8", reviews: "642", mi: "3.1", open: "Open until 6:00 PM · Services Porsche", x: 480, y: 396 },
  { name: "Riverside Porsche", city: "Alexandria, VA", addr: "900 N Henry St, Alexandria, VA", rating: "4.7", reviews: "1,284", mi: "2.4", open: "Open until 7:00 PM · Porsche dealer", x: 374, y: 371 },
  { name: "Porsche Tysons", city: "Tysons, VA", addr: "8549 Leesburg Pike, Tysons, VA", rating: "4.6", reviews: "2,031", mi: "9.8", open: "Open until 8:00 PM · Porsche dealer", x: 250, y: 250 },
  { name: "Old Town Auto", city: "Alexandria, VA", addr: "212 Prince St, Alexandria, VA", rating: "4.3", reviews: "318", mi: "1.9", open: "Open until 5:30 PM · All makes", x: 318, y: 465 },
  { name: "Potomac Motor Works", city: "Alexandria, VA", addr: "77 Duke St, Alexandria, VA", rating: "4.5", reviews: "406", mi: "3.4", open: "Open until 6:00 PM · European cars", x: 500, y: 615 },
  { name: "Beltway Tire & Brake", city: "Alexandria, VA", addr: "1450 Duke St, Alexandria, VA", rating: "4.1", reviews: "977", mi: "2.8", open: "Open until 6:00 PM · All makes", x: 348, y: 645 },
];
const ME = { x: 393, y: 503 };
const MAP_W = 800, MAP_H = 1000;
const DROP = "M26 62C26 62 4 40.5 4 25.5C4 12.5 13.8 3 26 3C38.2 3 48 12.5 48 25.5C48 40.5 26 62 26 62Z"; // the pin

export const Stars = ({ p }: { p: Place }) => (
  <View style={[u.row, { gap: 5 }]}><T s={14} m lh={18}>{p.rating}</T><Star size={14} color={C.ink} fill={C.lime} strokeWidth={1.5} /><T s={14} lh={18} c={C.grey}>{p.reviews} Google reviews · {p.mi} mi</T></View>
);
const Grab = ({ children }: { children: ReactNode }) => <View><View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: twin("#D0D0D0", "#484848"), marginBottom: 16 }} />{children}</View>;

export function Finder({ onBack, onPick }: { onBack: () => void; onPick: (p: Place) => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState({ name: "", addr: "1120 Duke St, Alexandria, VA", phone: "" });
  const typed = useRef(false); // the address was typed by hand, so the pin stops filling it in
  const hits = SPOTS.map((p, i) => ({ p, i })).filter(({ p }) => `${p.name} ${p.city} ${p.open}`.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => Number(a.p.mi) - Number(b.p.mi)); // nearest first
  const listing = q.trim().length > 0 && !adding;
  // what you search for picks the nearest match
  useEffect(() => { if (listing && hits.length) setSel(hits[0].i); }, [q]);

  // the map follows the finger and coasts; it never shows past its edges. `focusY` is where a picked place sits
  const focusY = insets.top + (adding ? 175 : 210);
  const minX = W - MAP_W, minY = Math.min(0, H * 0.62 - MAP_H);
  const ox = useSharedValue(W / 2 - SPOTS[0].x), oy = useSharedValue(focusY - SPOTS[0].y);
  const fx = useSharedValue(0), fy = useSharedValue(0);
  const keep = (v: number, lo: number) => { "worklet"; return Math.min(0, Math.max(lo, v)); };
  const flyTo = (x: number, y: number) => { ox.value = withTiming(keep(W / 2 - x, minX), { duration: 480 }); oy.value = withTiming(keep(focusY - y, minY), { duration: 480 }); };
  useEffect(() => { if (!adding) flyTo(SPOTS[sel].x, SPOTS[sel].y); else flyTo(430, 600); }, [sel, adding]);
  const name = (x: number, y: number) => { if (!adding || typed.current) return; const street = y < 350 ? "Commonwealth Ave" : y < 470 ? "King St" : y < 640 ? "Duke St" : "Eisenhower Ave"; setOwn((o) => ({ ...o, addr: `${Math.round(x / 4) * 10 + 40} ${street}, Alexandria, VA` })); };
  const pan = usePanGesture({
    onBegin: () => { "worklet"; fx.value = ox.value; fy.value = oy.value; },
    onUpdate: (e) => { "worklet"; ox.value = keep(fx.value + e.translationX, minX); oy.value = keep(fy.value + e.translationY, minY); },
    onDeactivate: (e) => {
      "worklet";
      ox.value = withDecay({ velocity: e.velocityX, clamp: [minX, 0], deceleration: 0.994 });
      oy.value = withDecay({ velocity: e.velocityY, clamp: [minY, 0], deceleration: 0.994 }, () => { scheduleOnRN(name, W / 2 - ox.value, focusY - oy.value); });
    },
  });
  const map = useAnimatedStyle(() => ({ transform: [{ translateX: ox.value }, { translateY: oy.value }] }));
  const pin = (
    <View style={{ width: 52, height: 64, alignItems: "center" }}>
      <Svg width={52} height={64} style={StyleSheet.absoluteFill}><Path d={DROP} fill={C.ink} stroke={twin("#FFF", C.onInk)} strokeWidth={2} /></Svg>
      <View style={{ marginTop: 14 }}><Wrench size={22} color={C.onInkLime} strokeWidth={2} /></View>
    </View>
  );
  const s0 = SPOTS[sel];
  const sheetId = adding ? "add" : listing ? "list" : "one";
  const field = (label: string, v: string, ph: string, on: (t: string) => void, num?: boolean) => (
    <View style={{ gap: 8 }}><T s={14} lh={18} c={C.grey}>{label}</T><View style={f.field}><TextInput value={v} onChangeText={on} placeholder={ph} placeholderTextColor={twin("#6E6E6E", "#9A9A9A")} keyboardType={num ? "phone-pad" : "default"} accessibilityLabel={label} returnKeyType="done" style={f.input} /></View></View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: twin("#EAEAE8", "#333333"), overflow: "hidden" }}>
      <GestureDetector gesture={pan}>
        <AView style={[{ position: "absolute", width: MAP_W, height: MAP_H }, map]}>
          <CityMap />
          <View style={[s.me, { left: ME.x - 24, top: ME.y - 24 }]}><View style={s.meDot} /></View>
          {!adding && SPOTS.map((p, i) => i === sel ? (
            <AView key={p.name} entering={FadeIn.duration(180)} pointerEvents="none" style={{ position: "absolute", left: p.x - 26, top: p.y - 62 }}>{pin}</AView>
          ) : (!listing || hits.some((h) => h.i === i)) && (
            <Pressable key={p.name} accessibilityRole="button" accessibilityLabel={`${p.name}, ${p.rating} stars`} onPress={() => { Keyboard.dismiss(); setSel(i); }} style={[s.rate, { left: p.x - 28, top: p.y - 15 }]}>
              <T s={13} m lh={16}>{p.rating}</T><Star size={12} color={C.ink} fill={C.lime} strokeWidth={1.5} />
            </Pressable>
          ))}
        </AView>
      </GestureDetector>

      {adding && (
        <AView entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)} pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: focusY - 62 - 52, alignItems: "center", gap: 16 }}>
          <View style={s.tip}><T s={14} m lh={18} c={C.onInk}>Move the map to place the pin</T></View>{pin}
        </AView>
      )}

      <View style={[s.top, { top: insets.top + 8 }]}>
        <Round Icon={ChevronLeft} label="Back" onPress={() => { Keyboard.dismiss(); if (adding) setAdding(false); else onBack(); }} />
        {!adding && (
          <Glass style={s.search} tint={C.bar}>
            <Search size={18} color={C.ink} strokeWidth={2} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search by name or area" placeholderTextColor={twin("#6E6E6E", "#9A9A9A")} autoCorrect={false} returnKeyType="search" accessibilityLabel="Search service centers" style={[f.input, { height: 44 }]} />
            {q ? <Press label="Clear search" onPress={() => setQ("")}><X size={18} color={C.ink} strokeWidth={2} /></Press> : null}
          </Glass>
        )}
      </View>

      <Bottom onMap id={sheetId} pad={10} car={<View style={{ position: "absolute", right: 16, top: -60 }}><Press label="Show where I am" onPress={() => flyTo(ME.x, ME.y)}><GlassDot><Navigation size={18} color={C.ink} strokeWidth={2} /></GlassDot></Press></View>}>
        {adding ? (
          <Grab>
            <View style={{ gap: 14 }}>
              <T s={20} m lh={26}>Add your service center</T>
              {field("Name", own.name, "Kline & Sons Garage", (name) => setOwn((o) => ({ ...o, name })))}
              {field("Address", own.addr, "Street and city", (addr) => { typed.current = true; setOwn((o) => ({ ...o, addr })); })}
              {field("Phone (optional)", own.phone, "So I can call and book for you", (phone) => setOwn((o) => ({ ...o, phone })), true)}
              <View style={{ opacity: own.name.trim() ? 1 : 0.5 }}><Btn label="Done" onPress={() => { if (own.name.trim()) { Keyboard.dismiss(); onPick({ name: own.name.trim(), city: own.addr.split(", ").slice(-2).join(", "), rating: "", reviews: "", mi: "2.1" }); } }} /></View>
            </View>
          </Grab>
        ) : listing ? (
          <Grab>
            <T s={18} m lh={24}>{hits.length} service {hits.length === 1 ? "center" : "centers"}</T>
            <ScrollView style={{ maxHeight: 284, marginTop: 14 }} contentContainerStyle={{ gap: 8 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" alwaysBounceVertical={false}>
              {hits.map(({ p, i }) => (
                <Press key={p.name} scale={0.98} label={`Pick ${p.name}`} onPress={() => setSel(i)}>
                  <View style={[s.hit, sel === i && { backgroundColor: C.surface, borderColor: C.ink }]}>
                    <View style={{ flex: 1, gap: 3 }}><T m lh={20}>{p.name}</T><T s={13} lh={18} c={C.grey}>{p.city}</T><Stars p={p} /></View>
                    <View style={[s.radio, sel === i && { backgroundColor: C.radioOn, borderWidth: 0 }]}>{sel === i && <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: C.lime }} />}</View>
                  </View>
                </Press>
              ))}
            </ScrollView>
            <Press scale={0.98} label="Add your own" onPress={() => setAdding(true)}><View style={[u.row, { height: 52, gap: 14, paddingHorizontal: 6 }]}><Plus size={18} color={C.ink} strokeWidth={2} /><View style={{ flex: 1 }}><T s={15} m lh={20}>Can’t find it? Add your own</T></View><Chev /></View></Press>
            <View style={{ opacity: hits.length ? 1 : 0.5 }}><Btn label="Done" onPress={() => { if (hits.length) { Keyboard.dismiss(); onPick(SPOTS[sel]); } }} /></View>
          </Grab>
        ) : (
          <Grab>
            <View style={{ gap: 5 }}><T s={20} m lh={26}>{s0.name}</T><T s={14} lh={20} c={C.grey}>{s0.addr}</T><Stars p={s0} /><T s={14} lh={20} c={C.grey}>{s0.open}</T></View>
            <View style={{ marginTop: 14 }}><Btn label="Done" onPress={() => onPick(s0)} /></View>
            <Press label="Add your own" onPress={() => setAdding(true)} outer={{ marginTop: 16, marginBottom: 4, alignSelf: "center" }}><T s={14} lh={18} c={C.grey} style={F.regular}>Not on the map?  <T s={14} lh={18} m>Add your own</T></T></Press>
          </Grab>
        )}
      </Bottom>
    </View>
  );
}
const s = styled(() => StyleSheet.create({
  top: { position: "absolute", left: 16, right: 16, flexDirection: "row", gap: 12 },
  search: { flex: 1, height: 44, borderRadius: 22, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  rate: { position: "absolute", width: 56, height: 30, borderRadius: 15, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, shadowColor: "#000", shadowOpacity: 0.14, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  me: { position: "absolute", width: 48, height: 48, borderRadius: 24, backgroundColor: twin("rgba(26,26,26,0.14)", "rgba(242,242,242,0.16)"), alignItems: "center", justifyContent: "center" },
  meDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.ink, borderWidth: 3, borderColor: twin("#FFF", C.onInk) },
  locate: { width: 44, height: 44, borderRadius: 22, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  tip: { height: 36, borderRadius: 18, backgroundColor: C.ink, justifyContent: "center", paddingHorizontal: 16 },
  hit: { borderRadius: 16, backgroundColor: C.soft, borderWidth: 1.5, borderColor: C.soft, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: C.edge, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
}));
