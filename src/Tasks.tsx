import { AView, View, TextInput } from "./Box";
import { ArrowUp } from "./sheetIcons";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { FadeIn, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { Toggle } from "./Profiles";
import { CANCELED, REG, stepOf, stopped, useCars, type Task, type TaskId } from "./store";
import { C, F, twin, styled } from "./theme";
import { Glass, GlassDot } from "./Glass";
import { T, u, useLift } from "./ui";

/* One task (1690:19339): what the car is doing for you, apart from the chat */

export const JOBS: Record<TaskId, { icon: GlyphName; t: string; steps: string[] }> = {
  tire: { icon: "tires", t: "Tire replacement", steps: ["Find the size", "Compare quotes", "Approve the quote", "Book the visit"] },
  recall: { icon: "view", t: "Recall check", steps: ["Ask the maker", "Read the answer", "Tell you"] },
  toll: { icon: "highway", t: "Toll invoice", steps: ["Read the plate", "Look for tolls", "Your OK", "Paid"] },
  filter: { icon: "service", t: "Cabin filter", steps: ["Find the part", "Compare prices", "Pick a time", "Confirm"] },
  brake: { icon: "service", t: "Brake service", steps: ["Find service centers", "Compare prices", "Pick a time", "Confirm"] },
  registration: { icon: "dmv", t: "Registration renewal", steps: ["Get your details", "Fill in the form", "Pay the DMV", "Done"] },
  fluid: { icon: "service", t: "Brake fluid change", steps: ["Find a time", "Check your week", "Your OK", "Booked"] },
  battery: { icon: "battery", t: "12V battery test", steps: ["Find a time", "Check your week", "Your OK", "Done"] },
  rotation: { icon: "tires", t: "Tire rotation", steps: ["Find service centers", "Compare prices", "Pick a time", "Confirm"] },
};
// what you do next on one that needs you, in one word
export const nextFor = (t: Task) => (t.id === "toll" || t.line === REG.pay ? "Pay" : t.id !== "registration" ? "Review" : t.line === REG.check ? "Check" : t.line === REG.agree || t.scene ? "Open" : "Answer");
export const nameOf = (t: Task) => (t.id === "toll" && t.state === "running" ? "Toll check" : t.id === "brake" && t.state === "running" ? "Brake service booking" : JOBS[t.id].t); // it's only an invoice once there is one

/* One that needs you, as a card in the "things need you" sheet (2124:11175). The page itself is in TaskList */
export function TaskRow({ t, bg, onPress }: { t: Task; bg: string; onPress: () => void }) {
  return (
    <Press scale={0.985} label={`${nameOf(t)}: ${t.line}`} onPress={onPress}>
      <View style={[u.row, { gap: 12, borderRadius: 20, borderCurve: "continuous", backgroundColor: bg, padding: 12 }]}>
        <View style={[z.disc, { backgroundColor: C.ink }]}><G n={JOBS[t.id].icon} size={18} color={C.onInkLime} /></View>
        <View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1}>{nameOf(t)}</T><T s={14} lh={18} c={C.grey} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{t.line}</T></View>
        <Press label={nextFor(t)} onPress={onPress}><View style={{ height: 36, borderRadius: 18, justifyContent: "center", paddingHorizontal: 16, backgroundColor: C.ink }}><T s={14} m lh={18} c={C.onInk}>{nextFor(t)}</T></View></Press>
      </View>
    </Press>
  );
}

