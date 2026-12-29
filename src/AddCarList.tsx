import { LinearGradient } from "expo-linear-gradient";
import { Check, Plus, Search } from "./sheetIcons";
import { useEffect, useState } from "react";
import { StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { GestureDetector, ScrollView, usePanGesture } from "react-native-gesture-handler";
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { Chev, Grid, MakeLogo, TrimGrid, f, isTaycan, title, type Draft, type Step, type StepProps } from "./AddCarKit";
import { Press } from "./Press";
import { C, F } from "./theme";
import { Btn, CarPic, EASE, Panel, Pill, Slider, T, u } from "./ui";

/* Add a car from a list (Figma B1 to B3b): the car waits under a cover until you've said what it is */

export const MODELS: Record<string, string[]> = {
  Porsche: ["Taycan", "Macan", "Cayenne", "Panamera", "911", "718"], Tesla: ["Model 3", "Model Y", "Model S", "Model X", "Cybertruck", "Roadster"],
  Toyota: ["Highlander", "Camry", "RAV4", "Corolla", "Prius", "Tacoma"], Honda: ["Civic", "Accord", "CR-V", "HR-V", "Pilot", "Odyssey"],
  Ford: ["F-150", "Mustang", "Explorer", "Escape", "Bronco", "Maverick"], BMW: ["3 Series", "5 Series", "X3", "X5", "i4", "iX"],
  Audi: ["A4", "A6", "Q5", "Q7", "Q4 e-tron", "e-tron GT"], "Mercedes-Benz": ["C-Class", "E-Class", "S-Class", "GLC", "GLE", "EQE"],
  Hyundai: ["Elantra", "Sonata", "Tucson", "Santa Fe", "Kona", "Ioniq 5"], Kia: ["Forte", "K5", "Sportage", "Sorento", "Telluride", "EV6"],
  Nissan: ["Altima", "Sentra", "Rogue", "Pathfinder", "Frontier", "Ariya"], Volvo: ["S60", "S90", "XC40", "XC60", "XC90", "EX30"],
  Subaru: ["Outback", "Forester", "Crosstrek", "Impreza", "Ascent", "WRX"], Jeep: ["Wrangler", "Cherokee", "Compass", "Gladiator", "Renegade", "Wagoneer"],
  Lexus: ["RX", "NX", "ES", "IS", "GX", "UX"], Mazda: ["Mazda3", "CX-5", "CX-30", "CX-50", "CX-90", "MX-5"],
  Chevrolet: ["Silverado", "Equinox", "Malibu", "Tahoe", "Traverse", "Bolt EUV"], GMC: ["Sierra", "Terrain", "Acadia", "Yukon", "Canyon", "Hummer EV"],
  Ram: ["1500", "2500", "3500", "ProMaster"], Volkswagen: ["Jetta", "Golf GTI", "Tiguan", "Atlas", "Taos", "ID.4"],
  Buick: ["Encore GX", "Envista", "Envision", "Enclave"], Cadillac: ["CT4", "CT5", "XT4", "XT5", "Escalade", "Lyriq"],
  Acura: ["Integra", "TLX", "RDX", "MDX", "ADX", "ZDX"], Dodge: ["Charger", "Challenger", "Durango", "Hornet"],
};
export const MAKES = Object.keys(MODELS);
const YEARS = ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019"];
const COLORS: [string, string][] = [
  ["#46484C", "Volcano Grey"], ["#141416", "Black"], ["#F5F5F3", "White"], ["#243C78", "Gentian Blue"], ["#961E22", "Carmine Red"], ["#C8B0BA", "Frozen Berry"],
  ["#B9BCC0", "Dolomite Silver"], ["#1F4A3A", "Forest Green"], ["#7A5C3E", "Copper Brown"], ["#E3B21C", "Racing Yellow"], ["#E8E0D0", "Crayon"], ["#5B3A78", "Amethyst"],
];

// behind the sheets: what you've picked, and the car. Its cover lifts away once it's known
export function CoverStage({ step, d }: { step: Step; d: Draft }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const off = step === "color" || step === "mix", show = off && isTaycan(d);
  const p = useSharedValue(show ? 1 : 0);
  useEffect(() => { p.value = withTiming(show ? 1 : 0, { duration: 640, easing: EASE }); }, [show]);
  const cover = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ translateY: -46 * p.value }, { scaleY: 1 + 0.06 * p.value }] }));
  const car = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 2) }));
  return (
    <Animated.View entering={FadeIn.duration(240)} exiting={FadeOut.duration(160)} pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={{ position: "absolute", left: 0, right: 0, top: insets.top + 90, height: 44, alignItems: "center", justifyContent: "center" }}>
        {off ? <Animated.View key="name" entering={FadeIn.duration(260)}><T s={24} m lh={30}>{title(d)}</T></Animated.View>
          : step === "trim" ? (
            <Animated.View key="picked" entering={FadeIn.duration(220)} style={{ flexDirection: "row", gap: 8 }}>
              {[d.make, d.year, d.model].map((t) => <Pill key={t} label={t} h={32} bg={C.surface} icon={<Check size={14} color={C.ink} strokeWidth={2.25} />} />)}
            </Animated.View>
          ) : (
            <Animated.View key={d.make} entering={FadeIn.duration(220)} style={s.make}>
              <View style={{ width: 30, height: 30, alignItems: "center", justifyContent: "center" }}><MakeLogo make={d.make} size={28} /></View><T s={15} m>{d.make}</T>
            </Animated.View>
          )}
      </View>
      <View style={{ position: "absolute", left: 0, right: 0, top: insets.top + 150, height: 210 }}>
        <Animated.View style={[s.mid, car]}><CarPic img="taycan" w={Math.min(370, width - 32)} /></Animated.View>
        <Animated.View style={[s.mid, cover]}><CarPic img="cover" w={Math.min(374, width - 28)} /></Animated.View>
      </View>
    </Animated.View>
  );
}

