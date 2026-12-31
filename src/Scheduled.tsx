import { useEffect, useState } from "react";
import { ScrollView } from "react-native";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { Plain } from "./Ask";
import { Sheet } from "./Overlays";
import { Option, Pencil, Row, RowCard, Said } from "./Rows";
import { BEFORE, NOW, PLACES, PLAN, after, does, short, weekday, type Repeat } from "./repeats";
import { useCars } from "./store";
import { C } from "./theme";
import { Btn, Swap, T, TopBar, useTop } from "./ui";

/* A scheduled task (Figma 2125:13131), and changing how it’s done (13255, 13367). The list is in TaskList */
const day = (s: string) => short(s).replace(/^\w+, /, "");
type Part = "where" | "before";
const WILL = { visit: "book it", form: "start it", check: "check", mine: "remind you" };
export function RepeatPage({ id, onNow }: { id: string; onNow: (r: Repeat) => void }) {
  const store = useCars(), insets = useSafeAreaInsets(), top = useTop();
  const live = store.repeats.find((x) => x.id === id && x.car === store.car?.id);
  const [r, keep] = useState(live); // keeps its words while the page slides away
  useEffect(() => { if (live) keep(live); }, [live]);
  const [part, setPart] = useState<Part | null>(null), [stop, setStop] = useState(false);
  if (!r) return null;
  const set = (p: Partial<Repeat>) => store.setRepeats((l) => l.map((x) => (x.id === r.id && x.car === r.car ? { ...x, ...p } : x)));
  // back on the list first, so you see it leave, and you can take it back there
  const halt = () => {
    setStop(false); store.showSched(); setTimeout(store.pop, 220);
    setTimeout(() => {
      store.setRepeats((l) => l.filter((x) => !(x.id === r.id && x.car === r.car)));
      store.setSaid({ t: r.often === "Once" ? "I won’t do this one" : "I won’t repeat this anymore", undo: () => store.setRepeats((l) => (l.some((x) => x.id === r.id && x.car === r.car) ? l : [...l, r])) });
    }, 750);
  };
  const pen = (t: string, p: Part) => <Pencil label={`Change ${t}`} onPress={() => setPart(p)} />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, padding: 20, gap: 2 }}>
          <T s={15} lh={20} c={C.grey}>{r.next === NOW ? "I’m booking it" : `I’ll ${r.book ? WILL[r.kind] : "remind you"}`}</T>
          <Swap k={r.next + r.often}><T s={28} m lh={34}>{r.often === "Every week" ? `Every ${weekday(r.next)}` : r.next === NOW ? "Today at 10 AM" : short(r.next)}</T></Swap>
          {!!PLAN[r.id]?.tip && <T s={15} lh={21} c={C.grey} style={{ marginTop: 4 }}>{PLAN[r.id].tip}</T>}
        </View>
        {r.skipped && <Said t={`Skipped ${day(r.skipped)}. Next one is ${day(r.next)}.`} onUndo={() => set({ next: r.skipped, skipped: undefined })} />}
        <AView layout={LinearTransition.duration(280)} style={{ gap: 12 }}>
        <RowCard>
          <Row first t="What I do" v={does(r)} />
          <Row t="How often" v={r.often === "Every week" ? `Every ${weekday(r.next)}` : r.often === "Once" ? "Just this once" : r.often} />
          {r.where && <Row t={r.kind === "visit" ? "I use" : "Where"} v={r.where} end={r.kind === "visit" ? pen("where", "where") : undefined} />}
          {r.kind !== "check" && r.kind !== "mine" && <Row t="I’ll remind you" v={r.before} end={pen("when I remind you", "before")} />}
        </RowCard>
        <Btn label="Edit" onPress={() => store.setArrange({ id: r.id, edit: true })} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          {r.kind !== "mine" && <Btn outer={{ flex: 1 }} tone="white" label="Do it now" onPress={() => onNow(r)} />}
          {r.often !== "Once" && !r.skipped && <AView style={{ flex: 1 }} entering={FadeIn.duration(220)} exiting={FadeOut.duration(160)}><Btn tone="white" label="Skip this time" onPress={() => set({ next: after(r), skipped: r.next })} /></AView>}
        </View>
        <Plain label="Stop this" onPress={() => setStop(true)} />
        </AView>
      </ScrollView>
      <TopBar onBack={store.pop} title={r.t} />
      <ChangeRepeat r={r} part={part} onClose={() => setPart(null)} onSave={(p) => { set(p); setPart(null); }} />
      <Sheet open={stop} onClose={() => setStop(false)}>
        <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 8, gap: 12 }}>
          <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>Stop this?</T><T lh={22} c={C.grey}>{r.kind === "mine" ? "I won’t remind you anymore." : "I won’t do it by myself anymore. You can still ask me any time."}</T></View>
          <Btn label="Stop it" onPress={halt} />
          <Btn tone="line" label="Keep it" onPress={() => setStop(false)} />
        </View>
      </Sheet>
    </View>
  );
}
function ChangeRepeat({ r, part, onClose, onSave }: { r: Repeat; part: Part | null; onClose: () => void; onSave: (p: Partial<Repeat>) => void }) {
  const insets = useSafeAreaInsets();
  const [d, setD] = useState(r), [was, setWas] = useState<Part>("where");
  useEffect(() => { if (part) { setD(r); setWas(part); } }, [part]);
  return (
    <Sheet open={!!part} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 8, gap: 12 }}>
        <T s={24} m lh={28} style={{ marginBottom: 4 }}>{was === "where" ? "Where should I book it?" : "When should I remind you?"}</T>
        {(was === "where" ? [...new Set([r.where!, ...PLACES])] : BEFORE).map((x) => <Option key={x} t={x} on={(was === "where" ? d.where : d.before) === x} onPress={() => setD(was === "where" ? { ...d, where: x } : { ...d, before: x })} />)}
        <Btn label="Save" onPress={() => onSave({ where: d.where, before: d.before })} />
      </View>
    </Sheet>
  );
}
