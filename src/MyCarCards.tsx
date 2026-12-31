import { useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, LinearTransition } from "react-native-reanimated";
import Svg from "react-native-svg";
import { AView, Path, View } from "./Box";
import { Art, CarTop, Cell, Gauge, Price, Receipts, Ring, Streets, Tread, Years, type ArtId } from "./Art";
import { Calendar, daysTo, eventOn, inDays, mon, useEvents, useToday } from "./Calendar";
import { CityMap } from "./CityMap";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { num, useCars } from "./store";
import { C, isDark, styled, twin } from "./theme";
import { Btn, T, u } from "./ui";
import { CardLabel, Num, Plus36, Sub } from "./Widgets";

/* My car · Service (Figma 1690:31646, 1863:7398): what I recommend, paperwork, maintenance and history. White cards with
   36 corners and one drawing each; short ones sit in rows you swipe. Also the calendar (1894:8004), the page with nothing
   added (1865:7397), with cards that didn't load (1866:7397), and with the registration about to run out (1690:32847). */

export type SheetId = "brakes" | "cover" | "papers" | "warranties" | "events" | "health" | "records" | "money";
export type CardActions = { sheet: (s: SheetId) => void; ask: (q: string) => void; receipt: () => void; rotate?: () => void };

// ── shared pieces ──
// black for the main action, white with a thin line on a white card, plain white on the grey ground
export function Button({ label, icon, tone = "line", h = 48, onPress, outer, off }: { label: string; icon?: GlyphName; tone?: "main" | "line" | "white" | "soft"; h?: number; onPress?: () => void; outer?: object; off?: boolean }) {
  return <Btn label={label} tone={tone} h={h} onPress={onPress} outer={outer} off={off} icon={icon && <G n={icon} size={h < 46 ? 16 : 18} color={tone === "main" ? C.onInk : C.ink} />} />;
}
function Section({ t, note, btn, icon, onPress, mt = 28 }: { mt?: number; t: string; note?: string; btn?: string; icon?: GlyphName; onPress?: () => void }) {
  return (
    <View style={[u.between, { height: 44, paddingHorizontal: 20, marginBottom: 12, marginTop: mt }]}>
      <View style={[u.row, { gap: 10 }]}><T s={24} m lh={28} style={{ letterSpacing: -0.4 }}>{t}</T>{note && <View style={[u.row, { gap: 6 }]}><T s={14} lh={18} c={C.grey}>{note}</T><G n="info" size={16} /></View>}</View>
      {btn && <Button tone="white" h={44} label={btn} icon={icon} onPress={onPress} />}
    </View>
  );
}
export const Dots = ({ n, at }: { n: number; at: number }) => <View style={[u.row, { alignSelf: "center", gap: 6 }]}>{Array.from({ length: n }, (_, i) => <View key={i} style={{ width: i === at ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? C.ink : twin("#CFCFCF", "#484848") }} />)}</View>;

type M = { icon: GlyphName; t: string; v: string; unit?: string; s?: number; sub?: string; art?: ReactNode; onPress?: () => void; h?: number; top?: number; children?: ReactNode };
// one card: a label, a number, a line under it and a drawing
function Card({ icon, t, v, unit, s, sub, art, onPress, h = 208, top = 50, children }: M) {
  const body = <>{art}<CardLabel icon={icon} t={t} />{!!v && <Num v={v} unit={unit} s={s} top={top} />}{sub && <Sub top={top + 38}>{sub}</Sub>}{children}</>;
  return <View style={[c.card, { height: h }]}>{onPress ? <Press label={t} scale={0.985} onPress={onPress} outer={{ flex: 1 }} style={{ flex: 1 }}>{body}</Press> : body}</View>;
}
const Wide = ({ children }: { children: ReactNode }) => <View style={{ marginHorizontal: 16 }}>{children}</View>;
const SW = 168;
// cards side by side, with the third one peeking in and dots under them
function Swipe({ children, w = SW, pages = Math.max(1, children.length - 1) }: { children: ReactNode[]; w?: number; pages?: number }) {
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        scrollEventThrottle={32} onScroll={(e) => { const max = children.length * (w + 12) + 20 - width; setAt(Math.max(0, Math.min(pages - 1, Math.round((e.nativeEvent.contentOffset.x / Math.max(1, max)) * (pages - 1))))); }}>
        {children.map((x, i) => <View key={i} style={{ width: w }}>{x}</View>)}
      </ScrollView>
      <Dots n={pages} at={at} />
    </View>
  );
}
const Row = ({ children }: { children: ReactNode[] }) => <View style={{ flexDirection: "row", gap: 12, marginHorizontal: 16 }}>{children.map((x, i) => <View key={i} style={{ flex: 1 }}>{x}</View>)}</View>;
const Gap = () => <View style={{ height: 12 }} />;

