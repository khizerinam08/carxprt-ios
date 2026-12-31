import { useEffect, useRef, useState } from "react";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { AView, View, TextInput } from "./Box";
import { G } from "./Glyph";
import { Press } from "./Press";
import { Toggle } from "./Profiles";
import { NOW, dayIn, long, plus, short } from "./repeats";
import { useCars, DAYS as LETTERS, TIMES, VISIT, num, type Car } from "./store";
import { C, F, twin } from "./theme";
import { T, u } from "./ui";

/* The details it already has, each one open to change where it is (flow "Suggestion card and details"). One is open at a time.
   A pick is saved the moment you tap it: its line closes and says "Saved" for two seconds. The drawer for something that's
   ready to start and the booking card in the chat both use these. */
export type Field = {
  k: string; a: string; usual: string | string[]; next?: boolean; // next: it can be your usual from now on
  type: "one" | "many" | "own" | "find" | "both" | "when"; // when: a part of the week, or an exact day and time
  l?: string[]; any?: string; // any: the chip that clears a multi-pick
  other?: string; unit?: string; // your own answer
  all?: [string, string][]; // places
};
export type Value = string | string[];
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const reads = (v: Value) => (typeof v === "string" ? v : v.length === 5 && WEEK.every((d) => v.includes(d)) ? "Weekdays" : v.length === 6 && WEEK.every((d) => v.includes(d)) ? "Any day" : v.length === 3 && TIMES.every(([t]) => v.includes(t)) ? "Any time" : v.join(", "));

// an exact time is for this once, never your usual
export const exact = (v: Value) => typeof v === "string" && v.includes(" · ");
export const WHEN: [string, string, string[], string[]][] = [["Mornings", "Weekday mornings", WEEK, ["Morning"]], ["Afternoons", "Weekday afternoons", WEEK, ["Afternoon"]], ["Weekends", "Weekends", ["Sat"], ["Morning", "Midday", "Afternoon"]]];
export const GREENS = { ink: () => twin("#1E6B35", "#8FD6A6"), soft: () => twin("#CDE8D4", "#1F3A28") };
export type FieldsApi = ReturnType<typeof useFields>;
export function useFields(fields: Field[], onKeep: (k: string, v: Value) => void, stays = false) { // stays: the choices stay up after a pick
  const [first] = useState(() => Object.fromEntries(fields.map((f) => [f.k, f.usual])) as Record<string, Value>); // your usual as it was, so it knows what you changed
  const [v, setV] = useState(first), [keep, setKeep] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(""), [just, setJust] = useState(""), [day, setDay] = useState<string | null>(null);
  const [q, setQ] = useState(""), [own, setOwn] = useState(false), [nag, setNag] = useState(false);
  const jt = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(jt.current), []);
  const same = (k: string) => reads(v[k]) === reads(first[k]);
  const kept = (f: Field) => !exact(v[f.k]) && (keep[f.k] ?? f.k !== "where"); // a new place is for this once, unless you say so
  const show = (k: string) => { setOpen(k); setQ(""); setOwn(false); setDay(null); setNag(false); };
  const pick = (f: Field, x: Value, stay = false) => {
    setV((o) => ({ ...o, [f.k]: x })); setJust(f.k); clearTimeout(jt.current); jt.current = setTimeout(() => setJust(""), 2000);
    setQ(""); setOwn(false); setNag(false); setDay(null); if (!stay && !(stays && (f.type === "when" || f.type === "one"))) setOpen("");
    if (f.next && !exact(x) && (keep[f.k] ?? f.k !== "where")) onKeep(f.k, x); else if (!f.next) onKeep(f.k, x);
  };
  const put = (k: string, x: Value) => setV((o) => ({ ...o, [k]: x })); // moved by something else you changed
  const flip = (f: Field) => { const on = !kept(f); setKeep((o) => ({ ...o, [f.k]: on })); onKeep(f.k, on ? v[f.k] : first[f.k]); };
  const changed = fields.filter((f) => !same(f.k)), all = changed.every((f) => !f.next || kept(f));
  // something typed or half picked: say so before moving on
  const half = !!open && (!!q || !!day);
  return { fields, v, open, show, just, day, setDay, q, setQ, own, setOwn, nag, setNag, half, pick, put, flip, kept, same, changed: changed.length > 0, all, text: fields.map((f) => reads(v[f.k])).join(", ") };
}