export function Makes({ d, set, go }: StepProps) {
  const [all, setAll] = useState(false);
  const pick = (m: string) => { set({ make: m, model: MODELS[m][0], trim: m === "Porsche" ? "4S" : "", trimOk: true }); go("model"); };
  return (
    <View style={{ gap: 14 }}>
      <T s={28} m lh={34}>What do you drive?</T>
      <Press scale={0.99} label="Search any make" onPress={() => go("search")}><View style={f.field}><Search size={18} color={C.ink} strokeWidth={2} /><T c="#6E6E6E">Search any make</T></View></Press>
      <Grid n={3} gap={14}>
        {[...(all ? MAKES.slice(8) : MAKES.slice(0, 8)), all ? "Back" : "All makes"].map((m) => (
          <Press key={m} scale={0.96} label={m === "Back" ? "First makes" : m} onPress={() => (MODELS[m] ? pick(m) : setAll(!all))}>
            <View style={[f.option, { height: 64, justifyContent: "center", paddingHorizontal: 4 }, d.make === m && { backgroundColor: C.ink }]}><T s={15} m lh={20} c={d.make === m ? "#FFF" : C.ink} numberOfLines={1}>{m}</T></View>
          </Press>
        ))}
      </Grid>
    </View>
  );
}
export function Models({ d, set, go }: StepProps) {
  return (
    <View style={{ gap: 14 }}>
      <T s={28} m lh={34}>Which {d.make}?</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
        {YEARS.map((y) => <Pill key={y} label={y} on={d.year === y} onPress={() => set({ year: y })} />)}
      </ScrollView>
      <Grid n={2} gap={14}>
        {MODELS[d.make].map((m) => (
          <Press key={m} scale={0.97} label={m} onPress={() => { set({ model: m, trim: m === "Taycan" ? "4S" : "" }); go(m === "Taycan" ? "trim" : "color"); }}>
            <View style={[f.option, { height: 62 }, d.model === m && { backgroundColor: C.ink }]}><T s={17} m lh={22} c={d.model === m ? "#FFF" : C.ink}>{m}</T>{d.model === m && <Check size={18} color={C.lime} strokeWidth={2} />}</View>
          </Press>
        ))}
      </Grid>
    </View>
  );
}
export function Trim(p: StepProps) {
  return (
    <View style={{ gap: 14 }}>
      <T s={28} m lh={34}>Which Taycan?</T>
      <T s={15} lh={20} c={C.grey}>It’s the badge on the back. I’ll take the cover off next.</T>
      <TrimGrid {...p} />
      <Btn label="Show my car" onPress={() => { p.set({ trimOk: true }); p.go("color"); }} />
    </View>
  );
}

