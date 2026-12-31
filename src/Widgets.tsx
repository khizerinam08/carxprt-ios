import { AView, View } from "./Box";
import { Check, Plus, X, Zap } from "./sheetIcons";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, useWindowDimensions } from "react-native";
import { GestureDetector, ScrollView, usePanGesture } from "react-native-gesture-handler";
import { FadeIn, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { G, type GlyphName } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { daysTo, inDays, mon, useEvents, useNext, useToday, type Event } from "./Calendar";
import { isEv, num, useCars } from "./store";
import { C, F, SPRING, styled, twin } from "./theme";
import { Art, type Span } from "./Art";
import { GlassDot } from "./Glass";
import { Btn, T, u } from "./ui";

/* Home's widgets (Figma 1870:7397): each comes in four sizes, connected or not. Small is half a row, wide is a whole
   one, square is half the width at double height, and large is the full card. They pack into two columns in order. */

export type WidgetId = "nextUp" | "battery" | "range" | "odometer" | "week" | "onIt" | "upcoming" | "lock" | "charging" | "efficiency" | "tires" | "battery12"
  | "recalls" | "registration" | "insurance" | "warranty" | "last" | "spent";
export type Size = "small" | "wide" | "square" | "large";
export type Item = { id: WidgetId; size: Size };
const SIZES: Size[] = ["small", "wide", "square", "large"];

export const CATALOG: { id: WidgetId; name: string; group?: string }[] = [
  { id: "charging", name: "Charging", group: "Energy" }, { id: "efficiency", name: "Efficiency", group: "Driving" },
  { id: "battery12", name: "12V battery", group: "Health" }, { id: "insurance", name: "Insurance", group: "Paperwork" },
  { id: "tires", name: "Tires", group: "Health" }, { id: "recalls", name: "Recalls", group: "Health" },
  { id: "registration", name: "Registration", group: "Paperwork" }, { id: "warranty", name: "Warranty", group: "Paperwork" },
  { id: "last", name: "Last service", group: "Health" }, { id: "spent", name: "Spent", group: "Paperwork" },
  { id: "battery", name: "Battery level", group: "Energy" }, { id: "range", name: "Est. range", group: "Energy" },
  { id: "odometer", name: "Odometer", group: "Driving" }, { id: "week", name: "This week", group: "Driving" },
  { id: "lock", name: "Doors and windows", group: "Health" }, { id: "nextUp", name: "Coming up", group: "Health" },
  { id: "onIt", name: "CarXprt is on it" }, { id: "upcoming", name: "Upcoming" },
];

const L = (s: string) => s.split(" ").map((x) => { const [id, size] = x.split(":"); return { id, size } as Item; });
const FULL = L("nextUp:large onIt:large battery:square week:square odometer:square registration:square lock:large");
const FRESH = FULL;

// the page's widgets and edit state, held by Shell so the Add widgets sheet can reach them. A connected car and one
// that isn't yet each keep their own page.
export function useWidgets(full: boolean) {
  const [pages, setPages] = useState({ full: FULL, fresh: FRESH });
  const [editing, setEditing] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [added, setAdded] = useState<WidgetId | null>(null); // the one that just landed: a lime outline for a moment
  const key = full ? "full" : "fresh";
  const items = pages[key];
  const set = (fn: (o: Item[]) => Item[]) => setPages((p) => ({ ...p, [key]: fn(p[key]) }));
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(null), 2200); return () => clearTimeout(t); }, [added]);
  return {
    items, editing, setEditing, sheet, setSheet, added,
    add: (id: WidgetId) => { set((o) => (o.some((x) => x.id === id) ? o : [...o, { id, size: "square" }])); setAdded(id); },
    remove: (id: WidgetId) => set((o) => o.filter((x) => x.id !== id)),
    move: (id: WidgetId, to: number) => set((o) => { const it = o.find((x) => x.id === id)!; const r = o.filter((x) => x.id !== id); r.splice(to, 0, it); return r; }),
    resize: (id: WidgetId) => set((o) => o.map((x) => (x.id === id ? { ...x, size: SIZES[(SIZES.indexOf(x.size) + 1) % 4] } : x))),
  };
}
export type Widgets = ReturnType<typeof useWidgets>;

