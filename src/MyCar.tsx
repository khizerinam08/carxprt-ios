import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, { FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { MINE_SHRINK, during, type Stage } from "./CarStage";
import { G, type GlyphName } from "./Glyph";
import { Button, Dots, MapArt, ServiceTab, type CardActions, type SheetId } from "./MyCarCards";
import { Sheet } from "./Overlays";
import { PaperCard } from "./Paperwork";
import { Press } from "./Press";
import { mon, useEvents } from "./Calendar";
import { CITY } from "./Profiles";
import { BRAKING, DAYS, MONTHLY_MI, TIMES, VISIT, fullName, num, useCars, type TaskId } from "./store";
import { C, styled } from "./theme";
import { Btn, T, Tick, u } from "./ui";

/* My car (Figma 1690:31646, 23263, 23370): opens out of the car on Home (1921:8066). The page is always there underneath,
   see-through, so nothing has to load when it opens; the car itself is drawn by CarStage, on top. */

const Scroller = Animated.createAnimatedComponent(ScrollView);
const TABS = ["Service", "Preferences", "Bookings"];
type Props = { stage: Stage; bottom: number; onClose: () => void; onCars: () => void; onSheet: (s: SheetId) => void; onSees: () => void; onPapers: () => void; start: number; a: Omit<CardActions, "sheet"> }; // start: the tab it opens on

export function MyCar({ stage, bottom, onClose, onCars, onSheet, onSees, onPapers, start, a }: Props) {
  const store = useCars(), car = store.car;
  const top = useSafeAreaInsets().top;
  const [tab, setTab] = useState(0);
  const ref = useRef<any>(null);
  const { p, mine, open } = stage;
  useEffect(() => { if (open) setTab(start); else { const t = setTimeout(() => ref.current?.scrollTo({ y: 0, animated: false }), 600); return () => clearTimeout(t); } }, [open]);
  useEffect(() => { ref.current?.scrollTo({ y: 0, animated: true }); }, [tab, car?.id]);
  const onScroll = useAnimatedScrollHandler((e) => { mine.value = e.contentOffset.y; });

  const ground = useAnimatedStyle(() => ({ opacity: during(stage, 0, 150, 90, 350) }));
  const cards = useAnimatedStyle(() => ({ opacity: during(stage, 50, 380, 0, 150), transform: [{ translateY: -90 * (1 - p.value) }] }));
  const sub = useAnimatedStyle(() => ({ opacity: interpolate(mine.value, [0, MINE_SHRINK * 0.39], [1, 0], "clamp") }));
  const shade = useAnimatedStyle(() => ({ opacity: during(stage, 50, 380, 0, 150) * interpolate(mine.value, [0, MINE_SHRINK], [0, 1], "clamp") }));
  const x = useAnimatedStyle(() => ({ opacity: during(stage, 130, 350, 50, 200) }));
  if (!car) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"} accessibilityElementsHidden={!open} aria-hidden={!open}>
      <AView style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }, ground]} />
      <AView style={[StyleSheet.absoluteFill, cards]}>
        <Scroller ref={ref} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 168, paddingBottom: bottom + 16 }}>
          {/* where the name sits: a tap drops your cars down */}
          <Press label="Switch car" scale={1} onPress={onCars} outer={{ alignSelf: "center" }}><View style={{ width: 300, height: 40 }} /></Press>
          <AView style={[{ alignItems: "center", height: 38, paddingTop: 4 }, sub]}><T s={14} lh={18} c={C.grey}>{fullName(car)}</T></AView>
          <View style={{ marginHorizontal: 16, height: 48, borderRadius: 14, backgroundColor: C.surface, padding: 4, flexDirection: "row", gap: 3 }}>
            {TABS.map((t, i) => <Press key={t} label={t} outer={{ flex: 1 }} onPress={() => setTab(i)}><View style={{ height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: tab === i ? C.ink : "transparent" }}><T m={tab === i} lh={22} c={tab === i ? C.onInk : C.ink}>{t}</T></View></Press>)}
          </View>
          <AView key={`${tab}${car.id}`} entering={FadeIn.duration(220)}>
            {tab === 0 ? <ServiceTab a={{ ...a, sheet: onSheet }} /> : tab === 1 ? <Preferences onPapers={onPapers} /> : <Bookings a={a} />}
          </AView>
          <Press label="What car info I can see" onPress={onSees} outer={{ alignSelf: "center", marginTop: 20 }}><View style={[u.row, { height: 44, gap: 8, paddingHorizontal: 12 }]}><G n="view" size={18} /><T m lh={22}>What car info I can see</T></View></Press>
        </Scroller>
      </AView>
      <AView pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: top + 104 }, shade]}>
        <LinearGradient colors={[C.bg, C.bg, C.clear]} locations={[0, 0.86, 1]} style={{ flex: 1 }} />
      </AView>
      {/* on Preferences the close button steps left to make room for the pencil */}
      <AView key={tab === 1 ? "left" : "right"} style={[{ position: "absolute", top: top + 8 }, tab === 1 ? { left: 16 } : { right: 16 }, x]}>
        <Press label="Close my car" scale={0.92} onPress={onClose}><View style={z.round}><G n="close" size={20} /></View></Press>
      </AView>
      {tab === 1 && (
        <AView entering={FadeIn.duration(180)} style={[{ position: "absolute", right: 16, top: top + 8 }, x]}>
          <Press label="Edit car" onPress={() => store.push({ k: "edit", id: car.id })}><View style={z.round}><G n="edit" size={18} /></View></Press>
        </AView>
      )}
    </View>
  );
}

