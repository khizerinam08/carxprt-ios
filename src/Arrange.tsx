import { useEffect, useRef, useState } from "react";
import { ScrollView, useWindowDimensions } from "react-native";
import { FadeIn, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { FieldRows, Month, noUsual, useFields, useKeep, usualOf } from "./Fields";
import { G } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { NOW, PLAN, bare, choices, firstOn, overdue, plus, says, short, weekday, type Often, type Repeat } from "./repeats";
import { useCars } from "./store";
import { C, twin } from "./theme";
import { Btn, Segments, Swap, T, u } from "./ui";

/* "Schedule next" (flow "Tasks, Now and Scheduled"): again and again or just once, when, and whether it does it or reminds you.
   One line says in plain words what will happen, and nothing is scheduled until you tap the button. */
const ONCE = ["Now", "Next week", "In a month", "Pick a day"];
export function ArrangeSheet({ onNow }: { onNow: (r: Repeat) => void }) {
  const store = useCars(), { height } = useWindowDimensions(), insets = useSafeAreaInsets(), n = useRef(0);
  const [was, setWas] = useState(store.arrange); // keeps its words while it slides away
  useEffect(() => { if (store.arrange) { n.current++; setWas(store.arrange); } }, [store.arrange]);
  return (
    <Sheet open={!!store.arrange} onClose={() => store.setArrange(null)} bg={C.bg} scrolls>
      <ScrollView style={{ maxHeight: height * 0.84 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 12 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {was && store.car && <Form key={`${was.id}${n.current}`} about={was} onNow={onNow} />}
      </ScrollView>
    </Sheet>
  );
}
function Form({ about, onNow }: { about: { id: string; last?: string; canceled?: boolean; edit?: boolean }; onNow: (r: Repeat) => void }) {
  const store = useCars(), car = store.car!, p = PLAN[about.id], old = store.repeats.find((r) => r.id === about.id && r.car === car.id), still = LinearTransition.duration(240);
  const kind = old?.kind ?? p?.kind ?? "mine", title = old?.t ?? p?.t ?? "", name = title.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase()), l = choices(about.id);
  const [once, setOnce] = useState(old?.often === "Once"), [often, setOften] = useState<Often>(old && old.often !== "Once" ? old.often : l[0]);
  const [when, setWhen] = useState(old?.often === "Once" ? 3 : 1), [day, setDay] = useState<string | null>(old?.often === "Once" ? old.next : null), [doit, setDoit] = useState(old?.book ?? true);
  const place = useRef<string | undefined>(old?.where), keep = useKeep(), none = noUsual(car) && !old?.where;
  const f = useFields(useState(() => { const w = usualOf(car).where; return [{ ...w, usual: old?.where ?? w.usual }]; })[0], (k, v) => { place.current = v as string; if (k === "where") keep(k, v); });
  const [edit, setEdit] = useState(false);
  const mine = kind === "mine", book = doit && !mine, visit = kind === "visit";
  const work = (d: string) => { let x = d; if (visit) while (/^S/.test(short(x))) x = plus(x, 1); return x; };
  // changing only how it's done keeps the day it already had
  const start = once ? (when === 0 ? NOW : when === 1 ? work(plus(NOW, 7)) : when === 2 ? work(plus(NOW, 30)) : day) : old && often === old.often ? old.next : firstOn(about.id, often, about.last ?? (about.canceled ? overdue(about.id) : NOW));
  const now = once && when === 0, off = !start || (now && !book);
  const line = !start ? "Pick a day above."
    : now ? (book ? "I’ll start looking for a time right away." : "To do it now, pick “Do it for me”.")
    : !book ? `I’ll remind you ${often === "Every week" && !once ? `every ${weekday(start)}` : bare(start)}. Nothing gets booked.`
    : kind === "check" ? `I’ll look ${often === "Every week" && !once ? `every ${weekday(start)}` : `on ${bare(start)}${once ? "" : " and every month after"}`} and tell you if there’s something to pay.`
    : kind === "form" ? `I’ll start it ${bare(start)} and check with you before I pay.`
    : once && when !== 3 ? `I’ll book it the week of ${bare(start)}, and remind you before I do.`
    : `${!once && often === "When it’s due" && p?.why ? `${p.why} ` : ""}I’ll book ${once ? "it" : "the next one"} ${bare(start)} and remind you ${bare(plus(start, -3))}.`;
  const save = () => {
    if (!start) return;
    if (visit && f.half) return f.setNag(true);
    const r: Repeat = { id: about.id, car: car.id, icon: old?.icon ?? p?.icon ?? "reminder", t: title, kind, book, often: once ? "Once" : often, next: start, where: visit ? (f.v.where as string) : p?.where ?? old?.where, before: old?.before ?? (visit || kind === "form" ? "3 days before" : "The same day") };
    store.setArrange(null);
    if (now) return void setTimeout(() => onNow(r), 300);
    const same = (x: Repeat) => x.id === r.id && x.car === r.car;
    store.setRepeats((o) => [...o.filter((x) => !same(x)), r]);
    store.setSaid({ t: old ? `Changed. ${says(r)}` : `${title} ${once ? "is scheduled" : "will repeat"}`, undo: () => store.setRepeats((o) => [...o.filter((x) => !same(x)), ...(old ? [old] : [])]) });
  };
  const Label = ({ t }: { t: string }) => <T s={15} m lh={20} style={{ marginTop: 18, marginBottom: 8 }}>{t}</T>;
  const Two = ({ items, on, pick }: { items: string[]; on: string; pick: (t: string) => void }) => <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{items.map((t) => <Press key={t} outer={{ flexBasis: "47%", flexGrow: 1 }} scale={0.97} label={`${t}${on === t ? ", picked" : ""}`} onPress={() => pick(t)}><View style={{ height: 48, borderRadius: 16, borderCurve: "continuous", alignItems: "center", justifyContent: "center", backgroundColor: on === t ? C.ink : C.surface }}><T s={15} m lh={20} c={on === t ? C.onInk : C.ink}>{t}</T></View></Press>)}</View>;
  return (
    <AView layout={still}>
      <T s={22} m lh={28}>{old ? title : about.canceled ? `Schedule ${name} again` : `Schedule next ${name}`}</T>
      {!old && <T s={15} lh={21} c={C.grey} style={{ marginTop: 2 }}>{about.canceled ? "You stopped it last time. Nothing was booked." : about.last ? (about.last > NOW ? `The one you have is on ${bare(about.last)}.` : `Last done ${bare(about.last)}.`) : p?.tip}</T>}
      <View style={{ marginTop: 16 }}><Segments items={["Repeat", "Once"]} at={once ? 1 : 0} onPick={(i) => setOnce(!!i)} /></View>
      <Label t={once ? "When" : "How often"} />
      {once ? <Two items={mine ? ONCE.slice(1) : ONCE} on={ONCE[when]} pick={(t) => setWhen(ONCE.indexOf(t))} /> : <Two items={l} on={often} pick={(t) => setOften(t as Often)} />}
      {once && when === 3 && <AView entering={FadeIn.duration(220)} style={{ marginTop: 8, borderRadius: 20, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 12, paddingTop: 4, paddingBottom: 10 }}><Month on={day ?? undefined} onPick={setDay} days={!visit} /></AView>}
      {!mine && <><Label t="When it’s time" /><Two items={["Do it for me", "Just remind me"]} on={doit ? "Do it for me" : "Just remind me"} pick={(t) => setDoit(t === "Do it for me")} /></>}
      {visit && book && (
        <AView layout={still} style={{ marginTop: 14, borderRadius: 18, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 16, overflow: "hidden" }}>
          <View style={[u.row, { minHeight: 60, gap: 12 }]}>
            <View style={{ flex: 1, paddingVertical: 10 }}><T s={14} lh={18} c={C.grey}>{f.changed ? (f.all ? "Using your usual, updated" : "Changed for this one") : none ? "Where" : "Using your usual"}</T><T s={15} m lh={20}>{f.changed || !none ? (f.v.where as string) : "No place saved yet. I’ll ask you once."}</T></View>
            <Press label={edit ? "Close" : "Edit your usual"} onPress={() => { if (edit && f.half) return f.setNag(true); f.show(edit ? "" : "where"); setEdit(!edit); }}><View style={[u.row, { height: 44, gap: 6 }]}>{edit ? <View style={{ transform: [{ rotate: "180deg" }] }}><G n="open" size={17} /></View> : <><G n="edit" size={16} /><T s={14} m lh={18}>Edit</T></>}</View></Press>
          </View>
          {edit && <FieldRows f={f} bg={C.soft} />}
        </AView>
      )}
      <Swap k={line} style={{ marginTop: 14, minHeight: 42 }}><T s={14} lh={20} c={twin("#5F5F5F", C.grey)} accessibilityLiveRegion="polite">{line}</T></Swap>
      <Btn outer={{ marginTop: 10 }} h={50} off={off} label={now ? "Start now" : old ? "Save" : "Schedule it"} onPress={save} />
    </AView>
  );
}