const GAP = 16;
const heightOf = (it: Item, full: boolean) => (it.size === "small" || it.size === "wide" ? 96 : it.id === "onIt" && it.size === "large" && full ? 264 : 208);
export type Spot = { x: number; y: number; w: number; h: number };
export function pack(items: Item[], width: number, full: boolean) {
  const half = (width - GAP) / 2, y = [0, 0];
  const at = {} as Record<WidgetId, Spot>;
  for (const it of items) {
    const h = heightOf(it, full);
    if (it.size === "wide" || it.size === "large") { const top = Math.max(...y); at[it.id] = { x: 0, y: top, w: width, h }; y[0] = y[1] = top + h + GAP; }
    else { const c = y[0] <= y[1] ? 0 : 1; at[it.id] = { x: c * (half + GAP), y: y[c], w: half, h }; y[c] += h + GAP; }
  }
  return { at, height: Math.max(0, Math.max(...y) - GAP) };
}

// ── what each one says, filled and empty. The drawing comes from Art ──
export type On = { onIt?: () => void; chat?: () => void; calendar?: () => void; ask?: (q: string) => void; receipt?: () => void };
const LOW: WidgetId[] = ["range", "lock", "efficiency", "tires", "recalls", "registration", "insurance", "last"]; // on the large card these put the number at the bottom, next to a tall drawing