const WHEEL = ["#E5484D", "#E3B21C", "#3C9A5F", "#2F8FB0", "#3550B0", "#7A4BB0", "#E5484D"];
export function Colors({ d, set, go, onDone, cta }: StepProps & { onDone: () => void; cta?: string }) {
  const custom = !COLORS.some(([h]) => h === d.hex);
  const ring = (on: boolean) => ({ width: 48, height: 48, borderRadius: 24, borderWidth: 4, borderColor: on ? C.ink : "transparent", alignItems: "center" as const, justifyContent: "center" as const });
  const swatch = ([hex, name]: [string, string]) => (
    <Press key={hex} label={name} onPress={() => set({ hex, color: name })}>
      <View style={ring(d.hex === hex)}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: hex, borderWidth: 1, borderColor: "rgba(0,0,0,0.12)" }} /></View>
    </Press>
  );
  return (
    <View style={{ gap: 14 }}>
      <T s={20} m lh={26}>What color is it?</T>
      <View style={u.between}>
        {COLORS.slice(0, 6).map(swatch)}
        <Press label="Mix your color" onPress={() => go("mix")}>
          <View style={ring(custom)}>
            <Svg width={40} height={40} style={{ position: "absolute" }}>
              {WHEEL.slice(0, 6).map((c, i) => {
                const a = (i * Math.PI) / 3 - Math.PI / 2, b = a + Math.PI / 3 + 0.04;
                return <Path key={i} d={`M${20 + 17 * Math.cos(a)} ${20 + 17 * Math.sin(a)}A17 17 0 0 1 ${20 + 17 * Math.cos(b)} ${20 + 17 * Math.sin(b)}`} stroke={c} strokeWidth={6} fill="none" />;
              })}
            </Svg>
            {custom ? <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: d.hex }} /> : <Plus size={14} color={C.ink} strokeWidth={2} />}
          </View>
        </Press>
      </View>
      <View style={u.between}>{COLORS.slice(6).map(swatch)}<View style={{ width: 48 }} /></View>
      <T s={15} lh={20} c={C.grey}>{d.color}</T>
      <Btn label={cta ?? `Add my ${d.model}`} onPress={onDone} />
    </View>
  );
}