export const SPENT = [["J"], ["F"], ["M", 685], ["A"], ["M"], ["J"], ["J"], ["A"], ["S", 924], ["O"], ["N"], ["D"]] as [string, number?][];
export function Months({ h = 70, empty }: { h?: number; empty?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
      {SPENT.map(([m, v], i) => (
        <View key={i} style={{ flex: 1, alignItems: "center" }}>
          {v && !empty ? <View style={{ width: 44, alignItems: "center" }}><T s={12} m lh={16}>${v}</T></View> : null}
          <View style={{ width: 16, height: v && !empty ? (v / 924) * h : 4, borderRadius: 3, marginTop: 6, backgroundColor: v && !empty ? C.ink : twin("#DADADA", "#484848") }} />
          <T s={14} lh={18} c={C.grey} style={{ marginTop: 6 }}>{m}</T>
        </View>
      ))}
    </View>
  );
}
// a quiet drawing of the streets around the shop
export function MapArt({ h, name }: { h: number; name?: string }) {
  return (
    <View pointerEvents="none" style={{ height: h, overflow: "hidden", backgroundColor: twin("#EFEFED", "#292929"), alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", left: -240, top: h / 2 - 440, width: 800, height: 1000 }}><CityMap /></View>
      {name ? <View style={[u.row, { height: 42, borderRadius: 21, gap: 8, paddingHorizontal: 14, backgroundColor: C.ink }]}><G n="place" size={16} color={C.onInkLime} /><T m lh={22} c={C.onInk}>{name}</T></View>
        : <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n="place" size={14} color={C.onInkLime} /></View>}
    </View>
  );
}
export const RECORDS: [GlyphName, string, string][] = [["service", "Brake fluid flush +2", "Riverside Porsche · Sep 22"], ["tires", "Tire replaced", "Discount Tire · Sep 3"], ["idCard", "Registration renewed", "Virginia DMV · Mar 31"]];


// ── Events: what has a date on a line you swipe along or a calendar, and what goes by miles under it ──
type Stop = { t: string; sub: string; k: "done" | "now" | "next" | "later" };
const STEP = 118;
function Timeline({ stops }: { stops: Stop[] }) {
  const w = 22 + STEP * stops.length, now = stops.findIndex((x) => x.k === "now") * STEP + 16;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ height: 120 }}>
      <View style={{ width: w, height: 120 }}>
        <View style={{ position: "absolute", left: 0, top: 30, width: w, height: 4, backgroundColor: twin("#E0E0E0", "#3B3B3B") }} /><View style={{ position: "absolute", left: 0, top: 30, width: now + 36, height: 4, backgroundColor: C.ink }} />
        {stops.map((x, i) => (
          <View key={x.t + i} style={{ position: "absolute", left: 16 + STEP * i, top: 0, width: STEP - 6 }}>
            <View style={{ height: 63 }}>{x.k !== "now" && <View style={{ marginTop: 25, width: 14, height: 14, borderRadius: 7, backgroundColor: { done: C.ink, next: C.lime, later: C.surface }[x.k], borderWidth: x.k === "next" ? 2 : 3, borderColor: x.k === "next" ? C.radioOn : C.ink }} />}</View>
            <T m lh={22} numberOfLines={1}>{x.t}</T><T s={14} lh={18} c={C.grey} numberOfLines={1} style={{ marginTop: 4 }}>{x.sub}</T>
          </View>
        ))}
        <CarTop style={{ position: "absolute", left: Math.max(16, now - 24.5), top: 19.5 }} />
      </View>
    </ScrollView>
  );
}
// the odometer: six tiles, the last one lime
const Digits = ({ miles }: { miles: number | null }) => {
  const d = miles == null ? "000000" : String(Math.round(miles)).padStart(6, "0"), first = miles == null ? 6 : d.search(/[1-9]/);
  return <View style={{ flexDirection: "row", gap: 6.4 }}>{[...d].map((n, i) => <View key={i} style={{ flex: 1, height: 60, borderRadius: 12, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: i === d.length - 1 ? C.lime : C.ink }}><View style={{ opacity: first >= 0 && i < first ? 0.4 : 1 }}><T s={32} lh={36} c={i === d.length - 1 ? C.onLime : C.onInk}>{n}</T></View></View>)}</View>;
};
// what's due by miles. A visit that's booked has a date, so it moves up to the line
const ROTATE_AT = 19620, BRAKES_AT = 25000;
const milesLeft = (at: number, miles: number | null) => (miles == null ? "Not sure yet" : at > miles ? `${num(at - miles)} mi left` : "Due now");
function Events({ a, fresh }: { a: CardActions; fresh?: boolean }) {
  const store = useCars(), car = store.car!, all = useEvents(), next = all.find((e) => e.main && !e.done && !e.joins)!, today = useToday();
  const [cal, setCal] = useState(false), [pick, setPick] = useState<number[] | null>(null); // no day picked yet: it shows what's next
  const [y, m, day] = pick ?? (fresh ? [today.y, today.m, 0] : [next.y, next.m, next.d]), hit = fresh ? undefined : eventOn(all, y, m, day);
  const miles = () => store.push({ k: "driving", id: car.id });
  const main = all.filter((e) => e.main), past = main.filter((e) => e.done).slice(-1), at = (e: { m: number; d: number }) => `${mon(e.m)} ${e.d}`, now: Stop = { t: "Now", sub: at(today), k: "now" };
  const stops: Stop[] = fresh ? [now, { t: "Service", sub: "Not booked", k: "later" }, { t: "Registration", sub: "Not added", k: "later" }, { t: "Insurance", sub: "Not added", k: "later" }]
    : [...past.map((e): Stop => ({ t: e.t, sub: at(e), k: "done" })), now, ...main.filter((e) => !e.done).map((e): Stop => ({ t: e.t, sub: at(e), k: e === next ? "next" : "later" }))];
  const head = fresh ? "No dates yet" : next.t, line = fresh ? "My visits and renewals show up here" : inDays(daysTo(today, next));
  const due = [["Tire rotation", ROTATE_AT], ["Brake check", BRAKES_AT]].filter(([t]) => fresh || t !== "Tire rotation" || !all.some((e) => e.t === t && !e.done)) as [string, number][];
  return (
    <AView layout={LinearTransition.duration(300)} style={[c.card, { marginHorizontal: 16, paddingTop: 64, paddingHorizontal: 12, paddingBottom: 12, gap: 8 }]}>
      <CardLabel icon="calendar" t="Events" top={25} />
      <AView layout={LinearTransition.duration(300)} style={c.part}>
        <T s={14} m lh={18} style={{ marginLeft: 16, marginTop: 16 }}>By date</T>
        {!cal ? (
          <AView key="line" entering={FadeIn.duration(200)} style={{ height: 195 }}>
            <Press label={`${head}, ${line}`} scale={0.99} onPress={fresh ? miles : () => a.sheet(next.sheet)} outer={{ height: 72 }} style={{ height: 72, paddingHorizontal: 16, paddingTop: 6 }}><T s={32} lh={36} numberOfLines={1} adjustsFontSizeToFit style={{ letterSpacing: -0.64 }}>{head}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: 4 }}>{line}</T></Press>
            <Timeline stops={stops} />
          </AView>
        ) : (
          <AView key="cal" entering={FadeIn.duration(200)} style={{ paddingTop: 8, paddingHorizontal: 8, paddingBottom: 15 }}>
            <Calendar events={!fresh} day={day} onDay={(...d) => setPick(d)} onMove={(y, m) => setPick([y, m, 0])} />
            <View style={{ height: 1, backgroundColor: C.rule, marginTop: 10, marginBottom: 15 }} />
            <View style={[u.between, { minHeight: 42, gap: 8 }]}>
              {hit ? <><View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit>{[hit.t, hit.at].filter(Boolean).join(" · ")}</T><T s={14} lh={18} c={C.grey}>{[`${mon(m)} ${day}`, hit.time].filter(Boolean).join(" · ")}</T></View>{hit.src !== hit.at && <View style={{ borderRadius: 99, backgroundColor: C.surface, paddingHorizontal: 8, paddingVertical: 4 }}><T s={12} lh={16} c={C.grey}>{hit.src}</T></View>}</> : <T s={14} lh={18} c={C.grey}>{day ? `Nothing on ${mon(m)} ${day}` : "Pick a day to see what’s on"}</T>}
            </View>
          </AView>
        )}
      </AView>
      <AView layout={LinearTransition.duration(300)} style={[c.part, { padding: 16, paddingBottom: fresh ? 16 : 20 }]}>
        <Press label={car.miles == null ? "Add my mileage" : `${num(car.miles)} miles. Update`} scale={0.99} onPress={miles}><T s={14} m lh={18} style={{ marginBottom: 14 }}>By mileage</T><Digits miles={car.miles} /></Press>
        <View style={{ marginTop: 14, gap: 6 }}>{due.map(([t, n]) => <Press key={t} label={t} scale={0.99} onPress={fresh ? miles : () => a.sheet("events")}><View style={u.between}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{fresh ? "Not sure yet" : milesLeft(n, car.miles)}</T></View></Press>)}</View>
        {fresh && <Button h={44} label="Log last service" onPress={miles} outer={{ marginTop: 16 }} />}
      </AView>
      <View style={{ position: "absolute", right: 12, top: 12, width: 96, height: 44, borderRadius: 14, backgroundColor: C.track, padding: 4, flexDirection: "row" }}>
        {(["list", "calendar"] as const).map((n, i) => <Press key={n} label={i ? "Calendar" : "Timeline"} onPress={() => setCal(!!i)}><View style={{ width: 44, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: cal === !!i ? C.surface : "transparent" }}><G n={n} size={20} color={cal === !!i ? C.ink : C.grey} /></View></Press>)}
      </View>
    </AView>
  );
}