type Words = {
  icon: GlyphName | "flash"; label: string; short?: string; // the label on half-width cards
  v: string; unit?: string; s?: number; sub?: string; subL?: string; // sub on the square card, subL on the large one
  tap?: () => void; art?: { v?: number; dates?: string[]; days?: Span };
  no: { t: string; sub: string; btn: string; wide?: string; go?: () => void; busy?: boolean };
};
// the month a date is in, and which of its days are between today and then
type Day = { y: number; m: number; d: number };
const spanTo = (today: Day, e: Day): Span => ({ y: e.y, m: e.m, from: e.y === today.y && e.m === today.m ? today.d : 1, to: e.d });
function useWords(id: WidgetId, on: On): Words {
  const today = useToday(), up = useNext()[0];
  const { car, push, ended, due } = useCars();
  const soon = useEvents().filter((e) => !e.done && !e.joins).slice(0, 3), day = (e: Event) => `${mon(e.m)} ${e.d}`, first = soon[0], when = first && [day(first), first.time ?? first.note].filter(Boolean).join(" · ");
  const make = car?.make ?? "your car", ev = !car || isEv(car), miles = car?.miles ?? null;
  const connect = () => push(car ? { k: "add", link: car.id } : { k: "add", route: "connect" });
  const driving = () => push(car ? { k: "driving", id: car.id } : { k: "add" });
  const upload = () => (car ? on.receipt?.() : push({ k: "add" }));
  const link = { t: "Not connected", btn: "Connect", wide: `Connect ${make}`, go: connect };
  const mi = miles ?? 18420, next = Math.ceil((mi + 1) / 10000) * 10000;
  switch (id) {
    case "onIt": return { icon: "list", label: "CarXprt is on it", v: "2", unit: "need you", sub: ended ? "3 more paused" : "3 more in progress", tap: on.onIt, no: { t: "Nothing to do yet", sub: "Ask me to book a service", btn: "Ask CarXprt", go: on.chat } };
    case "nextUp": return { icon: "calendar", label: "Coming up", v: up?.t ?? "Nothing yet", s: 28, sub: up && inDays(daysTo(today, up)), tap: up?.note ? () => push({ k: "plans" }) : on.calendar, art: { days: up ? spanTo(today, up) : undefined }, no: { t: "Add your last service", sub: "I’ll work out what’s due next", btn: "Add service", go: driving } };
    case "battery": return { icon: "battery", label: ev ? "Battery" : "Fuel", v: "78%", sub: ev ? "214 mi left" : "9.7 gal left", subL: ev ? "214 mi left · unplugged" : "9.7 gal left", no: { ...link, sub: ev ? "See my charge" : "See my fuel" } };
    case "range": return { icon: "place", label: "Est. range", v: "214", unit: "mi", sub: "10 driving days", subL: "About 10 driving days", no: { ...link, sub: "See how far I can go" } };
    case "odometer": return { icon: "mileage", label: "Odometer", v: num(mi), unit: "mi", sub: `${num(next - mi)} mi to service`, subL: `${num(next - mi)} mi to next service`, no: { t: "No mileage yet", sub: "Type it in, or add a receipt", btn: "Add mileage", go: driving } };
    case "week": return { icon: "trip", label: "This week", v: "142", unit: "mi", no: { ...link, sub: "See my miles each day" } };
    case "upcoming": return { icon: "bookedDate", label: "Upcoming", v: first?.t ?? "Nothing yet", s: 28, sub: when, subL: when && [when, first.time && first.at].filter(Boolean).join(" · "), tap: on.calendar, art: { dates: soon.map(day) }, no: { t: "No events yet", sub: "I’ll only book times you’re free", btn: "Add calendar", wide: "Connect calendar", go: on.calendar } };
    case "lock": return { icon: "lock", label: "Doors and windows", short: "Doors", v: "All locked", subL: "Checked 2 min ago", no: { ...link, sub: "See if I’m locked" } };
    case "charging": return { icon: "flash", label: "Charging", v: "Unplugged", s: 28, sub: "78% · limit 80%", subL: "78% now · limit 80%", no: { ...link, sub: "See when I’ll be charged" } };
    case "efficiency": return { icon: "highway", label: "Efficiency", v: "2.9", unit: "mi/kWh", subL: "This week", no: { ...link, t: "No trips yet", sub: "Starts once I’m connected" } };
    case "tires": return { icon: "tires", label: "Tires", v: "All good", subL: "Pressure, in psi", no: { ...link, sub: "See my tire pressure" } };
    case "battery12": return { icon: "battery", label: "12V battery", v: "12.6", unit: "V", sub: "Tested Nov 4", subL: "Healthy · tested Nov 4", no: { t: "Not tested yet", sub: "Add a report to see it", btn: "Add report", go: upload } };
    case "recalls": return { icon: "reminder", label: "Recalls", v: "None open", s: 28, subL: "Checked Nov 11", no: { t: "Not checked yet", sub: "I’ll look up your VIN", btn: "Check now" } };
    case "registration": { const n = due ? 21 : ended ? 96 : 139; return { icon: "idCard", label: "Registration", v: String(n), unit: "days", subL: "Expires Mar 31", art: { v: n }, no: { t: "No date yet", sub: "I’ll count down to renewal", btn: "Add date", go: upload } }; }
    case "insurance": return { icon: "insurance", label: "Insurance", v: ended ? "5" : "7", unit: "months left", sub: "Renews Jun 14", subL: "Renews Jun 14", art: { v: ended ? 5 : 7 }, no: { t: "Not added yet", sub: "I’ll track the renewal", btn: "Add insurance", go: upload } };
    case "warranty": return { icon: "coverage", label: "Warranty", v: "Mar 2028", s: 30, sub: "31,580 mi left", subL: "31,580 of 50,000 mi left", no: { t: "Not added yet", sub: "I’ll track when it ends", btn: "Add warranty", go: upload } };
    case "last": return { icon: "service", label: "Last service", v: "Brake fluid", s: 28, sub: "Sep 22", subL: "Sep 22 · Riverside Porsche", no: { t: "No records yet", sub: "Start with your latest receipt", btn: "Add receipt", go: upload } };
    case "spent": return { icon: "receipt", label: "Spent", v: "$1,609", sub: "So far in 2026", subL: "So far in 2026", no: { t: "Nothing yet", sub: "Your receipts add up here", btn: "Add receipt", go: upload } };
  }
}