export function FieldRows({ f: a, bg = C.surface, pad = 0, tall, stack, onOpen }: { tall?: boolean; stack?: boolean; // stack: the name over what it is, and the choices take its place (Figma 2244:11557)
  f: FieldsApi; bg?: string; pad?: number; onOpen?: () => void }) {
  return (
    <>
      {a.fields.map((f, i) => {
        const open = a.open === f.k, v = a.v[f.k];
        return (
          <AView key={f.k} layout={LinearTransition.duration(240)} style={{ borderTopWidth: 1, borderColor: stack && !i ? "transparent" : twin("#DADADA", "rgba(255,255,255,0.12)"), paddingHorizontal: pad, overflow: "hidden" }}>
            <Press scale={0.99} label={`${open ? "Close" : "Change"} ${f.a.toLowerCase()}, ${reads(v)}`} onPress={() => { a.show(open ? "" : f.k); if (!open) onOpen?.(); }}>
              {stack ? <View style={{ paddingTop: 12, paddingBottom: open ? 10 : 14, gap: 2 }}><T s={14} lh={18} c={C.grey}>{f.a}</T>{(!open || exact(v)) && <T lh={22}>{reads(v)}</T>}</View> : <View style={[u.row, { minHeight: 50, gap: 10 }]}>
                {tall ? <View style={{ flex: 1, paddingVertical: 10 }}><T s={14} lh={18} c={C.grey}>{f.a}</T><T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{reads(v)}</T></View> : <T s={15} lh={20} c={C.grey}>{f.a}</T>}
                {a.just === f.k && <AView entering={FadeIn.duration(180)} exiting={FadeOut.duration(260)} accessibilityLiveRegion="polite" style={[u.row, { gap: 4 }]}><G n="check" size={14} color={GREENS.ink()} /><T s={14} m lh={18} c={GREENS.ink()}>Saved</T></AView>}
                {!tall && <View style={{ flex: 1 }}><T s={15} m lh={20} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ textAlign: "right" }}>{reads(v)}</T></View>}
                <View style={open ? { transform: [{ rotate: "180deg" }] } : undefined}><G n={open ? "open" : "edit"} size={17} /></View>
              </View>}
            </Press>
            {open && <AView entering={FadeIn.duration(200)}><Body a={a} f={f} v={v} bg={bg} /></AView>}
            {!!f.next && !a.same(f.k) && !exact(v) && (
              <Press scale={0.99} label={`Save as my usual, ${a.kept(f) ? "on" : "off"}`} onPress={() => a.flip(f)}>
                <View style={[u.row, { gap: 12, paddingBottom: 12 }]}><View style={{ flex: 1 }}><T s={14} m lh={19}>Save as my usual</T><T s={14} lh={18} c={C.grey}>{a.kept(f) ? "I’ll use this next time too" : "Only for this booking"}</T></View><Toggle on={a.kept(f)} /></View>
              </Press>
            )}
          </AView>
        );
      })}
    </>
  );
}

const Pill = ({ t, on, tick, bg, onPress }: { t: string; on: boolean; tick?: boolean; bg: string; onPress: () => void }) => (
  <Press label={`${t}${on ? ", picked" : ""}`} onPress={onPress}><View style={[u.row, { height: 44, borderRadius: 14, borderCurve: "continuous", gap: 6, paddingHorizontal: 16, backgroundColor: on ? C.ink : bg }]}>{tick && <G n="check" size={14} color={C.onInk} />}<T s={14} m lh={18} c={on ? C.onInk : C.ink}>{t}</T></View></Press>
);
const Wrap = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, paddingBottom: 14 }}>{children}</View>;