// ── one task: its own little thread, so it never fills up the chat ──
type Line = { me?: boolean; text: string };
const CENTERS = [["Riverside Porsche", "2.4 mi · Mon–Sat, 8 AM–7 PM"], ["Porsche Old Town", "4.1 mi · Mon–Fri, 7 AM–6 PM"]];
export function TaskDetail({ id, onChat, onPay }: { id: TaskId; onChat: () => void; onPay: (id: TaskId) => void }) {
  const store = useCars(), job = JOBS[id], task = store.tasks.find((t) => t.id === id);
  const insets = useSafeAreaInsets();
  const lift = useLift(insets.bottom);
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const done0 = task?.state === "done" || store.ended;
  const visit = id === "brake" || id === "rotation";
  const [step, setStep] = useState(done0 ? 4 : id === "tire" || id === "registration" || task?.state === "needs" ? 2 : Math.max(visit ? 1 : 0, stepOf(task, job.steps.length) - 1)); // which of the four it's on
  const [pick, setPick] = useState(0);
  const [save, setSave] = useState(true);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const off = stopped(task);
  const [thread, setThread] = useState<Line[]>([{ text: off ? "You stopped this one. Nothing was booked or paid." : {
    tire: "Your rear left tire is at 3/32, so I asked for quotes. This is the best one that fits your " + (store.car?.name ?? "car") + ".",
    brake: done0 ? "This one’s booked. I’ll remind you the day before." : task?.state === "needs" || step === 2 ? `${CENTERS[0][0]} can do these times. The first one fits your mornings.` : step === 3 ? "That one’s free. Shall I book it?" : "I found two service centers nearby. Which one do you prefer?",
    rotation: done0 ? `This one’s booked. ${task?.line.replace("Booked for ", "It’s on ") ?? ""}. I’ll remind you the day before.` : "I found two service centers nearby. Which one do you prefer?",
    filter: `This one’s booked. ${task?.line.replace("Booked for ", "It’s on ")}. I’ll remind you the day before.`,
    battery: task?.line.startsWith("Booked") ? `This one’s booked. ${task.line.replace("Booked for ", "It’s on ")}. I’ll remind you the day before.` : "The 12V battery passed on November 21. Nothing to do.",
    fluid: `This one’s booked. ${task?.line.replace("Booked for ", "It’s on ")}. I’ll remind you the day before.`,
    toll: done0 ? "This one’s paid. The receipt is in your records." : task?.state === "needs" ? "I found one toll on my plate. Is it okay to pay it?" : "I’m checking my plate for tolls. I’ll ask before I pay anything.",
    recall: done0 ? "Nothing open. You’re all set." : `I’m asking ${store.car?.make ?? "the maker"} if I have any open recalls. I’ll tell you if one needs a visit.`,
    registration: done0 ? "Your registration is renewed. It’s good until March 31, 2027." : "The Virginia DMV has the form. Nothing is paid until you say so.",
  }[id] }]);
  const say = (...l: Line[]) => { setThread((t) => [...t, ...l]); setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 80); };
  const go = (n: number, line: string, news: string | undefined, ...l: Line[]) => {
    setStep(n); say(...l);
    if (n >= 4) store.setTask(id, "done", line, { news, end: id === "toll" ? "Paid" : undefined }); else store.setTask(id, "running", line, { at: n / 4 });
  };
  // the dealer's site finished it, or you stopped it there
  useEffect(() => { if (step < 4 && !store.ended && task?.state === "done") { setStep(4); say({ text: off ? "Okay, I stopped. Nothing is booked." : "You’re all set. I’ll remind you the day before." }); } }, [task?.state]);
  const send = () => {
    const q = text.trim(); if (!q) return;
    setText("");
    const a = /loaner/i.test(q) ? "Yes. Riverside keeps loaner cars, and one is free that week." : /cost|price|much/i.test(q) ? "It’s about $640 for pads and a rotor check. Old Town quoted $710." : /when|long/i.test(q) ? "About two hours. You’d have it back the same day." : "Got it. I’ll keep that in mind for this one.";
    say({ me: true, text: q }); setTimeout(() => say({ text: a }), 700);
  };
  const Tray = ({ icon, t, sub, children }: { icon: GlyphName; t: string; sub: string; children: ReactNode }) => (
    <AView entering={FadeIn.duration(260)} style={[z.tray, { padding: 12, gap: 8 }]}>
      <View style={[u.row, { gap: 10, padding: 2 }]}><View style={[z.disc, { width: 32, height: 32, backgroundColor: C.up }]}><G n={icon} size={16} /></View><View style={{ flex: 1, gap: 3 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View></View>
      {children}
    </AView>
  );
  const Go = ({ label, on }: { label: string; on: () => void }) => <Press scale={0.98} label={label} onPress={on}><View style={{ height: 48, borderRadius: 14, borderCurve: "continuous", backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><T m lh={22} c={C.onInk}>{label}</T></View></Press>;
  const Rows = ({ v }: { v: [string, string][] }) => <View style={{ borderRadius: 16, backgroundColor: C.up, paddingHorizontal: 16 }}>{v.map(([a, b], i) => <View key={a} style={[u.between, { height: 48, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22}>{b}</T></View>)}</View>;

  const tray = step >= 4 ? null
    : id === "tire" ? Tray({ icon: "tires", t: "Approve the quote?", sub: "Tire replacement · Required", children: <><Rows v={[["Shop", "Discount Tire"], ["Tire", "Michelin Pilot Sport"], ["Fitted, two tires", "$480"]]} /><Go label="Approve $480" on={() => go(4, "Booked for Dec 12", "Tires booked, Dec 12", { me: true, text: "Approve it" }, { text: "Done. Discount Tire has you down for Friday, Dec 12 at 10:00 AM." })} /></> })
    : visit && step === 1 ? Tray({ icon: "place", t: "Where should we book it?", sub: "Service center · Required", children: <>
        {CENTERS.map(([n, s], i) => (
          <Press key={n} scale={0.98} label={n} onPress={() => setPick(i)}>
            <View style={[u.between, { minHeight: 78, borderRadius: 16, backgroundColor: C.up, paddingHorizontal: 16, borderWidth: 2, borderColor: pick === i ? C.ink : C.up }]}><View style={{ flex: 1, gap: 4 }}><T m lh={22}>{n}</T><T s={14} lh={18} c={C.grey}>{s}</T></View><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: pick === i ? 3.5 : 1.5, borderColor: pick === i ? C.radioOn : C.radioFaint, backgroundColor: pick === i ? C.lime : C.hole }} /></View>
          </Press>
        ))}
        <Press scale={0.98} label="Save as my preferred service center" onPress={() => setSave(!save)}><View style={[u.between, { height: 46, borderRadius: 16, backgroundColor: C.up, paddingLeft: 14, paddingRight: 8 }]}><T s={14} lh={18}>Save as my preferred service center</T><View style={{ transform: [{ scale: 0.84 }] }}><Toggle on={save} /></View></View></Press>
        <Go label="Select this location" on={() => { if (save && store.car) store.update(store.car.id, { dealer: CENTERS[pick][0], city: "Alexandria, VA · 2.4 mi away" }); go(2, "Finding a time", undefined, { me: true, text: CENTERS[pick][0] }, { text: `${CENTERS[pick][0]} can do these times. The first one fits your mornings.` }); }} />
      </> })
    : visit && step === 2 ? Tray({ icon: "time", t: "When suits you?", sub: "Date and time · Required", children: <>{["Wed, Dec 10 · 9:30 AM", "Fri, Dec 12 · 8:00 AM", "Mon, Dec 15 · 1:00 PM"].map((w) => <Press key={w} scale={0.98} label={w} onPress={() => go(3, "Waiting for your OK", undefined, { me: true, text: w }, { text: "That one’s free. Shall I book it?" })}><View style={[u.between, { height: 56, borderRadius: 16, backgroundColor: C.up, paddingHorizontal: 16 }]}><T m lh={22}>{w}</T><G n="next" size={18} /></View></Press>)}</> })
    : visit ? Tray({ icon: "calendar", t: "Book it?", sub: "Confirm · Required", children: <><Rows v={[["Where", CENTERS[pick][0]], ["What", id === "brake" ? "Brake pads and rotors" : "Tire rotation"], ["Cost", id === "brake" ? "$640" : "$95"]]} /><Go label="Confirm booking" on={() => { say({ me: true, text: "Confirm" }); store.push({ k: "site", at: "person", task: id }); }} /></> })
    : id === "registration" ? Tray({ icon: "idCard", t: "Ready to pay", sub: "Virginia DMV · Needs your OK", children: <><Rows v={[["Plate", store.car?.plate || store.papers.plate || "Not added"], ["Good until", "Mar 31, 2027"], ["1 year", "$45"]]} /><Go label="Pay $45" on={() => onPay(id)} /></> })
    : id === "toll" && step === 2 ? Tray({ icon: "highway", t: "Toll invoice", sub: "Needs your OK", children: <><Rows v={[["Amount", "$12.40"], ["Due", "Jan 8"]]} /><Go label="Pay $12.40" on={() => onPay(id)} /></> })
    : null;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={ref} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 128, paddingHorizontal: 16, paddingBottom: 16, gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {thread.map((l, i) => <AView key={i} entering={FadeIn.duration(220)} style={[z.bubble, l.me && z.mine]}><T lh={22} c={l.me ? C.onLime : C.ink}>{l.text}</T></AView>)}
        {tray}
      </ScrollView>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, paddingTop: insets.top + 4, backgroundColor: C.bg, paddingBottom: 8 }}>
        <View style={[u.row, { gap: 8, paddingHorizontal: 16, height: 52 }]}>
          <Press label="Back" onPress={store.pop}><GlassDot><G n="back" size={20} /></GlassDot></Press>
          <View style={[u.row, { flex: 1, height: 52, borderRadius: 26, backgroundColor: C.surface, gap: 10, paddingHorizontal: 4 }]}><View style={[z.disc, { width: 44, height: 44, borderRadius: 22, backgroundColor: C.ink }]}><G n={job.icon} size={18} color={C.onInkLime} /></View><View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1}>{job.t}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{off ? "Canceled" : step >= 4 ? "Done" : `Step ${step + 1} of 4 · ${job.steps[step]}`}</T></View></View>
          <Press label="More" onPress={() => setMenu(!menu)}><GlassDot><G n="options" size={20} /></GlassDot></Press>
        </View>
        <View style={{ flexDirection: "row", gap: 6, marginHorizontal: 16, marginTop: 12 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.ink : twin("#D3D3D3", "#484848") }} />)}</View>
      </View>
      {menu && (
        <AView entering={ZoomIn.duration(180)} style={{ position: "absolute", right: 16, top: insets.top + 60, width: 200, transformOrigin: "right top" }}><Glass tint={C.bar} style={{ borderRadius: 20, padding: 6, shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } }}>
          {([["chat", "Open the chat", onChat], ["close", "Stop this task", () => { store.setTask(id, "done", "You stopped this one", CANCELED); store.pop(); }]] as [GlyphName, string, () => void][]).map(([ic, t, on]) => <Press key={t} label={t} onPress={() => { setMenu(false); on(); }}><View style={[u.row, { height: 48, gap: 12, paddingHorizontal: 12 }]}><G n={ic} size={18} /><T lh={22}>{t}</T></View></Press>)}
        </Glass></AView>
      )}
      <AView style={[{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 12, backgroundColor: C.bg }, lift]}>
        <View style={[u.row, { height: 48, borderRadius: 24, backgroundColor: C.surface, gap: 12, paddingHorizontal: 16 }]}>
          <G n="add" size={20} />
          <TextInput value={text} onChangeText={setText} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" placeholder={visit ? "Ask about this booking…" : "Ask about this task…"} placeholderTextColor={twin("#80807E", "#9A9A9A")} style={{ ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 46, padding: 0 }} />
          {text.trim() ? <Press label="Send" onPress={send}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", marginRight: -8 }}><ArrowUp size={20} color={C.onInk} strokeWidth={2.25} /></View></Press> : <G n="mic" size={20} />}
        </View>
      </AView>
    </View>
  );
}
const z = styled(() => StyleSheet.create({
  tray: { borderRadius: 28, borderCurve: "continuous", backgroundColor: C.tray, padding: 8, paddingTop: 12 },
  disc: { width: 40, height: 40, borderRadius: 99, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  bubble: { alignSelf: "flex-start", maxWidth: 300, borderRadius: 22, backgroundColor: C.tray, paddingHorizontal: 16, paddingVertical: 12 },
  mine: { alignSelf: "flex-end", backgroundColor: C.lime },
}));