export const Icon18 = ({ n }: { n: GlyphName | "flash" }) => (n === "flash" ? <Zap size={18} color={C.ink} fill={C.ink} /> : <G n={n} size={18} />);
export const CardLabel = ({ icon, t, top = 20 }: { icon: GlyphName | "flash"; t: string; top?: number }) => <View style={[u.row, { position: "absolute", left: 20, right: 12, top, gap: 6 }]}><Icon18 n={icon} /><T s={14} m lh={18} numberOfLines={1} style={{ flexShrink: 1 }}>{t}</T></View>;
export const Num = ({ v, unit, s = 32, top }: { v: string; unit?: string; s?: number; top: number }) => (
  <View style={{ position: "absolute", left: 20, right: 12, top, flexDirection: "row", alignItems: "baseline", gap: 5 }}>
    <T s={s} lh={s + 4} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={{ letterSpacing: s * -0.02, flexShrink: 1 }}>{v}</T>{unit && <T s={14} lh={18} c={C.grey} numberOfLines={1}>{unit}</T>}
  </View>
);
export const Sub = ({ children, top }: { children: string; top: number }) => <View style={{ position: "absolute", left: 20, right: 12, top }}><T s={14} lh={18} c={C.grey} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{children}</T></View>;
export const Plus36 = ({ size = 36 }: { size?: number }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><Plus size={size * 0.5} color={C.onInk} strokeWidth={size > 30 ? 2 : 2.4} /></View>;

const STEPS = ["Booked", "Done", "Invoice", "Filed"];
// the large card asks for one thing at a time; when that's done it moves on to the next
function NeedsYou({ width, on }: { width: number; on: On }) {
  const { ended, push } = useCars();
  const [n, setN] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { if (!busy) return; const t = setTimeout(() => { setBusy(false); if (!n) setN(1); }, 1500); return () => clearTimeout(t); }, [busy]);
  const [title, sub, steps, now, btn] = n
    ? ["Call didn’t go through", "Porsche FTL · brake pads", ["Quotes", "Call", "Booked", "Done"], 1, ended ? "See plans" : busy ? "Calling…" : "Retry the call"] as const
    : ["Upload the invoice", ended ? "Wheel alignment · 3 others paused" : "Wheel alignment", STEPS, 2, busy ? "Uploading…" : "Upload"] as const;
  const x = (i: number) => [34, 134, 235, 336][i] * ((width - 40) / 330) + (i ? 0 : 0);
  return (
    <>
      <CardLabel icon="list" t="Needs you" />
      <Press label="See all tasks" onPress={on.onIt} outer={{ position: "absolute", right: 12, top: 12 }}><View style={{ padding: 8 }}><T s={14} lh={18} c={C.grey}>{n + 1} of 2</T></View></Press>
      <AView key={n} entering={FadeIn.duration(260)} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Num v={title} s={28} top={48} /><Sub top={84}>{sub}</Sub>
        <View style={{ position: "absolute", left: x(0), top: 133, width: x(3) - x(0), height: 4, borderRadius: 2, backgroundColor: C.track }} /><View style={{ position: "absolute", left: x(0), top: 133, width: x(now) - x(0), height: 4, backgroundColor: C.ink }} />
        {steps.map((t, i) => {
          const d = i < now ? 24 : i === now ? 28 : 16;
          return <View key={t} style={{ position: "absolute", left: x(i) - 40, top: 121, width: 80, alignItems: "center" }}><View style={{ height: 28, justifyContent: "center" }}><View style={[{ width: d, height: d, borderRadius: d / 2, alignItems: "center", justifyContent: "center", backgroundColor: i < now ? C.ink : i === now ? C.lime : C.surface }, i >= now && { borderWidth: 2, borderColor: i === now ? C.radioOn : C.ink }]}>{i < now && <Check size={14} color={C.onInk} strokeWidth={2.5} />}</View></View><T s={14} m={i === now} lh={18} c={i === now ? C.ink : C.grey} style={{ marginTop: 8 }}>{t}</T></View>;
        })}
      </AView>
      <View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Btn r={18} label={btn} onPress={() => (n && ended ? push({ k: "plans" }) : setBusy(true))} /></View>
    </>
  );
}