// ── Recommended: one thing to decide on each card. Anything unsafe first, then the newest ──
type Rec = { icon: GlyphName; t: string; v: string; unit?: string; sub: string; top?: number; art: (w: number) => ReactNode; btn: string; go: () => void; tap?: () => void; note?: string };
function Recommended({ list }: { list: Rec[] }) {
  const { width } = useWindowDimensions(), one = list.length === 1, w = width - (one ? 32 : 56);
  if (!list.length) return null;
  const cards = list.map((r) => (
    <View key={r.t}><Card icon={r.icon} t={r.t} v={r.v} unit={r.unit} sub={r.sub} top={r.top ?? 88} h={r.note ? 304 : 256} art={r.art(w)} onPress={r.tap ?? r.go}>
      {r.note && <View style={{ position: "absolute", left: 20, right: 20, top: 184 }}><T s={14} lh={18} c={C.grey}>{r.note}</T></View>}
    </Card><View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Button tone="main" label={r.btn} onPress={r.go} /></View></View>
  ));
  return <><Section t="Recommended" mt={0} />{one ? <Wide>{cards}</Wide> : <Swipe w={w} pages={list.length}>{cards}</Swipe>}</>;
}
// what's covered now, then what the better plan adds
const Cover = ({ w }: { w: number }) => {
  const a = (w - 40) * 0.3137;
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: 122 }}>
      <View style={{ flexDirection: "row", gap: 4 }}><View style={{ width: a, height: 18, backgroundColor: C.ink, borderRadius: 3, borderTopLeftRadius: 9, borderBottomLeftRadius: 9 }} /><View style={{ flex: 1, height: 18, backgroundColor: C.lime, borderWidth: isDark() ? 0 : 1.5, borderColor: C.ink, borderRadius: 3, borderTopRightRadius: 9, borderBottomRightRadius: 9 }} /></View>
      <View style={{ flexDirection: "row", marginTop: 8 }}><View style={{ width: a, flexDirection: "row", justifyContent: "space-between" }}><T s={14} lh={18} c={C.grey}>Now</T><T s={14} lh={18} c={C.grey}>2028</T></View><View style={{ flex: 1, alignItems: "flex-end" }}><T s={14} lh={18} c={C.grey}>2031</T></View></View>
    </View>
  );
};
const Tires = ({ x }: { x: number }) => (
  <View pointerEvents="none" style={{ position: "absolute", left: x, top: 52, width: 96, height: 74 }}>
    <Svg width={96} height={74} style={StyleSheet.absoluteFill}><Path d="M15 18L81 58M81 18L15 58" stroke={twin("#D5D5D5", "#484848")} strokeWidth={2} /></Svg>
    {[[0, 0], [80, 0], [0, 40], [80, 40]].map(([l, t], i) => <View key={i} style={{ position: "absolute", left: l, top: t, width: 16, height: 34, borderRadius: 6, backgroundColor: i === 1 ? C.lime : C.ink, borderWidth: i === 1 ? 2 : 0, borderColor: C.ink }} />)}
  </View>
);
// a message with a button, for anything that needs a tap
const Note = ({ icon, t, big, sub, s = 28, children }: { icon?: GlyphName; t?: string; big: string; sub: string; s?: number; children: ReactNode }) => (
  <View style={[c.card, { marginHorizontal: 16, padding: 20 }]}>
    {icon && <View style={[u.row, { gap: 6, marginBottom: 18 }]}><G n={icon} size={18} /><T s={14} m lh={18}>{t}</T></View>}
    <T s={s} lh={s + 4} style={{ letterSpacing: s * -0.02 }}>{big}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: 4, marginBottom: 16 }}>{sub}</T>{children}
  </View>
);