// the mixer: hue along the bottom, then how pale and how deep it is
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hexOf = (c: number[]) => "#" + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
const hueAt = (p: number) => { const x = p * 6, i = Math.min(5, Math.floor(x)), a = rgb(WHEEL[i]), b = rgb(WHEEL[i + 1]); return hexOf(a.map((v, k) => v + (b[k] - v) * (x - i))); };
const shade = (hue: string, x: number, y: number) => hexOf(rgb(hue).map((v) => (255 + (v - 255) * x) * (1 - 0.85 * y)));
export function Mix({ set, back }: StepProps) {
  const [hue, setHue] = useState(0.5);
  const [at, setAt] = useState({ x: 0.58, y: 0.4 });
  const [name, setName] = useState("");
  const [w, setW] = useState(322);
  const base = hueAt(hue), mixed = shade(base, at.x, at.y);
  const fx = useSharedValue(0), fy = useSharedValue(0);
  const move = (x: number, y: number) => setAt({ x: Math.min(1, Math.max(0, x / w)), y: Math.min(1, Math.max(0, y / 120)) });
  const pan = usePanGesture({
    minDistance: 0,
    onActivate: (e) => { "worklet"; fx.value = e.x - e.translationX; fy.value = e.y - e.translationY; scheduleOnRN(move, e.x, e.y); },
    onUpdate: (e) => { "worklet"; scheduleOnRN(move, fx.value + e.translationX, fy.value + e.translationY); },
  });
  return (
    <View style={{ gap: 12 }}>
      <T s={28} m lh={34}>Mix your color</T>
      <GestureDetector gesture={pan}>
        <View accessibilityLabel="Shade" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 120, borderRadius: 16, overflow: "hidden" }}>
          <Svg width="100%" height="100%">
            <Defs>
              <SvgGradient id="sat" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor="#FFF" stopOpacity="1" /><Stop offset="1" stopColor="#FFF" stopOpacity="0" /></SvgGradient>
              <SvgGradient id="dark" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#000" stopOpacity="0" /><Stop offset="1" stopColor="#000" stopOpacity="0.85" /></SvgGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={base} /><Rect width="100%" height="100%" fill="url(#sat)" /><Rect width="100%" height="100%" fill="url(#dark)" />
          </Svg>
          <View pointerEvents="none" style={{ position: "absolute", left: at.x * w - 14, top: at.y * 120 - 14, width: 28, height: 28, borderRadius: 14, borderWidth: 3, borderColor: "#FFF", backgroundColor: mixed }} />
        </View>
      </GestureDetector>
      <Slider v={hue} onChange={setHue} thumb={base} track={<LinearGradient colors={WHEEL as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 28, borderRadius: 14 }} />} />
      <T s={14} c={C.grey}>What’s it called?</T>
      <View style={[f.field, { paddingLeft: 12, gap: 12 }]}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: mixed }} />
        <TextInput value={name} onChangeText={setName} accessibilityLabel="Color name" placeholder="Frozen Blue, matte wrap" placeholderTextColor="#6E6E6E" returnKeyType="done" style={f.input} />
      </View>
      <Btn label="Use this color" onPress={() => { set({ hex: mixed, color: name.trim() || "Frozen Blue, matte wrap" }); back(); }} />
    </View>
  );
}

const ALL = MAKES.flatMap((make) => MODELS[make].flatMap((model) => (model === "Taycan" ? ["", "4S", "GTS", "Turbo", "Turbo S"] : [""]).map((trim) => ({ make, model, trim }))));
export function SearchModels({ set, go }: StepProps) {
  const [q, setQ] = useState("");
  const insets = useSafeAreaInsets();
  const year = q.match(/\b(19|20)\d\d\b/)?.[0] ?? "2024";
  const words = q.toLowerCase().replace(year, "").split(/\s+/).filter(Boolean);
  const hits = ALL.filter((c) => words.every((w) => `${c.make} ${c.model} ${c.trim}`.toLowerCase().split(" ").some((x) => x.startsWith(w)))).slice(0, 8);
  return (
    <View style={{ flex: 1, paddingTop: insets.top + 8 }}>
      <View style={s.typing}>
        <TextInput autoFocus value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search make or model" placeholder="2024 tay" placeholderTextColor={C.mute} selectionColor={C.ink} returnKeyType="search" style={[f.input, F.medium, { fontSize: 17 }]} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 360 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {hits.length ? (
          <Panel style={{ paddingHorizontal: 14, paddingVertical: 6 }}>
            {hits.map((c, i) => {
              const name = `${c.model} ${c.trim}`.trim(), taycan = c.model === "Taycan";
              return (
                <Press key={c.make + name} scale={0.98} label={name} onPress={() => { set({ ...c, year, trimOk: true }); go("color"); }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 14, height: 70, borderTopWidth: i ? 1 : 0, borderColor: "#E6E6E6" }}>
                    <View style={{ width: 92, alignItems: "center" }}><CarPic img={taycan ? "taycan" : "cover"} w={taycan ? 92 : 84} /></View>
                    <View style={{ flex: 1, gap: 2 }}><T m lh={20}>{name}</T><T s={13} lh={18} c={C.grey}>{year} {c.make}</T></View><Chev />
                  </View>
                </Press>
              );
            })}
          </Panel>
        ) : <T s={15} c={C.grey} center style={{ marginTop: 40 }}>Nothing matches “{q}”. Try the make on its own.</T>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  mid: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  make: { height: 42, borderRadius: 21, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 6, paddingRight: 14 },
  typing: { marginLeft: 72, marginRight: 16, height: 44, borderRadius: 22, backgroundColor: C.surface, borderWidth: 1.5, borderColor: C.ink, flexDirection: "row", alignItems: "center", paddingHorizontal: 16 },
});