// the large card has a page for each date: the booked visit, then the registration and the insurance
function ComingUp({ w, on }: { w: number; on: On }) {
  const { push } = useCars(), today = useToday(), list = useNext(), [at, setAt] = useState(0);
  const line = (e: Event) => { const day = `${mon(e.m)} ${e.d}`; return e.note ? `${day} · ${e.note}` : [day, e.time].filter(Boolean).join(", "); };
  return (
    <>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={StyleSheet.absoluteFill} scrollEventThrottle={32} onScroll={(e) => setAt(Math.max(0, Math.min(list.length - 1, Math.round(e.nativeEvent.contentOffset.x / w))))}>
        {list.map((e) => (
          <Press key={e.t} label={`${e.t}, ${inDays(daysTo(today, e))}, ${line(e)}`} scale={0.985} onPress={() => (e.note ? push({ k: "plans" }) : on.calendar?.())} outer={{ width: w, height: 208 }} style={{ width: w, height: 208 }}>
            <Art id="nextUp" z="large" w={w} days={spanTo(today, e)} />
            <View style={{ position: "absolute", left: 20, top: 56, width: w - 194 }}>
              <T s={32} lh={36} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ letterSpacing: -0.64 }}>{e.t}</T>
              <T m lh={22} style={{ marginTop: 6 }}>{inDays(daysTo(today, e))}</T><T s={14} lh={18} c={C.grey} numberOfLines={1} style={{ marginTop: 2 }}>{line(e)}</T>
            </View>
          </Press>
        ))}
      </ScrollView>
      <CardLabel icon="calendar" t="Coming up" />
      {list.length > 1 && <View pointerEvents="none" style={{ position: "absolute", left: 20, top: 174, flexDirection: "row", gap: 6 }}>{list.map((e, i) => <View key={e.t} style={{ width: i === at ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? C.ink : twin("#E0E0E0", "#3B3B3B") }} />)}</View>}
    </>
  );
}

