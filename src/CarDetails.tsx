import { BlurView } from "expo-blur";
import { AView, View } from "./Box";
import { Activity as Pulse, Car as CarIcon, Clock, Eye, MapPin, X, type LucideIcon } from "./sheetIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, { Easing, Extrapolation, interpolate, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Chev } from "./AddCarKit";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { SplitBar } from "./Profiles";
import { DAYS, MONTHLY_MI, TIMES, VISIT, fullName, num, useCars } from "./store";
import { C, twin, styled, isDark } from "./theme";
import { Btn, CarPic, Round, T, Tick, picRatio, u } from "./ui";

/* Car details (Figma 1008:8287): tap the car at the top of the chat and the page opens out of it to fill the screen.
   The car itself glides from the header to its place here; × folds it all back. It fits one screen, no scrolling. */

export type Rect = { x: number; y: number; w: number; h: number };
const OPEN = { duration: 560, easing: Easing.bezier(0.22, 1, 0.36, 1) }; // long, soft settle; no overshoot
const SHUT = { duration: 380, easing: Easing.bezier(0.4, 0, 0.2, 1) };
const AnimatedBlur = Animated.createAnimatedComponent(BlurView);

const VISITS = [
  { dow: "Wed", day: "10", month: "Dec", title: "Brake pads", time: "9:30 AM · Confirmed", car: 0, price: "$640" },
  { dow: "Mon", day: "15", month: "Dec", title: "Tire rotation", time: "8:00 AM · Not confirmed", car: 1, price: "$95" },
  { dow: "Tue", day: "20", month: "Jan", title: "20k service", time: "9:00 AM · Not confirmed", car: 0, price: "$480" },
];
const RIDE = ["Loaner car", "You’ll wait there", "Ride home"];
const SEES = [["Battery and range", "Every few minutes"], ["Mileage and trips", "After each drive"], ["Doors and windows", "Only if they’re open"], ["Service history", "When a dealer adds to it"]];

