import { useEffect, useRef, useState } from "react";
import { ScrollView, useWindowDimensions } from "react-native";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { FieldRows, WHEN, exact, noUsual, useFields, useKeep, usualOf, whenOf, type Field, type Value } from "./Fields";
import { G } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { NOW, bare, planOf, plus } from "./repeats";
import { answersLine, openAnswers, useCars, type Papers, type Task, type TaskId } from "./store";
import { JOBS, nameOf } from "./Tasks";
import { C, twin } from "./theme";
import { Btn, Swap, T, u } from "./ui";
import { NAMES, type Visit } from "./visits";

/* Something it could start (flow "Suggestion card and details"): why, what it will use, and what you can do about it.
   Every detail opens where it is. Nothing starts until you tap the main button. */
export type Pick = { visit?: Partial<Visit> };
export function IdeaSheet({ id, onClose, onGo }: { id: TaskId | null; onClose: () => void; onGo: (id: TaskId, p: Pick) => void }) {
  const store = useCars(), { height } = useWindowDimensions(), insets = useSafeAreaInsets(), n = useRef(0);
  const [was, setWas] = useState<Task | null>(null);
  useEffect(() => { const t = id && store.tasks.find((x) => x.id === id); if (t) { n.current++; setWas(t); } }, [id]);
  return (
    <Sheet open={!!id} onClose={onClose} scrolls>
      <ScrollView style={{ maxHeight: height * 0.84 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 14, paddingBottom: insets.bottom + 8 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {was && store.car && <Body key={`${was.id}${n.current}`} task={was} onClose={onClose} onGo={(p) => onGo(was.id, p)} />}
      </ScrollView>
    </Sheet>
  );
}
const WHY: Partial<Record<TaskId, [string, string]>> = {
  fluid: ["Book my fluid change", "I’m due by January 31."],
  rotation: ["Book my tire rotation", "I’m due in 1,200 miles."],
  filter: ["Book my cabin filter", "I’m due every 2 years or 20,000 miles."],
  battery: ["Book my battery test", "It’s good to do once a year."],
  recall: ["Book my recall fix", "Porsche does this one for free."],
  brake: ["Book my brake service", "My front pads are at about 3 mm."],
  registration: ["Renew my registration", "It runs out March 31. You check it and pay at the end."],
  toll: ["Pay my toll invoice", "$12.40 from December 5, due Jan 8."],
};
const YEARS = ["1 year", "2 years", "3 years"], LINK = ["Link", "A card"], HISTORY = ["Save to my records", "Just show me"];
function useWords(id: TaskId) {
  const store = useCars(), car = store.car!, { papers, rules } = store;
  if (id in NAMES || id === "recall") {
    const x = usualOf(car), none = noUsual(car);
    return { visit: true, none, fields: none ? [] : [{ ...x.where, a: "Where" }, whenOf(car), { ...x.stay, a: "While I’m in" }], label: "Using your usual", edit: "Your usual", go: "Book it", asks: none ? "No usual yet. I’ll ask where to go once, then remember it." : undefined };
  }
  if (id === "registration") {
    const need = openAnswers(papers), home = papers.zip;
    const fields: Field[] = [{ k: "years", a: "Renew for", usual: YEARS[rules.years], type: "one", l: YEARS, next: true }, ...(home ? [{ k: "home", a: "Address", usual: home, type: "find" as const, next: true, all: [[home, "On your paperwork"], ["88 King Street, Alexandria", "VA 22314"], ["1120 Duke Street, Alexandria", "VA 22314"]].filter((v, i, l) => l.findIndex((w) => w[0] === v[0]) === i) as [string, string][] }] : [])];
    return { visit: false, none: false, fields, label: "Using your saved details", edit: "Your saved details", go: "Start my renewal", asks: !home ? "I’ll ask for your home address, then keep it for next time." : need ? `${answersLine(need).replace(" left", "")} from you first, then I fill in the rest.` : undefined };
  }
  return { visit: false, none: false, fields: [{ k: "pay", a: "Pay with", usual: LINK[rules.link === 2 ? 1 : 0], type: "one", l: LINK, next: true }, { k: "receipt", a: "Receipt", usual: HISTORY[rules.receipt ? 0 : 1], type: "one", l: HISTORY, next: true }] as Field[], label: "Using your saved details", edit: "Your saved details", go: "Review and pay", asks: undefined };
}
function Body({ task, onClose, onGo }: { task: Task; onClose: () => void; onGo: (p: Pick) => void }) {
  const store = useCars(), car = store.car!, id = task.id, [w] = useState(useWords(id)), kept = useKeep();
  const keep = (k: string, v: Value) => {
    if (w.visit) return kept(k, v);
    const s = v as string;
    if (k === "years") store.setRules({ years: YEARS.indexOf(s), mine: true });
    if (k === "home") store.setPapers({ zip: s } as Papers);
    if (k === "pay") store.setRules({ link: s === LINK[1] ? 2 : 1 });
    if (k === "receipt") store.setRules({ receipt: s === HISTORY[0] });
  };
  const f = useFields(w.fields, keep, true), v = f.v, edit = !!f.open;
  const at = WHEN.find(([, full]) => full === v.when);
  const go = () => { if (f.half) return f.setNag(true); if (id === "registration") store.setRules({ once: YEARS.indexOf(v.years as string) + 1 }); onGo(w.visit && !w.none ? { visit: { where: v.where as string, stay: v.stay as string, ...(exact(v.when) ? { when: v.when as string } : at ? { days: at[2], times: at[3] } : { days: usualOf(car).days.usual as string[], times: usualOf(car).times.usual as string[] }) } } : {}); };
  // gone from the list, with a way back
  const off = (said: string, add?: () => () => void) => { onClose(); setTimeout(() => { store.dropTask(id); const undo = add?.(); store.setSaid({ t: said, undo: () => { store.putTask(task); undo?.(); } }); }, 260); };
  const day = plus(NOW, 7);
  const remind = () => off(`I’ll remind you ${bare(day)}`, () => {
    // one it already does for you again and again keeps going; this is a reminder next to it
    const plan = planOf(id), r = { id: store.repeats.some((x) => x.id === plan && x.car === car.id) ? `later-${plan}` : plan, car: car.id, icon: JOBS[id].icon, t: nameOf(task), kind: id === "registration" ? "form" as const : id === "toll" || id === "recall" ? "check" as const : "visit" as const, book: false, often: "Once" as const, next: day, where: w.visit && !w.none ? (v.where as string) : undefined, before: "The same day" }, same = (x: { id: string; car: number }) => x.id === r.id && x.car === r.car, old = store.repeats.find(same);
    store.setRepeats((l) => [...l.filter((x) => !same(x)), r]);
    return () => store.setRepeats((l) => [...l.filter((x) => !same(x)), ...(old ? [old] : [])]);
  });
  return (
    <AView layout={LinearTransition.duration(260)} style={{ gap: 16 }}>
      <View style={u.between}><View style={{ width: 40, height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><G n={JOBS[id].icon} size={20} /></View><Press label="Close" onPress={onClose}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><G n="close" size={18} /></View></Press></View>
      <View style={{ gap: 6 }}><T s={24} m lh={28}>{WHY[id]?.[0] ?? nameOf(task)}</T><T lh={22} c={C.grey}>{WHY[id]?.[1]}</T></View>
      <AView layout={LinearTransition.duration(240)} style={{ borderRadius: 20, borderCurve: "continuous", backgroundColor: C.soft, paddingHorizontal: 16, overflow: "hidden" }}>
        {f.fields.length > 0 && <>
          <View style={[u.between, edit ? { height: 36, paddingTop: 8, gap: 12 } : { height: 58, paddingTop: 9, gap: 12 }]}>
            <Swap k={String(edit) + f.changed + f.all} style={{ flex: 1 }}><T s={14} m lh={18}>{edit ? w.edit : !f.changed ? w.label : f.all ? `${w.label}, updated` : w.visit ? "Changed for this booking" : "Changed for this one"}</T></Swap>
            {f.just ? <AView key="saved" entering={FadeIn.duration(180)} exiting={FadeOut.duration(200)} accessibilityLiveRegion="polite" style={[u.row, { gap: 5 }]}><G n="check" size={14} /><T s={14} lh={18} c={C.grey}>Saved</T></AView>
              : !edit && <AView key="edit" entering={FadeIn.duration(180)}><Press label={`Edit ${w.edit.toLowerCase()}`} onPress={() => f.show(w.visit ? "when" : f.fields[0].k)}><View style={[u.row, { height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: C.up, paddingHorizontal: 14, gap: 8 }]}><G n="edit" size={13} /><T s={14} m lh={18}>Edit</T></View></Press></AView>}
          </View>
          <View style={{ marginTop: -1 }}><FieldRows f={f} bg={C.up} stack /></View>
        </>}
        {w.asks && <View style={{ paddingVertical: 14, borderTopWidth: f.fields.length ? 1 : 0, borderColor: twin("#DADADA", "rgba(255,255,255,0.12)") }}><T s={15} lh={21}>{w.asks}</T></View>}
      </AView>
      <View style={{ gap: 8 }}>
        <Btn label={w.go} onPress={go} />
        {!edit && <AView entering={FadeIn.duration(200)} style={{ gap: 8 }}>
          <Btn tone="line" label="Remind me later" onPress={remind} />
          <Press scale={0.98} label="Dismiss" onPress={() => off(`${nameOf(task)} removed`)}><View style={{ height: 44, alignItems: "center", justifyContent: "center" }}><T m lh={22}>Dismiss</T></View></Press>
        </AView>}
      </View>
    </AView>
  );
}