export function WidgetBody({ id, size: z, on = {}, preview, w: given }: { id: WidgetId; size: Size; on?: On; preview?: boolean; w?: number }) {
  const { car } = useCars();
  const { width } = useWindowDimensions();
  const [recalls, setRecalls] = useState<"no" | "busy" | "yes">("no"); // Check now looks the VIN up for a moment
  useEffect(() => { if (recalls !== "busy") return; const t = setTimeout(() => setRecalls("yes"), 1500); return () => clearTimeout(t); }, [recalls]);
  const m = useWords(id, on);
  const ok = preview || !!car?.full || (id === "odometer" && car?.miles != null) || (id === "recalls" && recalls === "yes");
  if (id === "recalls") { m.no.go = () => setRecalls("busy"); if (recalls === "busy") { m.no.t = "Checking your VIN"; m.no.btn = "Checking…"; } }
  const full = z === "large" || z === "wide", half = !full, flat = z === "wide" || z === "small";
  const cw = given ?? (full ? width - 32 : (width - 32 - GAP) / 2);
  const label = half ? m.short ?? m.label : m.label, art = z !== "small" && !(z === "wide" && !ok) && <Art id={id} z={z} w={cw} empty={!ok} {...m.art} />;
  let body: ReactNode;
  if (ok && id === "onIt" && z === "large") body = <NeedsYou width={cw} on={on} />;
  else if (ok && id === "nextUp" && z === "large") body = <ComingUp w={cw} on={on} />;
  else if (ok) {
    const low = z === "large" && LOW.includes(id), days = id === "registration" && z === "square";
    body = (
      <>
        {art}<CardLabel icon={m.icon} t={label} top={flat ? 18 : 20} />
        {days ? <View style={{ position: "absolute", left: 0, right: 0, top: 100, alignItems: "center" }}><T s={28} lh={32}>{m.v}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: -2 }}>days left</T></View>
          : <Num v={m.v} unit={m.unit} s={flat ? 24 : z === "square" ? m.s ?? 32 : 32} top={flat ? 46 : low ? 128 : 50} />}
        {z === "square" && m.sub && <Sub top={88}>{m.sub}</Sub>}{z === "large" && m.subL && <Sub top={low ? 168 : 88}>{m.subL}</Sub>}
      </>
    );
    if (m.tap) body = <Press label={m.label} scale={0.985} onPress={m.tap} outer={{ flex: 1 }} style={{ flex: 1 }}>{body}</Press>;
  } else {
    const btn = full ? m.no.wide ?? m.no.btn : m.no.btn;
    body = (
      <Press label={`${m.label}: ${btn}`} scale={0.985} onPress={m.no.go} outer={{ flex: 1 }} style={{ flex: 1 }}>
        {art}<CardLabel icon={m.icon} t={label} top={flat ? 18 : 20} />
        {z === "large" ? (
          <><View style={{ position: "absolute", left: 20, top: 52, right: 20 }}><T s={24} m lh={28}>{m.no.t}</T></View><Sub top={84}>{m.no.sub}</Sub><View style={[u.row, { position: "absolute", left: 20, top: 152, gap: 10 }]}><Plus36 /><T m lh={22}>{btn}</T></View></>
        ) : flat ? <><View style={{ position: "absolute", left: 20, top: 49, right: z === "small" ? 46 : 70 }}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{btn}</T></View><View style={{ position: "absolute", right: z === "wide" ? 20 : 18, top: z === "wide" ? 30 : 47 }}><Plus36 size={z === "wide" ? 36 : 26} /></View></>
          : <><View style={{ position: "absolute", left: 20, top: 162, right: 46 }}><T s={14} m lh={18} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{btn}</T></View><View style={{ position: "absolute", right: 18, top: 158 }}><Plus36 size={26} /></View></>}
      </Press>
    );
  }
  return <View style={[w.card, flat && { borderRadius: 30 }]}>{body}</View>;
}

