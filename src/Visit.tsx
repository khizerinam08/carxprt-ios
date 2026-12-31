import { useEffect, useRef, useState, type ReactNode } from "react";
import { AView, View } from "./Box";
import { FieldRows, NEARBY, useFields, useKeep, usualOf, usualText } from "./Fields";
import { StyleSheet } from "react-native";
import Animated, { Easing, LinearTransition, withRepeat, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";
import { useAgentCtx } from "./Agent";
import { AskFrame, Plain } from "./Ask";
import { G, type GlyphName } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { useCars } from "./store";
import { C, styled, twin } from "./theme";
import { Btn, Swap, T, u } from "./ui";
import { FLUID, NAMES, STAYS, STOP, USUAL, said, timesFor, type Visit, type useVisits } from "./visits";

/* The cards for a visit: booking problems (2125:11368 to 11788) and automatic booking (2125:11900 to 12766) */
type Api = ReturnType<typeof useVisits>;

// ── the 20 seconds: the ring empties as the number counts down ──
const Arc = Animated.createAnimatedComponent(Circle);
export function Ring({ until, size = 48, onLime }: { until: number; size?: number; onLime?: boolean }) {
  const w = size > 40 ? 4 : 3, r = (size - w) / 2, round = 2 * Math.PI * r;
  const secs = () => Math.min(STOP / 1000, Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  const [n, setN] = useState(secs);
  const left = useSharedValue(1), still = useReducedMotion();
  const ran = useRef(false);
  useEffect(() => {
    // a new time: it fills up again first, then empties
    const go = () => { const ms = Math.max(0, until - Date.now()), again = ran.current; ran.current = true; if (!again) left.value = Math.min(1, ms / STOP); left.value = again ? withSequence(withTiming(1, { duration: 450, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: Math.max(0, ms - 450), easing: Easing.linear })) : withTiming(0, { duration: ms, easing: Easing.linear }); };
    if (!still) go();
    const t = setInterval(() => setN(secs()), 200);
    return () => clearInterval(t);
  }, [until]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: round * (1 - left.value) }));
  return (
    <View accessible accessibilityLabel={n === 1 ? "1 second left" : `${n} seconds left`} style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={onLime ? "rgba(0,0,0,0.16)" : twin("#D0D0D0", "#484848")} strokeWidth={w} fill="none" />
        <Arc animatedProps={arc} cx={size / 2} cy={size / 2} r={r} stroke={onLime ? C.onLime : C.ink} strokeWidth={w} fill="none" strokeDasharray={[round, round]} />
      </Svg>
      <T s={size > 40 ? 16 : 12} m lh={size > 40 ? 22 : 16} c={onLime ? C.onLime : C.ink}>{n}</T>
    </View>
  );
}

const Panel = ({ rows }: { rows: [string, string][] }) => (
  <View style={z.panel}>{rows.map(([k, v], i) => <View key={k} style={[{ paddingVertical: 12, gap: 2 }, i > 0 && z.line]}><T s={14} lh={18} c={C.grey}>{k}</T><Swap k={v}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{v}</T></Swap></View>)}</View>
);
const Two = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", gap: 8 }}>{children}</View>;
const half = { flex: 1 } as const;

// one card's booking, and whether it's been answered
const useCard = (id: number) => { const a = useAgentCtx(); return { a: a.visits, done: a.answered(id), v: a.msgs.find((m) => m.id === id)?.visit ?? { job: "brake", where: "Riverside Porsche", when: FLUID[0], stay: STAYS[0] } as Visit }; };
type P = { id: number };