// onShown: this page's own car is on screen over the header car, so the header one can hide without a blink
export function CarDetails({ from, onShown, onClosed, onAsk }: { from: Rect | null; onShown: () => void; onClosed: () => void; onAsk: (q: string) => void }) {
  const store = useCars();
  const car = store.car;
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const p = useSharedValue(0);
  const started = useRef(false);
  const [at, setAt] = useState(0);
  const [sees, setSees] = useState(false);
  // start once this car has drawn (or after a beat if that event never comes)
  const start = () => {
    if (started.current) return;
    started.current = true;
    onShown();
    p.value = withTiming(1, OPEN);
  };
  useEffect(() => {
    if (!from) return;
    started.current = false;
    p.value = 0; setAt(0);
    const t = setTimeout(start, 120);
    return () => clearTimeout(t);
  }, [from]);
  const close = (then?: () => void) => { p.value = withTiming(0, SHUT, (done) => { if (done) { scheduleOnRN(onClosed); if (then) scheduleOnRN(then); } }); };

  // the car takes whatever height the rest leaves, up to Figma's 145, so the page always fits
  const top = insets.top + 4, rest = 671, foot = insets.bottom + 16;
  const ratio = picRatio(car?.img ?? "cover");
  const stageH = Math.max(50, Math.min(330 * ratio, H - top - rest - foot));
  const picW = Math.min(330, stageH / ratio), picH = picW * ratio;
  const gap = Math.max(16, Math.min(28, 16 + (H - top - rest - foot - stageH) / 4)); // any room left over is shared out
  const place = { x: (W - picW) / 2, y: top + 62 };
  const r = from ?? { x: 0, y: 0, w: 1, h: 1 };

  // the blur deepens rather than fading in (fading a blur flickers on iOS)
  const blur = useAnimatedProps(() => ({ intensity: 24 * Math.min(1, p.value * 2) }));
  const page = useAnimatedStyle(() => {
    const t = p.value;
    return { left: r.x * (1 - t), top: r.y * (1 - t), width: r.w + (W - r.w) * t, height: r.h + (H - r.h) * t, borderRadius: 24 + 20 * Math.sin(Math.PI * Math.min(1, t)) - 24 * t, opacity: interpolate(t, [0, 0.2], [0, 1], Extrapolation.CLAMP) };
  });
  const body = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0.45, 0.9], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(p.value, [0.45, 1], [18, 0], Extrapolation.CLAMP) }],
  }));
  // the car only moves and scales (no relayout), from the header to its place on the page
  const carStyle = useAnimatedStyle(() => {
    const t = p.value, k = r.w / picW;
    return { transform: [{ translateX: (r.x - place.x) * (1 - t) }, { translateY: (r.y - place.y) * (1 - t) }, { scale: k + (1 - k) * t }] };
  });
  if (!from || !car) return null;
  const list = car.full ? VISITS : [];

  return (
    <View style={StyleSheet.absoluteFill}>
      <AnimatedBlur tint={isDark() ? "dark" : "light"} animatedProps={blur} style={StyleSheet.absoluteFill} />
      <AView style={[{ position: "absolute", backgroundColor: twin("#F3F3F3", "#0C0C0C"), overflow: "hidden" }, page]}>
        {/* laid out at full size from the start, so nothing reflows while the page opens around it */}
        <AView style={[{ width: W, height: H, paddingTop: top }, body]}>
          <View style={{ flexDirection: "row", paddingHorizontal: 16, height: 62 }}>
            <View style={{ flex: 1, paddingLeft: 4 }}><T s={28} m lh={34} numberOfLines={1}>{car.name}</T><T s={14} lh={18} c={C.grey}>{fullName(car)}</T></View>
            <Round Icon={X} label="Close car details" onPress={() => close()} />
          </View>
          <View style={{ height: picH }} />

          <View style={[u.between, { marginTop: gap, paddingHorizontal: 20 }]}><T s={18} m lh={24}>Coming up</T><T s={14} lh={18} c={C.grey}>{list.length ? `${at + 1} of ${list.length}` : ""}</T></View>
          {list.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={328} decelerationRate="fast" style={{ flexGrow: 0, marginTop: 12 }} contentContainerStyle={{ paddingHorizontal: 20, paddingRight: Math.max(20, W - 338), gap: 10 }}
              onScroll={(e) => setAt(Math.max(0, Math.min(list.length - 1, Math.round(e.nativeEvent.contentOffset.x / 328))))} scrollEventThrottle={32}>
              {list.map((v, i) => (
                <View key={v.title} style={s.visit}>
                  <View style={[s.date, { backgroundColor: i ? C.soft : C.lime }]}><T s={14} m lh={18} c={i ? C.ink : C.onLime}>{v.dow}</T><T s={44} m lh={50} c={i ? C.ink : C.onLime}>{v.day}</T><T s={14} m lh={18} c={i ? C.ink : C.onLime}>{v.month}</T></View>
                  <View style={{ flex: 1, paddingVertical: 1 }}>
                    <T s={20} m lh={25}>{v.title}</T>
                    <View style={{ gap: 7, marginTop: 9 }}>
                      {([[Clock, v.time], [MapPin, car.dealer === "Not set yet" ? "Riverside Porsche" : car.dealer], [CarIcon, RIDE[i ? v.car : car.visit]]] as [LucideIcon, string][]).map(([Icon, t]) => <View key={t} style={[u.row, { gap: 8 }]}><Icon size={16} color={C.ink} strokeWidth={1.75} /><View style={{ flex: 1 }}><T s={14} lh={18} numberOfLines={1}>{t}</T></View></View>)}
                    </View>
                    <View style={[u.between, { marginTop: "auto" }]}><T m lh={20}>{v.price}</T><Press label={`Change ${v.title}`} onPress={() => close(() => onAsk(`Change my ${v.title.toLowerCase()} booking`))}><View style={{ borderBottomWidth: 1, borderColor: C.ink }}><T s={14} m lh={18}>Change</T></View></Press></View>
                  </View>
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={[s.visit, { width: W - 40, marginHorizontal: 20, marginTop: 12 }]}>
              <View style={[s.date, { backgroundColor: C.soft }]}><T s={44} m lh={50} c={twin("#B0B0B0", "#9A9A9A")}>––</T></View>
              <View style={{ flex: 1, justifyContent: "center", gap: 4 }}>
                <T s={20} m lh={25}>Nothing booked yet</T><T s={14} lh={18} c={C.grey}>Ask me to book a service and it shows up here.</T>
                <View style={{ marginTop: 10 }}><Btn h={44} label="Book a service" onPress={() => close(() => onAsk("Book a service"))} /></View>
              </View>
            </View>
          )}

          <View style={{ flexDirection: "row", gap: 10, marginTop: gap - 4, marginHorizontal: 20 }}>
            <Profile t="Driving profile" foot={`${num(MONTHLY_MI[car.monthly])} mi a month`} onPress={() => store.push({ k: "driving" })}>
              <SplitBar drive={car.drive} /><View style={[u.between, { marginTop: 5 }]}><T s={12} lh={16} c={C.grey}>City</T><T s={12} lh={16} c={C.grey}>Highway</T></View>
            </Profile>
            <Profile t="Booking profile" foot={`${TIMES[car.time][0]}s · ${VISIT[car.visit]}`.replace("Middays", "Midday")} onPress={() => store.push({ k: "booking" })}>
              <View style={u.between}>{DAYS.map((x, i) => <View key={i} style={{ width: 18, height: 36, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: car.days[i] ? C.lime : C.soft }}><T s={11} m={car.days[i]} lh={14} c={car.days[i] ? C.onLime : C.grey}>{x}</T></View>)}</View>
            </Profile>
          </View>

          <View style={{ height: 120, borderRadius: 24, backgroundColor: C.surface, marginTop: gap - 4, marginHorizontal: 20, paddingHorizontal: 18 }}>
            <Press outer={{ flex: 1 }} scale={0.98} label="Activity" onPress={() => store.push({ k: "activity" })} style={[u.row, { flex: 1, gap: 16 }]}>
              <Pulse size={18} color={C.ink} strokeWidth={2} /><View style={{ flex: 1 }}><T s={15} m lh={20}>{car.full ? "Asked 3 dealers for open times" : "Activity"}</T><T s={13} lh={17} c={C.grey}>{car.full ? "Today, 9:12 AM" : "Nothing yet"}</T></View><Chev />
            </Press>
            <View style={[u.hair, { marginLeft: 34 }]} />
            <Press outer={{ flex: 1 }} scale={0.98} label="What car info I can see" onPress={() => setSees(true)} style={[u.row, { flex: 1, gap: 16 }]}>
              <Eye size={18} color={C.ink} strokeWidth={2} /><View style={{ flex: 1 }}><T s={15} m lh={20}>What car info I can see</T></View><Chev />
            </Press>
          </View>
        </AView>
      </AView>

      {/* the car, gliding from the chat header onto the page */}
      <AView pointerEvents="none" style={[{ position: "absolute", left: place.x, top: place.y, width: picW, height: picH, transformOrigin: "left top" }, carStyle]}>
        <CarPic img={car.img} w={picW} onDisplay={start} />
      </AView>

      <Sheet open={sees} onClose={() => setSees(false)}>
        <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: insets.bottom + 10, gap: 14 }}>
          <T s={24} m lh={30}>What car info I can see</T>
          <T s={15} lh={21} c={C.grey}>{car.full ? `Your ${car.make} app shares this with me. You can disconnect any time.` : `Only what you’ve typed in. Connect your ${car.make} app and I can see these too.`}</T>
          <View>{SEES.map(([a, b]) => <View key={a} style={[u.row, { height: 60, gap: 14 }]}>{car.full ? <Tick size={32} /> : <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.mute }} />}<View style={{ flex: 1, gap: 2 }}><T m lh={20}>{a}</T><T s={13} lh={18} c={C.grey}>{b}</T></View></View>)}</View>
          <Btn label={car.full ? "Done" : `Connect ${car.make}`} onPress={() => { setSees(false); if (!car.full) store.push({ k: "add", link: car.id }); }} />
        </View>
      </Sheet>
    </View>
  );
}
function Profile({ t, foot, children, onPress }: { t: string; foot: string; children: ReactNode; onPress: () => void }) {
  return (
    <Press outer={{ flex: 1 }} scale={0.97} label={t} onPress={onPress}>
      <View style={{ height: 150, borderRadius: 24, backgroundColor: C.surface, padding: 16 }}>
        <View style={u.between}><T s={15} m lh={20}>{t}</T><Chev /></View>
        <View style={{ flex: 1, justifyContent: "center" }}>{children}</View>
        <T s={14} m lh={18} numberOfLines={1} adjustsFontSizeToFit>{foot}</T>
      </View>
    </Press>
  );
}

const s = styled(() => StyleSheet.create({
  visit: { width: 318, height: 176, borderRadius: 24, backgroundColor: C.surface, padding: 16, flexDirection: "row", gap: 16 },
  date: { width: 88, height: 144, borderRadius: 16, alignItems: "center", justifyContent: "center", gap: 2 },
}));
