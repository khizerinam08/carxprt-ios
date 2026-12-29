import { ArrowUp } from "./sheetIcons";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CarHeader } from "./CarHeader";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { ProgressiveBlur } from "./ProgressiveBlur";
import { Toggle } from "./Profiles";
import { useCars, type Task, type TaskId } from "./store";
import { C, F } from "./theme";
import { BG, SOFT, T, u, useLift } from "./ui";

/* Tasks (Figma 1690:19196) and one task (1690:19339): what the car is doing for you, apart from the chat.
   When the trial is over it keeps the history and locks new ones (1690:25113). */

const TRAY = "#E3E3E3";
export const JOBS: Record<TaskId, { icon: GlyphName; t: string; steps: string[] }> = {
  tire: { icon: "tires", t: "Tire replacement", steps: ["Find the size", "Compare quotes", "Approve the quote", "Book the visit"] },
  brake: { icon: "service", t: "Brake service booking", steps: ["Find service centers", "Compare prices", "Pick a time", "Confirm"] },
  insurance: { icon: "insurance", t: "Insurance renewal", steps: ["Read your policy", "Compare quotes", "Pick one", "Renew"] },
  registration: { icon: "document", t: "Registration renewal", steps: ["Get your details", "Fill in the form", "Check it", "Pay the DMV"] },
  rotation: { icon: "rotate", t: "Tire rotation", steps: ["Find service centers", "Compare prices", "Pick a time", "Confirm"] },
};
const PIP = { needs: { backgroundColor: C.ink, borderColor: C.ink }, running: { backgroundColor: C.lime, borderColor: C.ink }, ready: { borderColor: "#BDBDBD" }, done: { backgroundColor: C.ink, borderColor: C.ink } };
const Pip = ({ k }: { k: Task["state"] }) => <View style={[{ width: 9, height: 9, borderRadius: 5, borderWidth: 1.2 }, PIP[k]]} />;

export function Tasks({ bottom, onMenu, onCar, onCall, onPressIn, onPressOut }: { bottom: number; onMenu: () => void; onCar: () => void; onCall: () => void; onPressIn: () => void; onPressOut: () => void }) {
  const store = useCars(), { tasks, ended } = store;
  const top = useSafeAreaInsets().top;
  const list = !store.car?.full ? tasks.filter((t) => t.state === "ready") : ended ? [{ id: "brake", state: "done", line: "Booked for 22 Sep" }, { id: "insurance", state: "done", line: "Renewed on 3 Nov" }, ...tasks.filter((t) => t.state === "ready" || t.id === "rotation")] as Task[] : tasks;
  const open = (id: TaskId) => () => store.push({ k: "task", id });
  const start = (id: TaskId) => () => { store.setTask(id, "running", `Step 1 of 4 · ${JOBS[id].steps[0]}`); store.push({ k: "task", id }); };
  const group = (title: string, state: Task["state"], dot?: string) => {
    const rows = list.filter((t) => t.state === state);
    if (!rows.length) return null;
    return (
      <Animated.View key={state} layout={LinearTransition.duration(280)} entering={FadeIn.duration(220)} style={z.tray}>
        <View style={[u.between, { height: 22, paddingHorizontal: 6, marginBottom: 8 }]}><T s={14} m lh={18}>{title}</T>{state !== "ready" && <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: dot ?? C.surface, alignItems: "center", justifyContent: "center" }}><T s={12} m lh={16}>{rows.length}</T></View>}</View>
        <View style={{ borderRadius: 20, backgroundColor: C.surface, paddingHorizontal: 14, paddingVertical: 4 }}>
          {rows.map((t, i) => {
            const j = JOBS[t.id];
            const end = state === "needs" ? <Small ink label="Review" onPress={open(t.id)} /> : state === "ready" ? (ended ? <Small locked label="Start" onPress={() => store.push({ k: "plans" })} /> : <Small label="Start" onPress={start(t.id)} />) : <G n="next" size={18} />;
            return (
              <Press key={t.id} scale={0.985} label={`${j.t}: ${t.line}`} onPress={state === "ready" ? undefined : open(t.id)}>
                <View style={[u.row, { gap: 12, height: 68, borderTopWidth: i ? 1 : 0, borderColor: "#E8E8E8" }]}>
                  <View style={[z.disc, state === "needs" && { backgroundColor: C.ink }]}><G n={j.icon} size={18} color={state === "needs" ? C.lime : C.ink} /></View>
                  <View style={{ flex: 1, gap: 4 }}><T m lh={22} numberOfLines={1}>{j.t}</T><View style={[u.row, { gap: 6 }]}><Pip k={t.state} /><View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{t.line}</T></View></View></View>
                  {end}
                </View>
              </Press>
            );
          })}
        </View>
      </Animated.View>
    );
  };
  const n = list.length, active = list.filter((t) => t.state !== "done" && t.state !== "ready").length;
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView contentContainerStyle={{ paddingTop: top + 112, paddingHorizontal: 16, paddingBottom: bottom + 24, gap: 12 }} showsVerticalScrollIndicator={false} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled">
        {ended && (
          <View style={{ borderRadius: 28, borderCurve: "continuous", backgroundColor: C.ink, padding: 24, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1, gap: 4 }}><T m lh={22} c="#FFF">Your free trial has ended</T><T s={14} lh={18} c="#C8C8C8">Past tasks stay here. Pick a plan to start new ones.</T></View>
            <Press label="See plans" onPress={() => store.push({ k: "plans" })}><View style={{ height: 38, borderRadius: 19, backgroundColor: C.surface, justifyContent: "center", paddingHorizontal: 14 }}><T s={14} m lh={18}>See plans</T></View></Press>
          </View>
        )}
        {group("Needs you", "needs", C.lime)}
        {group("Running", "running")}
        {group(ended ? "Ready to start · needs a plan" : "Ready to start", "ready")}
        {group("History", "done")}
      </ScrollView>
      <ProgressiveBlur height={top + 108} tint={BG} />
      <CarHeader onMenu={onMenu} onCar={onCar} onCall={onCall} onPressIn={onPressIn} onPressOut={onPressOut} sub={ended ? `${list.filter((t) => t.state === "done").length} done` : active ? `${n - list.filter((t) => t.state === "done").length} tasks` : `${n} ready`} />
    </View>
  );
}
function Small({ label, ink, locked, onPress }: { label: string; ink?: boolean; locked?: boolean; onPress: () => void }) {
  return <Press label={label} onPress={onPress}><View style={[u.row, { height: 36, borderRadius: 18, gap: 6, paddingHorizontal: 16, backgroundColor: ink ? C.ink : SOFT }]}>{locked && <G n="lock" size={14} color="#9E9E9E" />}<T s={14} m lh={18} c={ink ? "#FFF" : locked ? "#9E9E9E" : C.ink}>{label}</T></View></Press>;
}