function Body({ a, f, v, bg }: { a: FieldsApi; f: Field; v: Value; bg: string }) {
  if (f.type === "when" && !a.own) return <Wrap>{WHEN.map(([t, full]) => <Pill key={t} t={t} bg={bg} on={v === full} onPress={() => a.pick(f, full)} />)}<Pill t="Pick a day" bg={bg} on={exact(v)} onPress={() => a.setOwn(true)} /></Wrap>;
  if (f.type === "both" || f.type === "when") return a.day ? (
    <View>
      <Press outer={{ alignSelf: "flex-start" }} label="Change the day" onPress={() => { a.setDay(null); a.setNag(false); }}><View style={[u.row, { height: 44, gap: 6 }]}><G n="back" size={16} /><T s={15} m lh={20}>{short(a.day)}</T></View></Press>
      {a.nag && <Nag t="Pick a time first, or close this to keep the old one." />}
      <Wrap>{openOn(a.day).map((t) => <Pill key={t} t={t} bg={bg} on={v === `${short(a.day!)} · ${t}`} onPress={() => a.pick(f, `${short(a.day!)} · ${t}`)} />)}</Wrap>
    </View>
  ) : <View style={{ paddingBottom: 10 }}><Month on={dayIn(v as string)} onPick={a.setDay} /></View>;
  if (f.type === "find") {
    const q = a.q.trim().toLowerCase(), l = q ? f.all!.filter((x) => x.join(" ").toLowerCase().includes(q)) : f.all!.slice(0, 3);
    return (
      <View style={{ paddingBottom: 8 }}>
        <View style={[u.row, { height: 48, borderRadius: 14, borderCurve: "continuous", backgroundColor: bg, borderWidth: 1, borderColor: a.nag ? C.red : C.edge, paddingHorizontal: 14, gap: 10, marginBottom: 8 }]}><G n="search" size={18} color={C.grey} /><TextInput value={a.q} onChangeText={(t) => { a.setQ(t); a.setNag(false); }} accessibilityLabel={f.a} placeholder={f.k === "home" ? "Type a street" : "Search by name or city"} placeholderTextColor={C.mute} autoCorrect={false} style={{ ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 46, padding: 0 }} /></View>
        {a.nag && <Nag t="Pick one from the list, or close this to keep the old one." />}
        {!q && <T s={14} lh={18} c={C.grey}>{f.k === "home" ? "Saved and nearby" : "Near you"}</T>}
        {l.slice(0, 3).map(([t, sub]) => <Press key={t} scale={0.985} label={t} onPress={() => a.pick(f, t)}><View style={[u.row, { minHeight: 50, gap: 10 }]}><View style={{ flex: 1 }}><T s={15} m lh={20}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View>{v === t && <G n="check" size={18} />}</View></Press>)}
        {!l.length && <T s={14} lh={19} c={C.grey} style={{ paddingVertical: 8 }}>No match. Check the spelling, or try the city.</T>}
      </View>
    );
  }
  if (f.type === "many") {
    const l = v as string[], full = f.l!.every((x) => l.includes(x));
    return <Wrap>{f.l!.map((t) => { const on = l.includes(t) && !(full && !!f.any); return <Pill key={t} t={t} bg={bg} on={on} tick={on} onPress={() => { const base = full && f.any ? [] : l, to = base.includes(t) ? base.filter((x) => x !== t) : f.l!.filter((x) => x === t || base.includes(x)); if (to.length) a.pick(f, to, true); }} />; })}{f.any && <Pill t={f.any} bg={bg} on={full} onPress={() => a.pick(f, f.l!, true)} />}</Wrap>;
  }
  const own = f.type === "own" && (a.own || !f.l!.includes(v as string)), n = Number(a.q.replace(/\D/g, ""));
  return (
    <View>
      <Wrap>{f.l!.map((t) => <Pill key={t} t={t} bg={bg} on={!a.own && t === v} onPress={() => a.pick(f, t)} />)}{f.type === "own" && <Pill t={f.other!} bg={bg} on={own} onPress={() => a.setOwn(true)} />}</Wrap>
      {f.type === "own" && a.own && (
        <View style={{ gap: 8, paddingBottom: 14, marginTop: -4 }}>
          <TextInput autoFocus value={a.q} onChangeText={(t) => { a.setQ(t); a.setNag(false); }} keyboardType="number-pad" accessibilityLabel={f.other} placeholder="$750" placeholderTextColor={C.mute} style={{ ...F.regular, fontSize: 16, color: C.ink, height: 48, borderRadius: 14, backgroundColor: bg, borderWidth: 1, borderColor: a.nag ? C.red : C.edge, paddingHorizontal: 14 }} />
          {a.nag && <Nag t="Tap Use to save it, or pick one above." />}
          {n > 0 && <View style={{ alignSelf: "flex-start" }}><Pill t={`Use $${num(n)}`} bg={bg} on={false} onPress={() => a.pick(f, `$${num(n)}`)} /></View>}
        </View>
      )}
    </View>
  );
}
const Nag = ({ t }: { t: string }) => <T s={14} lh={19} c={C.red} style={{ paddingBottom: 8 }} accessibilityRole="alert">{t}</T>;
// the times a day still has, as their site shows them
export const openOn = (day: string) => { const l = ["8:00 AM", "9:30 AM", "11:00 AM", "1:00 PM", "2:30 PM", "4:15 PM"], k = Number(day.slice(-2)); return l.filter((_, i) => (k + i * 2) % 3); };