// ── Add widgets (Figma 1690:17712, 18127): tap Add, or hold a card and drag it up onto the page. It lands at the end ──
const KINDS = ["All", "Health", "Energy", "Driving", "Paperwork"];
const CW = 179;
export function AddWidgetsSheet({ w: ws }: { w: Widgets }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { car } = useCars();
  const [kind, setKind] = useState("All");
  const [page, setPage] = useState(0);
  const [had, setHad] = useState<WidgetId[]>([]); // what was on the page when this opened goes last, so nothing jumps as you add
  useEffect(() => { if (ws.sheet) { setHad(ws.items.map((x) => x.id)); setKind("All"); setPage(0); } }, [ws.sheet]);
  const [held, setHeld] = useState<WidgetId | null>(null);
  const x = useSharedValue(0), y = useSharedValue(0), up = useSharedValue(0);
  const ghost = useAnimatedStyle(() => ({ opacity: Math.min(1, up.value * 3), transform: [{ translateX: x.value - CW / 2 }, { translateY: y.value - 104 }, { rotate: `${2.5 * up.value}deg` }, { scale: 1 + 0.03 * up.value }] }));
  const all = CATALOG.filter((c) => (kind === "All" || c.group === kind) && (c.id !== "charging" || !car || isEv(car)));
  const list = [...all.filter((c) => !had.includes(c.id)), ...all.filter((c) => had.includes(c.id))];
  const sheetH = 440 + insets.bottom;
  return (
    <>
      <Sheet open={ws.sheet} onClose={() => ws.setSheet(false)} bg={C.bg}>
        <View style={{ paddingTop: 14, paddingBottom: insets.bottom + 12, gap: 14 }}>
          <View style={{ paddingHorizontal: 20, gap: 4 }}>
            <View style={u.between}><T s={20} m lh={24}>Add widgets</T>
              <Press label="Close" onPress={() => ws.setSheet(false)}><GlassDot size={36}><X size={16} color={C.ink} strokeWidth={2} /></GlassDot></Press></View>
            <T s={14} lh={18} c={C.grey}>Tap Add, or hold a widget and drag it onto your page</T>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
            {KINDS.map((k) => <Press key={k} label={k} onPress={() => { setKind(k); setPage(0); }}><View style={[w.kind, kind === k && { backgroundColor: C.ink }]}><T s={14} m lh={18} c={kind === k ? C.onInk : C.ink}>{k}</T></View></Press>)}
          </ScrollView>
          <ScrollView key={kind} horizontal showsHorizontalScrollIndicator={false} snapToInterval={CW + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
            onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / (CW + 12)))} scrollEventThrottle={32}>
            {list.map((c) => {
              const on = ws.items.some((i) => i.id === c.id);
              return (
                <View key={c.id} style={{ width: CW, gap: 10 }}>
                  <Grab off={on} dim={held === c.id} x={x} y={y} up={up} onHold={() => setHeld(c.id)} onDrop={(ay) => { if (ay < height - sheetH) ws.add(c.id); setHeld(null); }}>
                    <View pointerEvents="none" style={{ height: 208 }}><WidgetBody id={c.id} size="square" preview w={CW} /></View>
                  </Grab>
                  <Press scale={0.98} label={on ? `${c.name} added` : `Add ${c.name}`} onPress={() => (on ? ws.remove(c.id) : ws.add(c.id))}>
                    <View style={[w.add, on && { backgroundColor: C.surface }]}><T m lh={22} c={on ? C.ink : C.onInk}>{on ? "Added" : "Add"}</T>{on ? <Check size={16} color={C.ink} strokeWidth={2.25} /> : <Plus size={16} color={C.onInk} strokeWidth={2.25} />}</View>
                  </Press>
                </View>
              );
            })}
          </ScrollView>
          <View style={[u.row, { justifyContent: "center", gap: 6 }]}>{list.map((c, i) => <View key={c.id} style={{ width: i === page ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === page ? C.ink : twin("#C8C8C8", "#484848") }} />)}</View>
        </View>
      </Sheet>
      {held && <AView pointerEvents="none" style={[w.ghost, ghost]}><WidgetBody id={held} size="square" preview w={CW} /></AView>}
    </>
  );
}
function Grab({ off, dim, x, y, up, onHold, onDrop, children }: { off: boolean; dim: boolean; x: SharedValue<number>; y: SharedValue<number>; up: SharedValue<number>; onHold: () => void; onDrop: (y: number) => void; children: ReactNode }) {
  const pan = usePanGesture({
    enabled: !off, activateAfterLongPress: 260,
    onActivate: (e) => { "worklet"; x.value = e.absoluteX; y.value = e.absoluteY; up.value = withSpring(1, SPRING); scheduleOnRN(onHold); },
    onUpdate: (e) => { "worklet"; x.value = e.absoluteX; y.value = e.absoluteY; },
    onDeactivate: (e) => { "worklet"; const ay = e.absoluteY; up.value = withTiming(0, { duration: 140 }, () => scheduleOnRN(onDrop, ay)); },
  });
  return <GestureDetector gesture={pan}><View style={{ opacity: dim ? 0.35 : 1 }}>{children}</View></GestureDetector>;
}
export const AddedPill = () => <View style={w.pill}><Text style={{ ...F.medium, fontSize: 14, lineHeight: 18, color: C.onLime }}>Added</Text></View>;

const w = styled(() => StyleSheet.create({
  card: { flex: 1, backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous", overflow: "hidden" },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  kind: { height: 34, borderRadius: 17, backgroundColor: C.surface, paddingHorizontal: 14, justifyContent: "center" },
  add: { height: 44, borderRadius: 22, backgroundColor: C.ink, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  ghost: { position: "absolute", left: 0, top: 0, width: CW, height: 208, shadowColor: "#000", shadowOpacity: 0.22, shadowRadius: 24, shadowOffset: { width: 0, height: 14 } },
  pill: { position: "absolute", right: 12, top: 12, backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 12, paddingVertical: 4 },
}));