// ── the page ──
export function ServiceTab({ a }: { a: CardActions }) {
  const store = useCars(), car = store.car!;
  const { width } = useWindowDimensions();
  if (!car.full) return <EmptyTab a={a} />;
  const { ended, failed, due } = store, events = useEvents(), today = useToday(), W = width - 32, H = (W - 12) / 2;
  const plans = () => store.push({ k: "plans" });
  const retry = () => store.setFailed(false);
  const Again = ({ icon, t }: { icon: GlyphName; t: string }) => <Card icon={icon} t={t} v="Didn’t load" s={24} sub="Tap to try again" onPress={retry}><View style={c.fix}><View style={c.fixDot}><G n="rotate" size={18} color={C.onInk} /></View></View></Card>;
  const miles = car.miles ?? 18420, coming = (t: string) => events.find((e) => e.t === t && !e.done && !e.note), visit = coming("20k service");
  const left = daysTo(today, events.find((e) => e.t === "Registration")!), insured = Math.floor(daysTo(today, events.find((e) => e.t === "Insurance")!) / 30.4);
  const brakes: Rec = { icon: "brakes", t: "Front brake pads", v: "3 mm", unit: "of 10 left", sub: "About $640 to replace", art: (w) => <Gauge x={w - 160} y={32} v={0.3} />, tap: () => a.sheet("brakes"), btn: ended ? "See plans" : "Book it", go: ended ? plans : () => a.ask("Find a slot for my brake pads"), note: ended ? "Your free trial has ended. Pick a plan and I’ll book this for you." : undefined };
  const recs: Rec[] = [];
  if (due) recs.push({ icon: "idCard", t: "Registration", v: `${left} days`, unit: "left", sub: "I’ll fill in the DMV form", tap: () => a.sheet("papers"), btn: ended ? "See plans" : "Renew it", go: ended ? plans : () => a.ask("Renew my registration"),
    art: () => <View style={{ position: "absolute", right: 28, top: 28, width: 134, height: 134, alignItems: "center", justifyContent: "center" }}><Svg width={134} height={134} style={StyleSheet.absoluteFill}><Ring cx={67} cy={67} r={66} len={13} from={4} color={C.rule} /><Ring cx={67} cy={67} r={66} len={13} to={4} color={C.ink} sw={2.5} /></Svg><T s={28} lh={32}>31</T><T s={14} lh={18} c={C.grey}>March</T><View style={{ position: "absolute", left: 79, top: -1, width: 16, height: 16, borderRadius: 8, backgroundColor: C.lime, borderWidth: 2, borderColor: C.radioOn }} /></View> });
  if (!ended) recs.push({ icon: "coverage", t: "Better warranty", v: "3 more years", sub: "Best of the 3 plans I compared", top: 50, art: (w) => <Cover w={w} />, btn: "Compare", go: () => a.sheet("cover") });
  if (!coming("Brake pads")) recs.push(brakes);
  // the tap is the OK: it goes on the visit that's already booked
  if (!ended && visit && !coming("Tire rotation")) recs.push({ icon: "tires", t: "Tire rotation", v: "Save a trip", sub: `Do it at my ${mon(visit.m)} ${visit.d} service`, art: (w) => <Tires x={w - 124} />, tap: () => a.sheet("events"), btn: "Add it to the visit",
    go: () => store.setTask("rotation", "done", `Booked for ${mon(visit.m)} ${visit.d}`, { news: `Tire rotation added to ${mon(visit.m)} ${visit.d}`, when: `Tue, ${mon(visit.m)} ${visit.d} · ${visit.time}` }) });
  return (
    <View style={{ paddingTop: 24 }}>
      {failed ? (
        <Note s={24} big="Some of this didn’t load" sub="Everything else is up to date. Check your connection and try again."><Button tone="main" icon="rotate" label="Try all again" onPress={retry} /></Note>
      ) : <Recommended list={recs} />}

      <Section t="Paperwork" btn="Add" icon="add" onPress={a.receipt} mt={failed ? 28 : 24} />
      <Swipe>
        {[
          ...(due && !failed ? [] : [<Card key="r" icon="idCard" t="Registration" v="" art={<Art id="registration" z="square" w={SW} v={left} />} onPress={() => a.sheet("papers")}><View style={{ position: "absolute", left: 0, right: 0, top: 100, alignItems: "center" }}><T s={28} lh={32}>{left}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: -2 }}>days left</T></View></Card>]),
          <Card key="i" icon="insurance" t="Insurance" v={String(insured)} unit="months left" sub="Renews Jun 14" art={<Art id="insurance" z="square" w={SW} v={insured} />} onPress={() => a.sheet("papers")} />,
          ...(failed ? [<Again key="x" icon="coverage" t="Warranties" />] : [
            <Card key="f" icon="coverage" t="Factory warranty" v="Mar 2028" sub="31,580 mi left" art={<Art id="warranty" z="square" w={SW} />} onPress={() => a.sheet("warranties")} />,
            <Card key="b" icon="battery" t="Battery warranty" v="Mar 2032" sub="81,580 mi left" art={<Years w={SW} />} onPress={() => a.sheet("warranties")} />,
          ]),
        ]}
      </Swipe>

      <Section t="Maintenance" note={failed ? undefined : "AI estimate"} btn={failed ? undefined : "Edit"} icon="edit" onPress={() => store.push({ k: "driving", id: car.id })} />
      {failed ? <Note icon="service" t="Events, tires and battery" s={24} big="Couldn’t load maintenance" sub="I’ll show what’s due once this loads."><Button icon="rotate" label="Try again" onPress={retry} /></Note> : (
        <>
          <Events key={car.id} a={a} /><Gap />
          <Wide><Card icon="tires" t="Tire tread" top={128} v="2 years" unit="left" sub="Rear right is new" art={<Tread x={W - 183} y={34} />} onPress={() => a.sheet("health")} /></Wide>
        </>
      )}
      <Gap />
      {failed ? (
        <Row>{[<Odo key="o" miles={miles} w={H} />, <Shop key="s" />]}</Row>
      ) : (
        <Swipe>
          {[
            <Card key="h" icon="battery" t="Battery health" v="96%" sub="Healthy" art={<Cell x={20} y={126} w={129} h={60} pct={0.963} />} onPress={() => a.sheet("health")} />,
            <Card key="r" icon="reminder" t="Recalls" v="None open" s={28} art={<Art id="recalls" z="square" w={SW} />} onPress={() => a.sheet("health")} />,
            <Shop key="s" />,
          ]}
        </Swipe>
      )}

      <Section t="History" btn="Add receipt" icon="add" onPress={a.receipt} />
      <Wide><Card icon="receipt" t="Spent in 2026" v="$1,609" sub="So far this year" art={<Art id="spent" z="large" w={W} />} onPress={() => a.sheet("money")} /></Wide>
      <Gap />
      <Row>
        {[
          failed ? <Again key="r" icon="service" t="Records" /> : <Card key="r" icon="service" t="Records" v="6" unit="saved" sub="Last on Sep 22" art={<Receipts x={22} y={122} h={66} />} onPress={() => a.sheet("records")} />,
          <Card key="v" icon="priceTag" t="Trade-in" v="$82,300" sub="High is $85,700" art={<Price w={H} />} onPress={() => a.sheet("money")} />,
        ]}
      </Row>
    </View>
  );
}
function Odo({ miles, w }: { miles: number; w: number }) { const store = useCars(); return <Card icon="mileage" t="Odometer" v={num(miles)} unit="mi" s={30} sub="Updated Nov 11" art={<Art id="odometer" z="square" w={w} />} onPress={() => store.push({ k: "driving", id: store.car!.id })} />; }
function Shop() {
  const store = useCars(), car = store.car!, [first, ...rest] = car.dealer.split(" ");
  return <Card icon="dealer" t="Service center" v={first} s={28} sub={`${rest.join(" ") || "Shop"}, ${car.city.split(",")[0]}`} art={<Streets style={{ position: "absolute", left: 20, right: 20, top: 122, height: 66, borderRadius: 18 }} />} onPress={() => store.push({ k: "finder", for: car.id })} />;
}