/* One month you pick a day in. Closed days and days gone by are greyed out */
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function Month({ on, onPick, days = false }: { on?: string; onPick: (d: string) => void; days?: boolean }) {
  const [m, setM] = useState(() => (on ? (Number(on.slice(0, 4)) - 2025) * 12 + Number(on.slice(5, 7)) - 1 : 11)); // months from January 2025. The sample is on December 8
  const y = 2025 + Math.floor(m / 12), mo = m % 12, lead = new Date(y, mo, 1).getDay(), n = new Date(y, mo + 1, 0).getDate();
  const go = (by: number, label: string, off: boolean) => <Press label={label} onPress={off ? undefined : () => setM(m + by)}><View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><G n={by < 0 ? "back" : "next"} size={17} color={off ? C.faint : C.ink} /></View></Press>;
  return (
    <View>
      <View style={u.row}><T s={15} m lh={20} style={{ flex: 1 }}>{MO[mo]} {y}</T>{go(-1, "Month before", m <= 11)}{go(1, "Next month", m >= 40)}</View>
      <View style={u.row}>{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <View key={i} style={{ flex: 1, alignItems: "center" }}><T s={12} lh={18} c={C.grey}>{d}</T></View>)}</View>
      {Array.from({ length: Math.ceil((lead + n) / 7) }, (_, w) => (
        <View key={w} style={u.row}>
          {[0, 1, 2, 3, 4, 5, 6].map((d) => {
            const k = w * 7 + d + 1 - lead; if (k < 1 || k > n) return <View key={d} style={{ flex: 1 }} />;
            const x = `${y}-${String(mo + 1).padStart(2, "0")}-${String(k).padStart(2, "0")}`, off = x <= NOW || (!days && d === 0), at = x === on;
            const face = <View style={{ height: 40, alignItems: "center", justifyContent: "center" }}><View style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: at ? C.ink : "transparent" }}><T s={15} m lh={20} c={at ? C.onInk : off ? C.faint : C.ink}>{k}</T></View></View>;
            return off ? <View key={d} style={{ flex: 1 }}>{face}</View> : <Press key={d} outer={{ flex: 1 }} label={long(x)} onPress={() => onPick(x)}>{face}</Press>;
          })}
        </View>
      ))}
    </View>
  );
}