const Two = ({ v }: { v: [string, string][] }) => <><View style={[u.hair, { marginVertical: 15 }]} /><View style={{ flexDirection: "row" }}>{v.map(([a, b]) => <View key={a} style={{ flex: 1, gap: 2 }}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22}>{b}</T></View>)}</View></>;
function Preferences({ onPapers }: { onPapers: () => void }) {
  const store = useCars(), car = store.car!, city = Math.round(CITY[car.drive] * 100);
  const Card = ({ t, k, children }: { t: string; k: "driving" | "booking"; children: React.ReactNode }) => (
    <Press label={t} scale={0.98} onPress={() => store.push({ k, id: car.id })}><View style={{ backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous", padding: 20 }}><View style={[u.between, { marginBottom: 18 }]}><T s={18} m lh={24}>{t}</T><G n="next" size={18} /></View>{children}</View></Press>
  );
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 16, gap: 10 }}>
      <Card t="Driving profile" k="driving">
        <View style={{ flexDirection: "row", gap: 2, height: 18, borderRadius: 9, overflow: "hidden" }}><View style={{ flex: city, backgroundColor: C.ink }} /><View style={{ flex: 100 - city, backgroundColor: C.edge }} /></View>
        <View style={[u.between, { marginTop: 6 }]}><T s={14} lh={18} c={C.grey}>City {city}%</T><T s={14} lh={18} c={C.grey}>Highway {100 - city}%</T></View>
        <Two v={[["Each month", `${num(store.papers.yearly ? store.papers.yearly / 12 : MONTHLY_MI[car.monthly])} mi`], ["Braking", BRAKING[car.braking]]]} />
      </Card>
      <Card t="Booking profile" k="booking">
        <View style={u.between}>{DAYS.map((d, i) => <View key={i} style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: car.days[i] ? C.ink : C.soft }}><T s={14} m={car.days[i]} lh={18} c={car.days[i] ? C.onInk : C.grey}>{d}</T></View>)}</View>
        <Two v={[["Time", ["Mornings", "Middays", "Afternoons"][car.time] ?? TIMES[0][0]], ["While it’s in", VISIT[car.visit]]]} />
      </Card>
      <PaperCard onSetup={onPapers} />
    </View>
  );
}

