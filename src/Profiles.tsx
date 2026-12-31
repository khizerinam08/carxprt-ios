import {
  Activity as Pulse, Calendar, Car as CarIcon, ChevronDown, ChevronUp, CircleDot, Coffee, FileText, MapPin, MessageSquare, Pencil, Phone, Plug, TriangleAlert, Upload, type LucideIcon,
} from "./sheetIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, FadeOut, LinearTransition, useAnimatedKeyboard, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View, TextInput } from "./Box";
import { Chev, Grid, Head, Page, TAYCAN, type Draft } from "./AddCarKit";
import { Colors, MODELS, Mix } from "./AddCarList";
import { DriveTiles, MilesSlider, MonthlyGrid } from "./AddCarDetails";
import { G } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { carName } from "./carNames";
import { BRAKING, DAYS, DRIVE, MONTHLY_MI, TIMES, VISIT, fullName, num, useCars, whenText, type Car } from "./store";
import { C, F, twin, styled, isDark } from "./theme";
import { Btn, CarPic, EASE, Odometer, Panel, Pill, Segments, Swap, T, Tick, TopBar, u } from "./ui";

/* What CarXprt knows about you and your car: Activity (Figma 1150:8287), Booking profile (1137:8341, 1137:8502),
   Driving profile (1137:8422) and Edit car (1136:9255) */

const useCar = (id?: number) => { const s = useCars(); return s.cars.find((c) => c.id === id) ?? s.car; };
const Pen = ({ label, onPress, dark }: { label: string; onPress: () => void; dark?: boolean }) => (
  <Press label={label} onPress={onPress}><View style={[s.pen, dark && { backgroundColor: twin("#343434", "#3B3B3B") }]}><Pencil size={14} color={dark ? "#FFF" : C.ink} strokeWidth={2} /></View></Press>
);
// a white card: a small label, the answer, a pencil
function Answer({ label, value, sub, onEdit, children }: { label: string; value?: string; sub?: string; onEdit: () => void; children?: ReactNode }) {
  return (
    <View style={s.card}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
        <View style={{ flex: 1, gap: 4 }}>
          <T s={13} lh={18} c={C.grey}>{label}</T>{value && <T s={18} m lh={24}>{value}</T>}{sub && <T s={13} lh={18} c={C.grey}>{sub}</T>}
        </View>
        <View style={{ marginTop: -6, marginRight: -4 }}><Pen label={`Edit ${label.toLowerCase()}`} onPress={onEdit} /></View>
      </View>
      {children}
    </View>
  );
}
export function Toggle({ on }: { on: boolean }) {
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(on ? 20 : 0, { duration: 200, easing: EASE }) }] }), [on]);
  return <View style={{ width: 52, height: 32, borderRadius: 16, padding: 3, backgroundColor: on ? C.swOn : C.swOff }}><AView style={[{ width: 26, height: 26, borderRadius: 13, backgroundColor: on ? C.swOnKnob : C.swOffKnob }, knob]} /></View>;
}
function EditSheet({ open, onClose, title, children, onSave }: { open: boolean; onClose: () => void; title: string; children: ReactNode; onSave: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: insets.bottom + 10, gap: 16 }}>
        <T s={24} m lh={30}>{title}</T>{children}<Btn label="Save" onPress={onSave} />
      </View>
    </Sheet>
  );
}