/* ── your usual for a visit, from your booking profile ── */
export const NEARBY: [string, string][] = [["Riverside Porsche", "Alexandria, 2.4 mi"], ["Porsche Old Town", "Alexandria, 4.1 mi"], ["Porsche Tysons", "Tysons, 9.8 mi"], ["Porsche Arlington", "Arlington, 6.7 mi"], ["Porsche Silver Spring", "Silver Spring, 14 mi"]];
const NAMED = [...WEEK, "Sat", "Sun"];
export const noUsual = (c?: Car | null) => !c || c.dealer === "Not set yet";
const BLANK = { dealer: "Riverside Porsche", city: "Alexandria, 2.4 mi", visit: 0, days: [true, true, true, true, true, false, false], time: 0 } as Car; // the chat stays when the car is gone
export const usualOf = (car: Car | null): Record<"where" | "stay" | "days" | "times", Field> => { const c = car ?? BLANK; return {
  where: { k: "where", a: "Service center", usual: c.dealer, type: "find", next: true, all: [...(NEARBY.some(([n]) => n === c.dealer) ? [] : [[c.dealer, c.city] as [string, string]]), ...NEARBY].sort((a, b) => Number(b[0] === c.dealer) - Number(a[0] === c.dealer)) },
  stay: { k: "stay", a: "Visit", usual: VISIT[c.visit], type: "one", next: true, l: VISIT },
  days: { k: "days", a: "Days", usual: NAMED.filter((_, i) => c.days[i]), type: "many", next: true, l: NAMED.slice(0, 6), any: "Any day" },
  times: { k: "times", a: "Time of day", usual: (c.times ?? [c.time]).map((i) => TIMES[i][0]), type: "many", next: true, l: TIMES.map(([t]) => t), any: "Any time" },
}; };
// days and times in one line, for the drawer
export const whenOf = (car: Car | null): Field => { const x = usualOf(car), d = reads(x.days.usual), t = reads(x.times.usual), w = WHEN.find((o) => reads(o[2]) === d && reads(o[3]) === t); return { k: "when", a: "When", usual: w ? w[1] : `${d}, ${t.toLowerCase()}`, type: "when", next: true }; };
export const limitOf = (c: Car): Field => ({ k: "limit", a: "Ask me above", usual: `$${num(c.limit)}`, type: "own", next: true, l: ["$250", "$500", "$1,000"], other: "Another amount" });
export function useKeep() {
  const { car, update } = useCars();
  return (k: string, v: Value) => {
    if (!car) return;
    if (k === "where") { const at = NEARBY.find(([n]) => n === v)?.[1].split(", "); update(car.id, { dealer: v as string, ...(at && { city: `${at[0]}, ${at[0] === "Silver Spring" ? "MD" : "VA"} · ${at[1]} away` }) }); }
    if (k === "stay") update(car.id, { visit: VISIT.indexOf(v as string) });
    if (k === "days") update(car.id, { days: LETTERS.map((_, i) => (v as string[]).includes(NAMED[i])) });
    if (k === "times") { const l = (v as string[]).map((x) => TIMES.findIndex(([t]) => t === x)); update(car.id, { times: l, time: l[0] }); }
    const w = k === "when" && WHEN.find(([, full]) => full === v);
    if (w) { const l = w[3].map((x) => TIMES.findIndex(([t]) => t === x)); update(car.id, { days: LETTERS.map((_, i) => w[2].includes(NAMED[i])), times: l, time: l[0] }); }
    if (k === "limit") update(car.id, { limit: Number((v as string).replace(/\D/g, "")) });
  };
}
// "Riverside Porsche, loaner car, weekdays, morning"
export const usualText = (v: Record<string, Value>) => [v.where, v.stay, v.days, v.times].filter(Boolean).map((x, i) => (i ? reads(x).replace(/\b(Loaner|Wait|Ride|Weekdays|Any|Morning|Midday|Afternoon)\b/g, (w) => w.toLowerCase()) : reads(x))).join(", ");
export const soonest = (days: string[], n: number, from = NOW) => { const out: string[] = []; for (let d = plus(from, 2); out.length < n; d = plus(d, 1)) if (days.includes(short(d).slice(0, 3))) out.push(d); return out; };