// ── nothing added yet ──
function EmptyTab({ a }: { a: CardActions }) {
  const store = useCars(), car = store.car!;
  const { width } = useWindowDimensions(), W = width - 32, H = (W - 12) / 2;
  const link = () => store.push({ k: "add", link: car.id }), edit = () => store.push({ k: "edit", id: car.id });
  // four years is my guess, so it says so, and it's left out once that has passed
  const ends = Number(car.year) + 4, factory = ends > useToday().y ? `Mar ${ends}` : null, known = !!(car.vin || car.plate);
  const None = ({ icon, t, v = "Not added", sub, id, w, go, art }: { icon: GlyphName; t: string; v?: string; sub: string; id?: ArtId; w: number; go: () => void; art?: ReactNode }) => (
    <Card icon={icon} t={t} v={v} s={28} sub={sub} onPress={go} art={art ?? <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 60, height: 208 }}><Art id={id!} z="square" w={w} empty /></View>}><View style={c.fix}><View style={c.fixDot}><Plus36 size={36} /></View></View></Card>
  );
  const recs: Rec[] = [
    { icon: "service", t: "Receipts", v: "Add a receipt", sub: "I’ll fill in what I can", art: (w) => <Receipts x={w - 112} y={54} h={66} />, btn: "Upload a receipt", go: a.receipt },
    { icon: "idCard", t: "Registration", v: "Not added", sub: "I’ll remind you in time", art: (w) => <><Svg pointerEvents="none" width={102} height={102} style={{ position: "absolute", left: w - 124, top: 50 }}><Ring cx={51} cy={51} r={50} len={7} n={44} color={C.rule} sw={2.8} /></Svg><View pointerEvents="none" style={{ position: "absolute", left: w - 88, top: 86 }}><G n="idCard" size={29} /></View></>, btn: "Add registration", go: a.receipt },
    ...(factory ? [{ icon: "coverage", t: "Factory warranty", v: factory, sub: "I estimated this date", art: (w) => <View pointerEvents="none" style={{ position: "absolute", left: w - 148, top: 91, width: 128, height: 36, borderRadius: 18, backgroundColor: C.track, padding: 7 }}><View style={{ width: 79, height: 22, borderRadius: 11, backgroundColor: C.ink }}><View style={{ position: "absolute", right: 6, top: 6, width: 10, height: 10, borderRadius: 5, backgroundColor: C.lime }} /></View></View>, btn: "Check the date", go: a.receipt } satisfies Rec] : []),
  ];
  return (
    <View style={{ paddingTop: 24 }}>
      <Recommended list={recs} />
      <Section t="Paperwork" mt={24} />
      <Swipe>
        {[
          <None key="r" icon="idCard" t="Registration" sub="Upload a photo" id="registration" w={SW} go={a.receipt} />,
          <None key="i" icon="insurance" t="Insurance" sub="Upload your card" id="insurance" w={SW} go={a.receipt} />,
          factory ? <Card key="w" icon="coverage" t="Factory warranty" v={factory} sub="My estimate" art={<Art id="warranty" z="square" w={SW} />} onPress={a.receipt} /> : <None key="w" icon="coverage" t="Factory warranty" sub="Upload the proof" id="warranty" w={SW} go={a.receipt} />,
        ]}
      </Swipe>
      <Section t="Maintenance" />
      <Events key={car.id} a={a} fresh /><Gap />
      <Wide>
        <Card h={256} icon="tires" t="Tires and battery" v="Not checked" s={28} top={92} sub={`Connect your ${car.make}`} art={<Tread x={W - 163} y={34} empty />}><View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Button icon="plug" label={`Connect ${car.make}`} onPress={link} /></View></Card>
      </Wide>
      <Gap />
      <Row>{[
        known ? <Card key="c" icon="reminder" t="Recalls" v="None open" s={28} art={<Art id="recalls" z="square" w={H} />} /> : <None key="c" icon="reminder" t="Recalls" v="Not checked" sub="Add my plate or VIN" id="recalls" w={H} go={edit} />,
        <None key="d" icon="dealer" t="Service center" v="Not set" sub="Pick your favorite" w={H} go={() => store.push({ k: "finder", for: car.id })} art={<Streets pin={false} style={{ position: "absolute", left: 20, right: 20, top: 122, height: 66, borderRadius: 18 }} />} />,
      ]}</Row>
      <Section t="History" />
      <Wide><Card icon="receipt" t="Spent in 2026" v="$0" sub="No receipts this year yet" art={<View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: 172, flexDirection: "row", justifyContent: "space-between" }}>{SPENT.map((_, i) => <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: C.track }} />)}</View>} /></Wide>
      <Gap />
      <Row>
        {[
          <None key="r" icon="service" t="Records" v="None yet" sub="Upload a receipt" w={H} go={a.receipt} art={<Receipts x={22} y={122} h={66} empty />} />,
          <None key="v" icon="priceTag" t="Trade-in" v="No price" sub="Add a receipt" w={H} go={a.receipt} art={<Price w={H} empty />} />,
        ]}
      </Row>
    </View>
  );
}

const c = styled(() => StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous", overflow: "hidden" },
  part: { borderRadius: 24, borderCurve: "continuous", backgroundColor: twin("#F5F5F5", C.soft), overflow: "hidden" },
  fix: { position: "absolute", left: 0, right: 0, top: 132, alignItems: "center" },
  fixDot: { width: 44, height: 44, borderRadius: 22, borderWidth: 4, borderColor: C.surface, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
}));