// ── Booking profile ──
const LIMITS = [250, 500, 1000, 0]; // 0: always ask
const VISIT_ICONS = [CarIcon, Coffee, MapPin];
export function BookingProfile({ id }: { id?: number }) {
  const store = useCars();
  const car = useCar(id);
  const [sheet, setSheet] = useState<"when" | "limit" | null>(null);
  const [days, setDays] = useState(car?.days ?? []);
  const [time, setTime] = useState(car?.time ?? 0);
  const [limit, setLimit] = useState(car?.limit ?? 500);
  if (!car) return null;
  const set = (p: Partial<Car>) => store.update(car.id, p);
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <Head t="Booking profile" sub="I use this for every booking. Change it anytime." />
        <View style={{ gap: 10, marginTop: 22 }}>
          <Answer label="Where" value={car.dealer} sub={car.city} onEdit={() => store.push({ k: "finder", for: car.id })} />
          <Answer label="When" value={whenText(car)} onEdit={() => { setDays(car.days); setTime(car.time); setSheet("when"); }}>
            <View style={[u.between, { marginTop: 4 }]}>
              {DAYS.map((d, i) => <View key={i} style={[s.day, { backgroundColor: car.days[i] ? C.ink : C.soft }]}><T s={14} m={car.days[i]} c={car.days[i] ? C.onInk : C.grey}>{d}</T></View>)}
            </View>
          </Answer>
          <Answer label="While it’s in the shop" onEdit={() => set({ visit: (car.visit + 1) % 3 })}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              {VISIT.map((t, i) => {
                const Icon = VISIT_ICONS[i];
                return (
                  <Press key={t} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => set({ visit: i })}>
                    <View style={{ height: 84, borderRadius: 16, backgroundColor: car.visit === i ? C.ink : C.soft, alignItems: "center", justifyContent: "center", gap: 8 }}><Icon size={24} color={car.visit === i ? C.onInk : C.ink} strokeWidth={1.75} /><T s={14} m lh={18} c={car.visit === i ? C.onInk : C.ink}>{t}</T></View>
                  </Press>
                );
              })}
            </View>
          </Answer>
          <Answer label="Ask me first" value={car.limit ? `When it costs over $${num(car.limit)}` : "Every time"} sub={car.limit ? "Under that, I’ll just book it" : "I won’t book anything on my own"} onEdit={() => { setLimit(car.limit); setSheet("limit"); }} />
          <AView layout={LinearTransition.duration(280)} style={[s.card, { gap: 12, overflow: "hidden" }]}>
            <Press scale={0.99} label="Book for me" onPress={() => set({ auto: !car.auto })}>
              <View style={{ flexDirection: "row", alignItems: "center" }}><View style={{ flex: 1, gap: 4 }}><T s={18} m lh={24}>Book for me</T><Swap k={String(car.auto)}><T s={14} lh={18} c={C.grey}>{car.auto ? "You get 20 seconds to stop me" : "I’ll ask before I book anything"}</T></Swap></View><Toggle on={car.auto} /></View>
            </Press>
            {car.auto && <AView entering={FadeIn.duration(240)} exiting={FadeOut.duration(160)} style={{ gap: 12 }}>
              <T s={14} lh={18} c={C.grey}>How many days ahead I can book</T>
              <View style={{ flexDirection: "row", gap: 8 }}>{[7, 14, 21, 30].map((n) => <Press key={n} outer={{ flex: 1 }} label={`${n} days ahead`} onPress={() => set({ ahead: n })}><View style={{ height: 48, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: car.ahead === n ? C.ink : C.soft }}><T s={14} m lh={18} c={car.ahead === n ? C.onInk : C.ink}>{n}</T></View></Press>)}</View>
            </AView>}
          </AView>
        </View>
      </Page>
      <TopBar onBack={store.pop} />
      <EditSheet open={sheet === "when"} onClose={() => setSheet(null)} title="When works for you?" onSave={() => { set({ days, time }); setSheet(null); }}>
        <T s={14} c={C.grey}>Days</T>
        <View style={[u.between, { marginTop: -6 }]}>
          {DAYS.map((d, i) => (
            <Press key={i} label={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][i]} onPress={() => setDays((v) => { const n = v.map((x, k) => (k === i ? !x : x)); return n.some(Boolean) ? n : v; })}>
              <View style={[s.day, { width: 44, height: 44, borderRadius: 22, backgroundColor: days[i] ? C.ink : C.soft }]}><T s={15} m={days[i]} c={days[i] ? C.onInk : C.grey}>{d}</T></View>
            </Press>
          ))}
        </View>
        <T s={14} c={C.grey}>Time</T>
        <View style={{ flexDirection: "row", gap: 10, marginTop: -6 }}>
          {TIMES.map(([t, sub], i) => (
            <Press key={t} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => setTime(i)}>
              <View style={{ height: 72, borderRadius: 16, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: time === i ? C.ink : C.soft }}><T s={15} m lh={20} c={time === i ? C.onInk : C.ink}>{t}</T><T s={13} lh={18} c={time === i ? C.onInk : C.grey}>{sub}</T></View>
            </Press>
          ))}
        </View>
        <T s={14} lh={20} c={C.grey}>I’ll only offer times that fit, and that are free in your calendar.</T>
      </EditSheet>
      <EditSheet open={sheet === "limit"} onClose={() => setSheet(null)} title="When should I ask first?" onSave={() => { set({ limit }); setSheet(null); }}>
        <Grid n={2}>
          {LIMITS.map((l) => (
            <Press key={l} scale={0.97} label={l ? `Over $${num(l)}` : "Every time"} onPress={() => setLimit(l)}><View style={{ height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: limit === l ? C.ink : C.soft }}><T m c={limit === l ? C.onInk : C.ink}>{l ? `Over $${num(l)}` : "Every time"}</T></View></Press>
          ))}
        </Grid>
      </EditSheet>
    </View>
  );
}