export function Soon({ id }: P) {
  const { done, v: from } = useCard(id), { script } = useAgentCtx(), { repeats } = useCars();
  // the reminder before it books one that repeats (2125:13558)
  const [v, setV] = useState(from), [open, setOpen] = useState<"where" | "when" | "stay" | null>(null);
  const rows = [["where", "Where", [...new Set([from.where, "Riverside Porsche", "Porsche Tysons"])]], ["when", "When", USUAL], ["stay", "While I’m in", STAYS]] as const;
  return (
    <AskFrame icon={from.job === "rotation" ? "tires" : "service"} t={NAMES[from.job][0]} sub={repeats.find((r) => r.id === from.job)?.often ?? "Every 6 months"}>
      <View style={z.panel}>
        {rows.map(([k, t, items], i) => (
          <View key={k} style={[{ paddingVertical: 12, gap: 12 }, i > 0 && z.line]}>
            <View style={[u.row, { gap: 12 }]}>
              <View style={{ flex: 1, gap: 2 }}><T s={14} lh={18} c={C.grey}>{t}</T><T m lh={22} numberOfLines={1}>{v[k]}</T></View>
              {!done && <Press label={open === k ? `Keep ${t}` : `Change ${t}`} onPress={() => setOpen(open === k ? null : k)}><View style={[z.tile, open === k && { backgroundColor: C.ink }]}><G n={open === k ? "check" : "edit"} size={18} color={open === k ? C.onInk : C.ink} /></View></Press>}
            </View>
            {!done && open === k && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{items.map((x) => <Chip key={x} t={x} on={v[k] === x} onPress={() => setV({ ...v, [k]: x })} />)}</View>}
          </View>
        ))}
      </View>
      {!done && <><Two><Btn outer={half} tone="line" label="Skip it" onPress={() => script.soon(id, "skip", v)} /><Btn outer={half} label="Sounds good" onPress={() => script.soon(id, "fine", v)} /></Two><Plain label="Book it now" onPress={() => script.soon(id, "now", v)} /></>}
    </AskFrame>
  );
}
const Chip = ({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) => <Press label={t} onPress={onPress}><View style={{ height: 44, borderRadius: 14, borderCurve: "continuous", paddingHorizontal: 14, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.ink : C.soft }}><T s={14} m lh={18} c={on ? C.onInk : C.ink} numberOfLines={1}>{t}</T></View></Press>;

// ── when? Three times that fit, and your usual under them ──
export function Slots({ id }: P) {
  const { a, done, v } = useCard(id), { car } = useCars(), keep = useKeep();
  const f = useFields(useState(() => { const u = usualOf(car); return [{ ...u.where, usual: v.where }, { ...u.stay, usual: v.stay }, { ...u.days, usual: v.days ?? u.days.usual }, { ...u.times, usual: v.times ?? u.times.usual }]; })[0], keep);
  const [when, setWhen] = useState(""), [more, setMore] = useState(false), [edit, setEdit] = useState(false);
  const mine: Visit = { ...v, where: f.v.where as string, stay: f.v.stay as string, days: f.v.days as string[], times: f.v.times as string[] };
  const list = timesFor(mine, more ? 6 : 3), key = list.join();
  useEffect(() => { if (when && !list.includes(when)) setWhen(""); }, [key]); // you changed what fits, so that time may be gone
  const shut = () => { if (f.half) return f.setNag(true); f.show(""); setEdit(false); };
  return (
    <AView layout={LinearTransition.duration(280)} style={z.card}>
      <View style={{ gap: 4 }}><T s={18} m lh={24}>When should I book your {NAMES[v.job][1]}?</T><Swap k={String(f.changed) + mine.where}><T s={15} lh={21} c={C.grey}>{f.changed ? `Open times at ${mine.where}, with your changes.` : "These times are open and fit your usual."}</T></Swap></View>
      {!edit && <View style={{ gap: 8 }}>
        {list.map((w) => {
          const on = when === w;
          return <Press key={w} scale={0.98} label={`${w}${on ? ", picked" : ""}`} onPress={done ? undefined : () => setWhen(w)}><View style={[u.between, { height: 54, borderRadius: 16, borderCurve: "continuous", backgroundColor: C.up, paddingHorizontal: 16, borderWidth: 2, borderColor: on ? C.ink : C.up }]}><T m lh={22}>{w}</T>{!done && (on ? <View style={[z.pick, { backgroundColor: C.ink }]}><G n="check" size={14} color={C.onInk} /></View> : <View style={[z.pick, { borderWidth: 1.5, borderColor: C.radio }]} />)}</View></Press>;
        })}
        {!done && !more && <Plain label="More times" onPress={() => setMore(true)} />}
      </View>}
      <AView layout={LinearTransition.duration(240)} style={[z.panel, { paddingVertical: 0 }]}>
        <View style={[u.row, { minHeight: 64, gap: 12 }]}>
          <View style={{ flex: 1, gap: 1, paddingVertical: 10 }}><T s={14} lh={18} c={C.grey}>{!f.changed ? "Using your usual" : f.all ? "Using your usual, updated" : "Changed for this booking"}</T><T s={14} m lh={19}>{usualText(f.v)}</T></View>
          {!done && <Press label={edit ? "Close" : "Edit your usual"} onPress={() => (edit ? shut() : setEdit(true))}><View style={[u.row, { height: 44, gap: 6 }]}>{edit ? <View style={{ transform: [{ rotate: "180deg" }] }}><G n="open" size={17} /></View> : <><G n="edit" size={16} /><T s={14} m lh={18}>Edit</T></>}</View></Press>}
        </View>
        {edit && <FieldRows f={f} bg={C.soft} />}
      </AView>
      {!done && (edit ? <Btn label="See open times" onPress={shut} /> : <><Btn label={when ? `Book ${said(when)}` : "Pick a time to book"} off={!when} onPress={() => a.press.slot(id, { ...mine, when })} /><Plain label="Don’t book" onPress={() => a.press.no(v)} /></>)}
    </AView>
  );
}

// the first time, it doesn't know where you go
export function PlaceAsk({ id }: P) {
  const { a, done, v } = useCard(id);
  return (
    <View style={z.card}>
      <T s={18} m lh={24}>Your service center</T>
      <View style={z.panel}>{NEARBY.slice(0, 3).map(([n, s], i) => <Press key={n} scale={0.985} label={n} onPress={done ? undefined : () => a.press.place(v, n)}><View style={[u.row, { minHeight: 60, gap: 12 }, i > 0 && z.line]}><View style={{ flex: 1 }}><T m lh={22}>{n}</T><T s={14} lh={18} c={C.grey}>{s}</T></View>{!done && <G n="next" size={18} color={C.grey} />}</View></Press>)}</View>
    </View>
  );
}

// a card with a heading, maybe its details, and what you can do about it
function Ask({ id, icon, t, sub, rows, children }: P & { icon: GlyphName; t: string; sub: string; rows?: [string, string][]; children: ReactNode }) {
  const { done } = useCard(id);
  return <AskFrame icon={icon} t={t} sub={sub}>{rows && <Panel rows={rows} />}{!done && children}</AskFrame>;
}
export function Full({ id }: P) {
  const { a, v } = useCard(id);
  return (
    <Ask id={id} icon="calendar" t={`No ${NAMES[v.job][1]} yet`} sub={`${v.where} is full this week`}>
      <Btn label="Try another place" onPress={() => a.press.otherPlace(v)} /><Btn tone="line" label="Pick another day" onPress={() => a.press.otherDay(v)} />
      <Btn tone="line" icon={<G n="call" size={18} />} label="Call them" onPress={() => a.press.call(v)} /><Plain label="Leave it for now" onPress={() => a.press.leave(v)} />
    </Ask>
  );
}
export function Late({ id }: P) {
  const { a, v } = useCard(id);
  return (
    <Ask id={id} icon="bookedDate" t="It’s already booked" sub={NAMES[v.job][0]} rows={[["When", v.when], ["Where", v.where]]}>
      <Btn icon={<G n="call" size={18} />} label="Call them to cancel" onPress={() => a.press.callOff(v)} /><Plain label="Keep it" onPress={a.press.keep} />
    </Ask>
  );
}
export function Visited({ id }: P) {
  const { v } = useCard(id), { push } = useCars();
  return <AskFrame icon="check" t={`${NAMES[v.job][0]} booked`} sub={v.when}><Btn tone="line" label="View booking" onPress={() => push({ k: "task", id: v.job })} /></AskFrame>;
}

// ── it books by itself ──
export function OfferAuto({ id }: P) {
  const { a } = useCard(id);
  return (
    <Ask id={id} icon="rotate" t="Want me to do this next time?" sub="I’d find a time that suits you">
      <T s={14} lh={18} c={C.grey}>You always get 20 seconds to stop me.</T>
      <Two><Btn outer={half} tone="line" label="Not now" onPress={a.press.autoNo} /><Btn outer={half} label="Yes, do it" onPress={a.press.autoYes} /></Two>
    </Ask>
  );
}
const SAYS: Record<NonNullable<Visit["st"]>, (v: Visit) => [string, string]> = {
  count: (v) => (v.next ? ["Booking the next one", "Someone took 9:30. This is the next time you’re free."] : [`Booking your ${NAMES[v.job][1]}`, "Using your usual details. I’ll book it when the timer runs out."]),
  hold: (v) => [`Booking your ${NAMES[v.job][1]}`, "The timer is off. Tap Book it when you’re ready."],
  send: (v) => [`Booking your ${NAMES[v.job][1]}`, `Sending it to ${v.where}. This can take a few minutes.`],
  done: (v) => [`${NAMES[v.job][0]} booked`, "You’ll find it in Tasks."],
  off: (v) => [`${NAMES[v.job][0]} cancelled`, "Nothing was booked. This is what I was going to book."],
};
// one turn takes 1100 ms
function Spinner() {
  const r = useSharedValue(0), still = useReducedMotion();
  useEffect(() => { if (!still) r.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1); }, []);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }] }));
  return <AView accessibilityLabel="Sending" style={[{ width: 44, height: 44 }, a]}><Svg width={44} height={44}><Circle cx={22} cy={22} r={19} stroke={twin("#D0D0D0", "#484848")} strokeWidth={4} fill="none" /><Circle cx={22} cy={22} r={19} stroke={C.ink} strokeWidth={4} strokeLinecap="round" strokeDasharray={[32, 200]} fill="none" /></Svg></AView>;
}
export function Count({ id }: P) {
  const { a, done, v } = useCard(id), st = v.st ?? "count", now = useAgentCtx();
  const live = !done || st === "send", [t, sub] = SAYS[st](v);
  return (
    <AView layout={LinearTransition.duration(280)} style={z.card}>
      <View style={[u.row, { minHeight: 56, gap: 12 }]}>
        <View style={{ flex: 1, gap: 4 }} accessibilityLiveRegion="polite"><Swap k={t}><T s={18} m lh={24}>{t}</T></Swap><Swap k={sub}><T s={15} lh={21} c={C.grey}>{sub}</T></Swap></View>
        <Swap k={st}>{st === "count" ? (a.count ? <Ring until={a.count.until} size={56} /> : null) : st === "send" ? <Spinner /> : st === "hold" ? null : <View style={[z.end, { backgroundColor: st === "done" ? "#9ED9AC" : "#F5B5AE" }]}><G n={st === "done" ? "check" : "close"} size={22} color="#141414" /></View>}</Swap>
      </View>
      {(st === "count" || st === "hold") && !done ? <Details key={v.next ? "next" : "one"} v={v} st={st} /> : <Panel rows={[["Service center", v.where], ["Day and time", v.when], ["Visit", v.stay]]} />}
      {live && st === "count" && <Two><Btn outer={half} tone="line" label="Cancel" onPress={() => a.press.cancel(v)} /><Btn outer={half} label="Book now" onPress={() => a.press.go(v)} /></Two>}
      {live && st === "send" && a.now && <><Btn tone="line" label="Watch it live" onPress={a.watch} />{a.now.slow && <Plain label="Stop this booking" onPress={() => a.setAsking(true)} />}</>}
      {st === "done" && <ViewIt v={v} />}
      {st === "off" && !now.msgs.some((m) => m.id > id && m.visit?.job === v.job && m.card !== "offerAuto") && <><Btn label="Start again" onPress={() => a.again(id, v)} />{a.auto && <Plain label="Turn off automatic booking" onPress={a.press.autoOff} />}</>}
    </AView>
  );
}
const ViewIt = ({ v }: { v: Visit }) => { const { push } = useCars(); return <Btn tone="line" label="View booking" onPress={() => push({ k: "task", id: v.job })} />; };
// each line opens where it is. Opening one stops the timer
function Details({ v, st }: { v: Visit; st: "count" | "hold" }) {
  const { visits: a } = useAgentCtx(), { car } = useCars(), keep = useKeep(), usual = usualOf(car);
  const f = useFields([{ ...usual.where, usual: v.where }, { k: "when", a: "Day and time", usual: v.when, type: "both" }, { ...usual.stay, usual: v.stay }], keep);
  // another place has other times, so the time moves to its first one that fits
  const place = f.v.where as string, was = useRef(place);
  const mine = { ...v, where: place, when: f.v.when as string, stay: f.v.stay as string };
  const key = `${mine.where}${mine.when}${mine.stay}`, first = useRef(key);
  useEffect(() => {
    if (was.current !== place) { was.current = place; const when = timesFor({ ...mine, next: true })[0]; if (when !== mine.when) return f.put("when", when); }
    if (first.current !== key) { first.current = key; a.edit(mine); }
  }, [key]);
  return (
    <>
      <View style={[z.panel, { paddingVertical: 0, overflow: "hidden" }]}><View style={{ marginTop: -1 }}><FieldRows f={f} bg={C.soft} tall onOpen={() => { if (st === "count") a.hold(mine); }} /></View></View>
      {st === "hold" && <Two><Btn outer={half} tone="line" label="Cancel" onPress={() => a.press.cancel(mine)} /><Btn outer={half} label="Book it" onPress={() => (f.half ? f.setNag(true) : a.press.go(mine))} /></Two>}
    </>
  );
}
export function NewPlace({ id }: P) {
  const { a, v } = useCard(id);
  return (
    <Ask id={id} icon="place" t="Is this place OK?" sub="4.1 mi away" rows={[["Where", v.where], ["When", v.when]]}>
      <Btn label="Yes, book it" onPress={() => a.press.book(v, "Yes, book it")} /><Btn tone="line" label="Use Riverside Porsche" onPress={() => a.press.usePlace(v)} /><Plain label="Don’t book" onPress={() => a.press.no(v)} />
    </Ask>
  );
}
export function Busy({ id }: P) {
  const { a, v } = useCard(id);
  return (
    <Ask id={id} icon="calendar" t="Take Friday instead?" sub={v.when}>
      <Btn label="Take Friday" onPress={() => a.press.book(v, "Take Friday")} /><Btn tone="line" label="Book Thursday anyway" onPress={() => a.press.book({ ...v, when: "Thu, Jan 15 · 10:00 AM" }, "Book Thursday anyway")} /><Plain label="See more times" onPress={() => a.press.more(v)} />
    </Ask>
  );
}
export function Nothing({ id }: P) {
  const { a, v } = useCard(id);
  return (
    <Ask id={id} icon="calendar" t="The next one is January 26" sub={v.when}>
      <Btn label="Book that one" onPress={() => a.press.book(v, "Book that one")} /><Btn tone="line" label="Try another place" onPress={() => a.press.otherPlace(v)} /><Plain label="Don’t book" onPress={() => a.press.no(v)} />
    </Ask>
  );
}

// ── the sheets ──
export function StopSheet({ a }: { a: Api }) {
  const insets = useSafeAreaInsets(), where = a.now?.v.where ?? "Riverside Porsche";
  return (
    <Sheet open={a.asking} onClose={() => a.setAsking(false)}>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 8, gap: 12 }}>
        <View style={{ gap: 4, paddingBottom: 8 }}><T s={24} m lh={28}>Stop this booking?</T><T lh={22} c={C.grey}>Nothing has gone to {where} yet.</T></View>
        <Btn label="Stop it" onPress={a.stopNow} /><Btn tone="line" label="Keep going" onPress={() => a.setAsking(false)} />
      </View>
    </Sheet>
  );
}
const z = styled(() => StyleSheet.create({
  card: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.tray, padding: 16, gap: 12 },
  panel: { borderRadius: 16, borderCurve: "continuous", backgroundColor: C.up, paddingHorizontal: 16, paddingVertical: 4 },
  line: { borderTopWidth: 1, borderColor: C.div },
  pick: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  end: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  tile: { width: 40, height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
}));