// only what's really booked, on the same dates as Home and the Events card
const VISITS: Record<string, { id?: TaskId; when?: string; cost: string }> = {
  "20k service": { when: "Tue, Nov 17 · 9:00 AM", cost: "$480" },
  "Tire rotation": { id: "rotation", cost: "$95" },
  "Brake pads": { id: "brake", cost: "$640" },
};
function Bookings({ a }: { a: Omit<CardActions, "sheet"> }) {
  const store = useCars(), car = store.car!;
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const w = width - 32;
  const visits = useEvents().filter((e) => VISITS[e.t] && !e.done && !e.note).map((e) => {
    const { id, when, cost } = VISITS[e.t], task = store.tasks.find((t) => t.id === id);
    return { t: e.t, when: when ?? task?.when ?? `${mon(e.m)} ${e.d}`, ride: Math.max(0, ["Loaner car", "Wait there", "Ride home"].indexOf(task?.stay ?? "Loaner car")), cost };
  });
  if (!car.full || !visits.length) return (
    <View style={{ marginHorizontal: 16, marginTop: 16, borderRadius: 36, borderCurve: "continuous", backgroundColor: C.surface, overflow: "hidden" }}>
      <MapArt h={168} />
      <View style={{ padding: 20, gap: 8 }}><T s={24} m lh={28}>Nothing booked yet</T><T lh={22} c={C.grey}>Ask me to book a service and it shows up here.</T><View style={{ marginTop: 12 }}><Button h={48} tone="main" label={store.ended ? "See plans" : "Book a service"} onPress={() => (store.ended ? store.push({ k: "plans" }) : a.ask("Book a service"))} /></View></View>
    </View>
  );
  return (
    <View style={{ paddingTop: 16, gap: 18 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 10} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }} scrollEventThrottle={32} onScroll={(e) => setAt(Math.max(0, Math.min(visits.length - 1, Math.round(e.nativeEvent.contentOffset.x / (w + 10)))))}>
        {visits.map((v) => (
          <View key={v.t} style={{ width: w, borderRadius: 36, borderCurve: "continuous", backgroundColor: C.surface, overflow: "hidden" }}>
            <MapArt h={168} name={car.dealer} />
            <View style={{ padding: 20, paddingTop: 16 }}>
              <View style={u.between}><T s={24} m lh={32}>{v.t}</T><View style={{ height: 30, borderRadius: 15, paddingHorizontal: 10, justifyContent: "center", backgroundColor: C.lime }}><T s={14} m lh={18} c={C.onLime}>Confirmed</T></View></View>
              <View style={{ gap: 5, marginTop: 12, marginBottom: 26 }}>
                {([["time", v.when], ["place", `${car.dealer} · ${car.city.split(",")[0]}`], [v.ride ? "waitThere" : "car", `${["Loaner car", "You’ll wait there", "Ride home"][v.ride]} · ${v.cost}`]] as [GlyphName, string][]).map(([ic, t]) => <View key={t} style={[u.row, { gap: 10 }]}><View style={{ width: 16, alignItems: "center" }}><G n={ic} size={ic === "car" ? 14 : 16} /></View><View style={{ flex: 1 }}><T lh={22} numberOfLines={1}>{t}</T></View></View>)}
              </View>
              <View style={{ flexDirection: "row", gap: 10 }}>
                <Button h={48} outer={{ flex: 1 }} label={store.ended ? "See plans" : "Change"} onPress={() => (store.ended ? store.push({ k: "plans" }) : a.ask(`Change my ${v.t.toLowerCase()} booking`))} />
                <Button h={48} outer={{ flex: 1 }} tone="main" label="Directions" onPress={() => store.push({ k: "finder", for: car.id })} />
              </View>
            </View>
          </View>
        ))}
      </ScrollView>
      {visits.length > 1 && <Dots n={visits.length} at={at} />}
    </View>
  );
}

const SEES = [["Battery and range", "Every few minutes"], ["Mileage and trips", "After each drive"], ["Doors and windows", "Only if they’re open"], ["Service history", "When a dealer adds to it"]];
export function SeesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useCars(), car = store.car, insets = useSafeAreaInsets();
  if (!car) return null;
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 12, gap: 14 }}>
        <T s={24} m lh={28}>What car info I can see</T>
        <T lh={22} c={C.grey}>{car.full ? `Your ${car.make} app shares this with me. You can disconnect any time.` : `Only what you’ve typed in. Connect your ${car.make} app and I can see these too.`}</T>
        <View>{SEES.map(([a, b]) => <View key={a} style={[u.row, { height: 60, gap: 14 }]}>{car.full ? <Tick size={32} /> : <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.mute }} />}<View style={{ flex: 1, gap: 2 }}><T m lh={20}>{a}</T><T s={14} lh={18} c={C.grey}>{b}</T></View></View>)}</View>
        <Btn label={car.full ? "Done" : `Connect ${car.make}`} onPress={() => { onClose(); if (!car.full) store.push({ k: "add", link: car.id }); }} />
      </View>
    </Sheet>
  );
}
const z = styled(() => StyleSheet.create({ round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" } }));