// ── Driving profile ──
export const CITY = [0.85, 0.2, 0.55]; // how much of it is city driving, for City / Highway / Mixed
export function SplitBar({ drive, h = 16 }: { drive: number; h?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 2, height: h, borderRadius: h / 2, overflow: "hidden" }}>
      <View style={{ flex: CITY[drive], backgroundColor: C.lime }} /><View style={{ flex: 1 - CITY[drive], backgroundColor: C.ink }} />
    </View>
  );
}
export function DrivingProfile({ id }: { id?: number }) {
  const store = useCars();
  const car = useCar(id);
  const [sheet, setSheet] = useState<"miles" | "monthly" | "drive" | null>(null);
  const [v, setV] = useState({ miles: 0, monthly: 1, drive: 2 });
  if (!car) return null;
  const set = (p: Partial<Car>) => store.update(car.id, p);
  const edit = (k: "miles" | "monthly" | "drive") => { setV({ miles: car.miles ?? 18420, monthly: car.monthly, drive: car.drive }); setSheet(k); };
  const save = (k: "miles" | "monthly" | "drive") => { set({ [k]: v[k] }); if (k === "monthly") store.setPapers({ yearly: MONTHLY_MI[v.monthly] * 12 }); setSheet(null); };
  const city = Math.round(CITY[car.drive] * 100);
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <Head t="Driving profile" sub="It helps me work out when service is due." />
        <View style={{ gap: 10, marginTop: 22 }}>
          <View style={[s.card, { backgroundColor: C.inkCard, gap: 8 }]}>
            <View style={[u.between, { marginTop: -6, marginRight: -4 }]}><T s={13} lh={18} c={twin("#BDBDBD", "#B0B0B0")}>Mileage</T><Pen dark label="Edit mileage" onPress={() => edit("miles")} /></View>
            <Odometer miles={car.miles ?? 0} />
          </View>
          <Answer label="Monthly mileage" value={`About ${num(store.papers.yearly ? store.papers.yearly / 12 : MONTHLY_MI[car.monthly])} mi`} sub={car.full ? "142 mi this week" : undefined} onEdit={() => edit("monthly")} />
          <Answer label="Where you drive" value={DRIVE[car.drive]} onEdit={() => edit("drive")}>
            <View style={{ gap: 8, marginTop: 4 }}><SplitBar drive={car.drive} /><View style={u.between}><T s={13} lh={18} c={C.grey}>City {city}%</T><T s={13} lh={18} c={C.grey}>Highway {100 - city}%</T></View></View>
          </Answer>
          <Answer label="Braking" onEdit={() => set({ braking: (car.braking + 1) % 3 })}><Segments bg={C.soft} items={BRAKING} at={car.braking} onPick={(i) => set({ braking: i })} /></Answer>
          <Press scale={0.98} label="Keep this up to date" onPress={car.full ? undefined : () => store.push({ k: "add", link: car.id })}>
            <View style={[s.card, { flexDirection: "row", alignItems: "center", gap: 16 }]}><Plug size={22} color={C.ink} strokeWidth={1.75} /><View style={{ flex: 1, gap: 2 }}><T m lh={20}>Keep this up to date</T><T s={13} lh={18} c={C.grey}>{car.full ? `Your ${car.make} app is connected` : `Connect your ${car.make} app`}</T></View>{car.full ? <Tick /> : <Chev />}</View>
          </Press>
        </View>
      </Page>
      <TopBar onBack={store.pop} />
      <EditSheet open={sheet === "miles"} onClose={() => setSheet(null)} title="How many miles on it?" onSave={() => save("miles")}>
        <View style={{ borderRadius: 24, backgroundColor: C.inkCard, paddingTop: 24, paddingBottom: 22, gap: 18 }}><View style={{ alignItems: "center" }}><Odometer miles={v.miles} big /></View><View style={{ paddingHorizontal: 24 }}><MilesSlider miles={v.miles} onChange={(miles) => setV((x) => ({ ...x, miles }))} /></View></View>
      </EditSheet>
      <EditSheet open={sheet === "monthly"} onClose={() => setSheet(null)} title="Miles a month" onSave={() => save("monthly")}><MonthlyGrid bg={C.soft} at={v.monthly} onPick={(monthly) => setV((x) => ({ ...x, monthly }))} /></EditSheet>
      <EditSheet open={sheet === "drive"} onClose={() => setSheet(null)} title="Where do you mostly drive?" onSave={() => save("drive")}><DriveTiles bg={C.soft} at={v.drive} onPick={(drive) => setV((x) => ({ ...x, drive }))} /></EditSheet>
    </View>
  );
}