// ── one task: its own little thread, so it never fills up the chat ──
type Line = { me?: boolean; text: string };
const CENTERS = [["Riverside Porsche", "2.4 mi · Mon–Sat, 8 AM–7 PM"], ["Porsche Old Town", "4.1 mi · Mon–Fri, 7 AM–6 PM"]];
export function TaskDetail({ id, onChat }: { id: TaskId; onChat: () => void }) {
  const store = useCars(), job = JOBS[id], task = store.tasks.find((t) => t.id === id);
  const insets = useSafeAreaInsets();
  const lift = useLift(insets.bottom);
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const done0 = task?.state === "done" || store.ended;
  const visit = id === "brake" || id === "rotation";
  const [step, setStep] = useState(done0 ? 4 : id === "tire" ? 2 : 1); // which of the four it's on
  const [pick, setPick] = useState(0);
  const [save, setSave] = useState(true);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [thread, setThread] = useState<Line[]>([{ text: {
    tire: "Your rear left tire is at 3/32, so I asked for quotes. This is the best one that fits your " + (store.car?.name ?? "car") + ".",
    brake: done0 ? "This one’s booked. I’ll remind you the day before." : "I found two service centers nearby. Which one do you prefer?",
    rotation: done0 ? "This one’s booked for Dec 3 at 10:00 AM. I’ll remind you the day before." : "I found two service centers nearby. Which one do you prefer?",
    insurance: done0 ? "Your policy is renewed. The new card is in your records." : "I’m comparing three quotes against your policy ending 7731. I’ll ask before I change anything.",
    registration: "I’ve filled in the Virginia DMV form from your documents. Check it and I’ll send it in.",
  }[id] }]);
  const say = (...l: Line[]) => { setThread((t) => [...t, ...l]); setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 80); };
  const go = (n: number, line: string, ...l: Line[]) => {
    setStep(n); say(...l);
    if (n >= 4) store.setTask(id, "done", line); else store.setTask(id, "running", `Step ${n + 1} of 4 · ${line}`);
  };
  const send = () => {
    const q = text.trim(); if (!q) return;
    setText("");
    const a = /loaner/i.test(q) ? "Yes. Riverside keeps loaner cars, and one is free that week." : /cost|price|much/i.test(q) ? "It’s about $640 for pads and a rotor check. Old Town quoted $710." : /when|long/i.test(q) ? "About two hours. You’d have it back the same day." : "Got it. I’ll keep that in mind for this one.";
    say({ me: true, text: q }); setTimeout(() => say({ text: a }), 700);
  };
  const Tray = ({ icon, t, sub, children }: { icon: GlyphName; t: string; sub: string; children: ReactNode }) => (
    <Animated.View entering={FadeIn.duration(260)} style={[z.tray, { padding: 12, gap: 8 }]}>
      <View style={[u.row, { gap: 10, padding: 2 }]}><View style={[z.disc, { width: 32, height: 32, backgroundColor: C.surface }]}><G n={icon} size={16} /></View><View style={{ flex: 1, gap: 3 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View></View>
      {children}
    </Animated.View>
  );
  const Go = ({ label, on }: { label: string; on: () => void }) => <Press scale={0.98} label={label} onPress={on}><View style={{ height: 48, borderRadius: 14, borderCurve: "continuous", backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><T m lh={22} c="#FFF">{label}</T></View></Press>;
  const Rows = ({ v }: { v: [string, string][] }) => <View style={{ borderRadius: 16, backgroundColor: C.surface, paddingHorizontal: 16 }}>{v.map(([a, b], i) => <View key={a} style={[u.between, { height: 48, borderTopWidth: i ? 1 : 0, borderColor: "#E8E8E8" }]}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22}>{b}</T></View>)}</View>;

  const tray = step >= 4 ? null
    : id === "tire" ? Tray({ icon: "tires", t: "Approve the quote?", sub: "Tire replacement · Required", children: <><Rows v={[["Shop", "Discount Tire"], ["Tire", "Michelin Pilot Sport"], ["Fitted, two tires", "$480"]]} /><Go label="Approve $480" on={() => go(4, "Booked for Dec 12", { me: true, text: "Approve it" }, { text: "Done. Discount Tire has you down for Friday, Dec 12 at 10:00 AM." })} /></> })
    : visit && step === 1 ? Tray({ icon: "place", t: "Where should we book it?", sub: "Service center · Required", children: <>
        {CENTERS.map(([n, s], i) => (
          <Press key={n} scale={0.98} label={n} onPress={() => setPick(i)}>
            <View style={[u.between, { minHeight: 78, borderRadius: 16, backgroundColor: C.surface, paddingHorizontal: 16, borderWidth: 2, borderColor: pick === i ? C.ink : C.surface }]}><View style={{ flex: 1, gap: 4 }}><T m lh={22}>{n}</T><T s={14} lh={18} c={C.grey}>{s}</T></View><View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: pick === i ? 3.5 : 1.5, borderColor: pick === i ? C.ink : "#BDBDBD", backgroundColor: pick === i ? C.lime : C.surface }} /></View>
          </Press>
        ))}
        <Press scale={0.98} label="Save as my preferred service center" onPress={() => setSave(!save)}><View style={[u.between, { height: 46, borderRadius: 16, backgroundColor: C.surface, paddingLeft: 14, paddingRight: 8 }]}><T s={14} lh={18}>Save as my preferred service center</T><View style={{ transform: [{ scale: 0.84 }] }}><Toggle on={save} /></View></View></Press>
        <Go label="Select this location" on={() => { if (save && store.car) store.update(store.car.id, { dealer: CENTERS[pick][0], city: "Alexandria, VA · 2.4 mi away" }); go(2, "Picking a time", { me: true, text: CENTERS[pick][0] }, { text: `${CENTERS[pick][0]} can do these times. The first one fits your mornings.` }); }} />
      </> })
    : visit && step === 2 ? Tray({ icon: "time", t: "When suits you?", sub: "Date and time · Required", children: <>{["Wed, Dec 10 · 9:30 AM", "Fri, Dec 12 · 8:00 AM", "Mon, Dec 15 · 1:00 PM"].map((w) => <Press key={w} scale={0.98} label={w} onPress={() => go(3, "Waiting for your OK", { me: true, text: w }, { text: "That one’s free. Shall I book it?" })}><View style={[u.between, { height: 56, borderRadius: 16, backgroundColor: C.surface, paddingHorizontal: 16 }]}><T m lh={22}>{w}</T><G n="next" size={18} /></View></Press>)}</> })
    : visit ? Tray({ icon: "calendar", t: "Book it?", sub: "Confirm · Required", children: <><Rows v={[["Where", CENTERS[pick][0]], ["What", id === "brake" ? "Brake pads and rotors" : "Tire rotation"], ["Cost", id === "brake" ? "$640" : "$95"]]} /><Go label="Confirm booking" on={() => go(4, "Booked for Dec 10", { me: true, text: "Confirm" }, { text: "You’re all set. I’ll remind you the day before." })} /></> })
    : id === "registration" ? Tray({ icon: "idCard", t: "Is this right?", sub: "Registration · Required", children: <><Rows v={[["Plate", store.car?.plate || "Not added"], ["State", "Virginia"], ["Renews until", "Mar 31, 2027"]]} /><Go label="Looks right" on={() => go(4, "Sent to the DMV", { me: true, text: "Looks right" }, { text: "Sent. The DMV will email you the last step to pay." })} /></> })
    : Tray({ icon: "insurance", t: "Comparing 3 quotes", sub: "In background", children: <Rows v={[["GEICO, yours now", "$148 a month"], ["Progressive", "$131 a month"], ["State Farm", "Waiting"]]} /> });

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView ref={ref} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: insets.top + 128, paddingHorizontal: 16, paddingBottom: 16, gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        {thread.map((l, i) => <Animated.View key={i} entering={FadeIn.duration(220)} style={[z.bubble, l.me && z.mine]}><T lh={22}>{l.text}</T></Animated.View>)}
        {tray}
      </ScrollView>
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, paddingTop: insets.top + 4, backgroundColor: BG, paddingBottom: 8 }}>
        <View style={[u.row, { gap: 8, paddingHorizontal: 16, height: 52 }]}>
          <Press label="Back" onPress={store.pop}><View style={z.round}><G n="back" size={20} /></View></Press>
          <View style={[u.row, { flex: 1, height: 52, borderRadius: 26, backgroundColor: C.surface, gap: 10, paddingHorizontal: 4 }]}><View style={[z.disc, { width: 44, height: 44, borderRadius: 22, backgroundColor: C.ink }]}><G n={job.icon} size={18} color={C.lime} /></View><View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1}>{job.t}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{step >= 4 ? "Done" : `Step ${step + 1} of 4 · ${job.steps[step]}`}</T></View></View>
          <Press label="More" onPress={() => setMenu(!menu)}><View style={z.round}><G n="options" size={20} /></View></Press>
        </View>
        <View style={{ flexDirection: "row", gap: 6, marginHorizontal: 16, marginTop: 12 }}>{[0, 1, 2, 3].map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= step ? C.ink : "#D3D3D3" }} />)}</View>
      </View>
      {menu && (
        <Animated.View entering={FadeIn.duration(140)} style={{ position: "absolute", right: 16, top: insets.top + 60, width: 200, borderRadius: 20, backgroundColor: C.surface, padding: 6, shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } }}>
          {([["chat", "Open the chat", onChat], ["close", "Stop this task", () => { store.setTask(id, "ready", id === "rotation" ? "Due in 1,200 mi" : "Stopped"); store.pop(); }]] as [GlyphName, string, () => void][]).map(([ic, t, on]) => <Press key={t} label={t} onPress={() => { setMenu(false); on(); }}><View style={[u.row, { height: 48, gap: 12, paddingHorizontal: 12 }]}><G n={ic} size={18} /><T lh={22}>{t}</T></View></Press>)}
        </Animated.View>
      )}
      <Animated.View style={[{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 12, backgroundColor: BG }, lift]}>
        <View style={[u.row, { height: 48, borderRadius: 24, backgroundColor: C.surface, gap: 12, paddingHorizontal: 16 }]}>
          <G n="add" size={20} />
          <TextInput value={text} onChangeText={setText} onSubmitEditing={send} submitBehavior="submit" returnKeyType="send" placeholder={visit ? "Ask about this booking…" : "Ask about this task…"} placeholderTextColor="#80807E" style={{ ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 46, padding: 0 }} />
          {text.trim() ? <Press label="Send" onPress={send}><View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", marginRight: -8 }}><ArrowUp size={20} color="#FFF" strokeWidth={2.25} /></View></Press> : <G n="mic" size={20} />}
        </View>
      </Animated.View>
    </View>
  );
}
const z = StyleSheet.create({
  tray: { borderRadius: 28, backgroundColor: TRAY, padding: 12, paddingTop: 16 },
  disc: { width: 40, height: 40, borderRadius: 99, backgroundColor: SOFT, alignItems: "center", justifyContent: "center" },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  bubble: { alignSelf: "flex-start", maxWidth: 300, borderRadius: 22, backgroundColor: TRAY, paddingHorizontal: 16, paddingVertical: 12 },
  mine: { alignSelf: "flex-end", backgroundColor: C.lime },
});