// ── Activity ──
const KINDS = ["All", "Bookings", "Calls", "Car checks", "Documents"];
type Did = { Icon: LucideIcon; t: string; sub: string; at: string; kind: number; more?: ReactNode };
const Line = ({ a, b, hot, first }: { a: string; b: string; hot?: boolean; first?: boolean }) => (
  <View style={[u.between, { height: 52, borderTopWidth: first ? 0 : 1, borderColor: C.tray }]}><T s={14} m={!first || hot} lh={18}>{a}</T>{hot ? <View style={{ height: 28, borderRadius: 14, backgroundColor: C.lime, justifyContent: "center", paddingHorizontal: 10 }}><T s={13} m lh={16} c={C.onLime}>{b}</T></View> : <T s={13} lh={18} c={C.grey}>{b}</T>}</View>
);
const LOG: [string, Did[]][] = [
  ["Today", [
    { Icon: MessageSquare, t: "Asked 3 dealers", sub: "Times for your brake service", at: "9:12 AM", kind: 1, more: <><Line first hot a="Riverside Porsche" b="Mon, 8:00 AM" /><Line a="Porsche Old Town" b="Tue, 2:00 PM" /><Line a="Porsche FTL" b="No answer" /></> },
    { Icon: CircleDot, t: "Checked tire pressure", sub: "All four are good", at: "7:40 AM", kind: 3 },
  ]],
  ["Yesterday", [
    { Icon: Calendar, t: "Found a slot for your brake pads", sub: "Not booked yet", at: "4:05 PM", kind: 1, more: <><Line first a="Where" b="Riverside Porsche" /><Line a="Estimate" b="$640" /><Line a="Booking" b="Waiting for your OK" /></> },
    { Icon: Phone, t: "Called Riverside Porsche", sub: "2 min · Recording saved", at: "3:48 PM", kind: 2, more: <T s={14} lh={20} style={{ paddingVertical: 14 }}>They have front pads in stock and can do Wednesday at 9:30. A loaner car is free that day.</T> },
    { Icon: FileText, t: "Saved your insurance card", sub: "Added to Documents", at: "11:20 AM", kind: 4 },
  ]],
  ["Friday", [{ Icon: TriangleAlert, t: "Spotted low brake pads", sub: "Replace them soon", at: "6:15 PM", kind: 3 }]],
];
export function Activity({ onUpload }: { onUpload: () => void }) {
  const store = useCars();
  const [kind, setKind] = useState(0);
  const [open, setOpen] = useState<string | null>("Asked 3 dealers");
  const car = store.car;
  const days = car?.full ? LOG.map(([d, l]) => [d, l.filter((x) => !kind || x.kind === kind)] as const).filter(([, l]) => l.length) : [];
  return (
    <View style={{ flex: 1 }}>
      <Page>
        <Head t="Activity" sub={`Everything I’ve done for your ${car?.name ?? "car"}.`} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 20 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
          {KINDS.map((k, i) => <Pill key={k} label={k} m h={40} bg={C.surface} on={kind === i} onPress={() => setKind(i)} />)}
        </ScrollView>
        {car?.full && (kind === 0 || kind === 4) && (
          <AView entering={FadeIn.duration(180)} style={s.upload}>
            <View style={[u.round, { width: 44, height: 44, borderRadius: 22, backgroundColor: C.soft }]}><Upload size={18} color={C.ink} strokeWidth={2} /></View>
            <View style={{ flex: 1, gap: 2 }}><T m lh={20}>Upload the invoice</T><T s={13} lh={18}>From your wheel alignment</T></View>
            <Btn tone="ink" h={44} label="Upload" onPress={onUpload} />
          </AView>
        )}
        {days.map(([d, list]) => (
          <View key={d} style={{ marginTop: 22, gap: 12 }}>
            <T s={18} m lh={24}>{d}</T>
            <Panel style={{ paddingLeft: 16, paddingRight: 16, paddingVertical: 2 }}>
              {list.map((x, i) => {
                const on = open === x.t;
                return (
                  <Press key={x.t} scale={x.more ? 0.99 : 1} label={x.t} onPress={x.more ? () => setOpen(on ? null : x.t) : undefined}>
                    <View style={{ flexDirection: "row", gap: 12 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 20, marginTop: 14, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><x.Icon size={18} color={C.ink} strokeWidth={2} /></View>
                      <View style={{ flex: 1, paddingTop: 14, paddingBottom: 14, borderTopWidth: i ? 1 : 0, borderColor: C.hair }}>
                        <View style={u.between}><T s={15} m lh={20}>{x.t}</T><T s={13} lh={18} c={C.grey}>{x.at}</T></View>
                        <View style={[u.between, { marginTop: 1 }]}><T s={13} lh={18} c={C.grey}>{x.sub}</T>{x.more && (on ? <ChevronUp size={16} color={C.ink} strokeWidth={2} /> : <ChevronDown size={16} color={C.ink} strokeWidth={2} />)}</View>
                        {on && x.more && <AView entering={FadeIn.duration(200)} style={{ marginTop: 12, borderRadius: 16, backgroundColor: C.soft, paddingHorizontal: 14 }}>{x.more}</AView>}
                      </View>
                    </View>
                  </Press>
                );
              })}
            </Panel>
          </View>
        ))}
        {!days.length && (
          <View style={{ alignItems: "center", gap: 8, marginTop: 90 }}>
            <Pulse size={28} color={C.mute} strokeWidth={1.75} /><T s={18} m center>Nothing here yet</T><T s={15} lh={20} c={C.grey} center style={{ maxWidth: 260 }}>Ask me to book a service, call a dealer or compare quotes.</T>
          </View>
        )}
      </Page>
      <TopBar onBack={store.pop} />
    </View>
  );
}

// ── Edit car ──
type Row = "photo" | "name" | "car" | "vin" | "color" | "mix" | "plate" | "miles" | "sure";
const VIN = "WP0AC2Y15RSA0"; // the sample VIN, up to its last four
export function EditCar({ id }: { id: number }) {
  const store = useCars();
  const { width } = useWindowDimensions();
  const car = store.cars.find((c) => c.id === id);
  const [d0, setD] = useState<Car | undefined>(car);
  const d = d0 && { ...d0, name: carName(d0, store.cars) }; // follows what you change here
  const [vin, setVin] = useState(car?.vin ? VIN + car.vin : "");
  const [sheet, setSheetTo] = useState<Row | null>(null); // the sheet for one row
  const last = useRef<Row | null>(null), run = useRef(0); // it keeps its content while it slides away, and starts afresh each time
  const setSheet = (k: Row | null) => { if (k) { last.current = k; run.current++; } setSheetTo(k); };
  if (!car || !d) return null;
  const set = (p: Partial<Car>) => setD((v) => (v ? { ...v, ...p } : v));
  const save = () => { store.update(id, { ...d, days: car.days, time: car.time, visit: car.visit, limit: car.limit, auto: car.auto, dealer: car.dealer, city: car.city, drive: car.drive, monthly: car.monthly, braking: car.braking, vin: vin.slice(-4) }); store.pop(); };
  const close = () => { Keyboard.dismiss(); setSheet(null); };
  const rows: [Row, string, ReactNode][] = [
    ["name", "Name", d.name], ["car", "Car", fullName(d)], ["vin", "VIN", vin || null],
    ["color", "Color", d.color ? <View style={[u.row, { gap: 8 }]}><View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: d.hex, borderWidth: 1, borderColor: "rgba(0,0,0,0.1)" }} /><T m lh={22}>{d.color}</T></View> : null],
    ["plate", "Plate", d.plate ? `${d.plate} · ${d.state}` : null], ["miles", "Mileage", d.miles == null ? null : `${num(d.miles)} mi`],
  ];
  const draft: Draft = { ...TAYCAN, make: d.make, model: d.model, color: d.color, hex: d.hex };
  const step = { d: draft, set: (p: Partial<Draft>) => set({ ...(p.color != null && { color: p.color }), ...(p.hex != null && { hex: p.hex }) }), go: () => setSheet("mix"), swap: () => {}, back: () => setSheet("color"), next: () => {}, vin: false, setVin: () => {} };
  const W = width - 40, taycan = d.make === "Porsche" && d.model === "Taycan";
  return (
    <View style={{ flex: 1 }}>
      <Page foot={<View><Press label="Remove this car" onPress={() => setSheet("sure")} outer={{ alignSelf: "center" }}><View style={{ height: 34, justifyContent: "center", paddingHorizontal: 20 }}><T m lh={22} c={twin("#C4373C", "#FF5A52")}>Remove this car</T></View></Press><Btn label="Save changes" onPress={save} /></View>}>
        <Panel style={{ height: 159, marginTop: 4, alignItems: "center", paddingTop: 4, overflow: "hidden" }}>
          <CarPic hex={d.hex} img={d.img ?? "cover"} w={Math.min(d.img === "highlander" ? 200 : 240, W - 40)} />
          <View style={{ position: "absolute", bottom: 12 }}><Press label="Change photo" onPress={() => setSheet("photo")}><View style={[u.pill, { height: 36, gap: 8, backgroundColor: C.ink }]}><G n="camera" size={16} color={C.onInk} /><T s={14} m lh={18} c={C.onInk}>Change photo</T></View></Press></View>
        </Panel>
        <Panel style={{ marginTop: 10, paddingHorizontal: 18 }}>
          {rows.map(([k, l, v], i) => (
            <Press key={k} scale={0.99} label={`Edit ${l.toLowerCase()}`} onPress={() => setSheet(k)}>
              <View style={{ height: 60, flexDirection: "row", alignItems: "center", borderTopWidth: i ? 1 : 0, borderColor: C.hair }}>
                <View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey}>{l}</T>{v == null ? <T m lh={22} c={C.mute}>Add {l === "VIN" ? "the VIN" : l.toLowerCase()}</T> : typeof v === "string" ? <T m lh={22} numberOfLines={1}>{v}</T> : v}</View>
                <G n="edit" size={16} />
              </View>
            </Press>
          ))}
        </Panel>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          {([["calendar", "Booking profile", "booking"], ["driving", "Driving profile", "driving"]] as const).map(([icon, t, k]) => (
            <Press key={k} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => store.push({ k, id })}>
              <View style={{ height: 56, borderRadius: 16, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14 }}><G n={icon} size={16} /><View style={{ flex: 1 }}><T s={14} m lh={18} numberOfLines={1}>{t}</T></View><G n="next" size={14} /></View>
            </Press>
          ))}
        </View>
      </Page>
      <TopBar onBack={store.pop} title="Edit car" />
      <Sheet open={!!sheet} onClose={close}>
        <Ask key={run.current} what={last.current} d={d} vin={vin} set={set} setVin={setVin} close={close} onRemove={() => { store.pop(); store.remove(id); }} taycan={taycan}
          color={last.current === "mix" ? <Mix {...step} /> : <Colors {...step} cta="Done" onDone={close} />} />
      </Sheet>
    </View>
  );
}

// one question per sheet; Done keeps the answer, closing it any other way doesn't
function Ask({ what, d, vin: vin0, set, setVin, close, onRemove, taycan, color }: { what: Row | null; d: Car; vin: string; set: (p: Partial<Car>) => void; setVin: (v: string) => void; close: () => void; onRemove: () => void; taycan: boolean; color: ReactNode }) {
  const insets = useSafeAreaInsets();
  const kb = useAnimatedKeyboard(), base = Math.max(20, insets.bottom + 8);
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(base, kb.height.value + 16) }));
  const [v, setV] = useState(what === "name" ? d.name : what === "plate" ? d.plate : vin0);
  const [p, setP] = useState({ year: d.year, make: d.make, model: d.model, trim: d.trim, state: d.state });
  const [miles, setMiles] = useState(d.miles ?? 18420);
  const [img, setImg] = useState(d.img);
  const [open, setOpen] = useState<"year" | "make" | "model" | null>(null);
  const [reading, setReading] = useState(false);
  useEffect(() => { if (!reading) return; const t = setTimeout(() => { setV(VIN + "4821"); setReading(false); }, 1400); return () => clearTimeout(t); }, [reading]);
  const done = (q?: Partial<Car>) => { if (q) set(q); close(); };
  const body = (title: string, sub: string | null, kids: ReactNode, foot: ReactNode) => <View style={{ gap: 16 }}><View style={{ gap: 6 }}><T s={24} m lh={30}>{title}</T>{sub && <T lh={22} c={C.grey}>{sub}</T>}</View>{kids}{foot}</View>;
  const note = (t: string) => <T s={14} lh={18} c={C.grey}>{t}</T>;
  const input = (label: string, max: number, end?: ReactNode) => (
    <View style={[u.row, { height: 64, borderRadius: 16, borderWidth: 2, borderColor: C.ink, backgroundColor: twin("transparent", C.soft), paddingHorizontal: 14 }]}>
      <View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey}>{label}</T><TextInput autoFocus value={v} onChangeText={(t) => setV(label === "VIN" ? t.replace(/[^0-9a-z]/gi, "").toUpperCase() : t)} maxLength={max} autoCorrect={false} autoCapitalize={label === "VIN" ? "characters" : "words"} accessibilityLabel={label} returnKeyType="done" selectionColor={C.ink} style={{ ...F.medium, fontSize: 16, height: 26, padding: 0, color: C.ink }} /></View>{end}
    </View>
  );
  const content = () => {
    switch (what) {
      case "photo": return body("Change the photo", "It shows on Home and in your car list.", <>
        {img !== d.img && <View style={{ alignItems: "center", borderRadius: 16, backgroundColor: C.soft, paddingVertical: 10 }}><CarPic img={img} hex={d.hex} w={210} /></View>}
        <View style={{ borderRadius: 16, backgroundColor: C.soft, paddingHorizontal: 16 }}>{([["photo", "Choose from photos"], ["camera", "Take a photo"]] as const).map(([icon, t], i) => <Press key={t} scale={0.98} label={t} onPress={() => { if (taycan) setImg(img === "garage" ? "taycan" : "garage"); }}><View style={[u.row, { height: 60, gap: 12, borderTopWidth: i, borderColor: twin("#E4E4E4", "#3B3B3B") }]}><G n={icon} size={20} /><T m lh={22} style={{ flex: 1 }}>{t}</T><G n="next" size={16} /></View></Press>)}</View></>,
        <Btn label="Keep this photo" onPress={() => done({ img })} />);
      case "name": return body("What do you call it?", null, <>{input("Name", 24)}{note("This is the name I use in the chat and on Home.")}</>, <Btn label="Done" onPress={() => done(v.trim() === d.name ? undefined : { own: v.trim() })} />);
      case "car": {
        const opts = open === "year" ? ["2026", "2025", "2024", "2023", "2022", "2021", "2020", "2019"] : open === "make" ? Object.keys(MODELS) : open === "model" ? MODELS[p.make] ?? [p.model] : null;
        const trims = p.model === "Taycan" ? ["Taycan", "4S", "GTS", "Turbo", "Turbo S", "Not sure"] : ["Base", "Sport", "Limited", "Not sure"];
        return body("Which car is it?", "Change the year, make, model or trim.", <>
          <View style={{ flexDirection: "row", gap: 8 }}>{(["year", "make", "model"] as const).map((k) => <Pill key={k} label={p[k]} m h={40} on={open === k} end={<G n={"open"} size={14} color={open === k ? C.onInk : C.ink} />} onPress={() => setOpen(open === k ? null : k)} />)}</View>
          <Grid n={2} gap={8}>{(opts ?? trims).slice(0, 8).map((t) => {
            const val = /^(Taycan|Base|Not sure)$/.test(t) && !opts ? "" : t, on = opts ? p[open!] === t : t !== "Not sure" && val === p.trim;
            return <Press key={t} scale={0.97} label={t} onPress={() => { if (!opts) setP({ ...p, trim: val }); else { setP({ ...p, [open!]: t, ...(open === "make" && { model: (MODELS[t] ?? [t])[0], trim: "" }), ...(open === "model" && { trim: "" }) }); setOpen(null); } }}><View style={{ height: 56, borderRadius: 16, justifyContent: "center", paddingHorizontal: 16, backgroundColor: on ? C.ink : C.soft }}><T m lh={22} c={on ? C.onInk : C.ink} numberOfLines={1}>{t}</T></View></Press>;
          })}</Grid>
          {note("If you change the car, I’ll ask for its VIN next.")}</>,
          <Btn label="Done" onPress={() => { const other = p.make !== d.make || p.model !== d.model; done({ ...p, ...(other && { img: p.model === "Taycan" ? "taycan" : p.model === "Highlander" ? "highlander" : null }) }); if (other) setVin(""); }} />);
      }
      case "vin": return body("Change the VIN", null, <>
        {input("VIN", 17, <T s={14} lh={18} c={C.grey}>{v.length} of 17</T>)}
        <Btn tone="line" label={reading ? "Reading the VIN…" : "Scan it with the camera"} onPress={() => { Keyboard.dismiss(); setReading(true); }} />{note("A new VIN updates the year, model and trim too.")}</>,
        <View style={{ opacity: v.length === 17 ? 1 : 0.5 }}><Btn label="Done" onPress={() => { if (v.length === 17) { setVin(v); close(); } }} /></View>);
      case "color": case "mix": return color;
      case "plate": return body("What’s the plate?", null, (
        <View style={{ alignSelf: "center", width: 300, height: 144, borderRadius: 20, borderWidth: 3, borderColor: C.ink, alignItems: "center", justifyContent: "center" }}>
          <Press label="State" onPress={() => { const l = ["Virginia", "Maryland", "DC", "Florida"]; setP({ ...p, state: l[(l.indexOf(p.state) + 1) % 4] }); }}><View style={[u.row, { gap: 4, height: 32 }]}><T s={14} lh={18}>{p.state.toUpperCase()}</T><G n="open" size={14} /></View></Press>
          <TextInput autoFocus value={v} onChangeText={(t) => setV(t.toUpperCase())} maxLength={8} autoCorrect={false} autoCapitalize="characters" accessibilityLabel="Plate" placeholder="ABC 1234" placeholderTextColor={twin("#C9C9C9", "#9A9A9A")} returnKeyType="done" selectionColor={C.ink} style={{ ...F.medium, fontSize: 54, height: 66, width: 288, textAlign: "center", padding: 0, color: C.ink }} />
        </View>), <Btn label="Done" onPress={() => done({ plate: v.trim(), state: p.state })} />);
      case "miles": return body("How many miles on it?", "It tells me when your next service is due.", <View style={{ borderRadius: 24, backgroundColor: twin(C.inkCard, C.soft), paddingVertical: 22, paddingHorizontal: 20, gap: 16 }}><View style={{ alignItems: "center" }}><Odometer miles={miles} /></View><MilesSlider miles={miles} onChange={setMiles} /></View>, <Btn label="Done" onPress={() => done({ miles: Math.round(miles) })} />);
      case "sure": return body(`Remove your ${d.name}?`, "I’ll delete its records, documents and reminders. You can’t undo this.", null, <View style={{ gap: 10 }}><Btn label={`Keep my ${d.name}`} onPress={close} /><Press scale={0.98} label="Yes, remove this car" onPress={onRemove}><View style={[u.btn, { height: 48, borderRadius: 14, backgroundColor: twin(C.soft, "transparent") }, isDark() && u.line]}><T m lh={22} c={twin("#C4373C", "#FF5A52")}>Remove this car</T></View></Press></View>);
      default: return null;
    }
  };
  return <AView style={[{ paddingHorizontal: 20, paddingTop: 18 }, lift]}>{content()}</AView>;
}

const s = styled(() => StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 24, padding: 18, gap: 10 },
  pen: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  day: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  upload: { marginTop: 20, minHeight: 80, borderRadius: 24, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16 },
}));
