import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View } from "./Box";
import { forgetInvite } from "./Buyer";
import { Sheet } from "./Overlays";
import { Toggle } from "./Profiles";
import { ScrollView } from "react-native-gesture-handler";
import { Press } from "./Press";
import { Chip } from "./Rows";
import { NOW } from "./repeats";
import { REG, TASKS, TOLL, myTurn, useCars } from "./store";
import { JOBS } from "./Tasks";
import { C, twin } from "./theme";
import { T, u } from "./ui";

/* Prototype only, not in Figma: hold the account button in the menu to see the states you can't get to by tapping */
export function StatesSheet({ open, onClose, onScene }: { open: boolean; onClose: () => void; onScene: (k: string) => void }) {
  const store = useCars();
  const insets = useSafeAreaInsets();
  const today = store.repeats.some((r) => r.id === "rotation" && r.car === store.car?.id && r.next === NOW);
  const rows: [string, boolean, () => void][] = [
    ["My rotation gets booked today", today, () => { if (today && !store.tasks.some((t) => t.id === "rotation")) store.putTask(TASKS.find((t) => t.id === "rotation")!); if (!today) store.dropTask("rotation"); store.setRepeats((l) => l.map((r) => (r.id === "rotation" && r.car === store.car?.id ? { ...r, next: today ? "2026-02-02" : NOW, skipped: undefined } : r))); }],
    ["Free trial has ended", store.ended, () => store.setPlan(store.ended ? "trial" : "ended")],
    ["Registration due soon", store.due, () => store.setDue(!store.due)],
    ["Some cards didn’t load", store.failed, () => store.setFailed(!store.failed)],
    ["Away from the app for a day", store.dayOff, () => store.setDayOff(!store.dayOff)],
    ["No cars yet", !store.car, () => (store.car ? [...store.cars].forEach((c) => store.remove(c.id)) : store.reset())],
  ];
  // finishes what's running first, then what needs you, so you can watch each of the four animations
  const next = store.tasks.find((t) => t.state === "running") ?? store.tasks.find((t) => t.state === "needs");
  const wants = store.tasks.find((t) => t.state === "running") ?? store.tasks.find((t) => t.state === "ready");
  // what can go wrong while it renews or pays (2127:11291 to 2127:13456). Each one plays in the chat
  const scenes: [string, string][] = [["Two tolls to pay first", "tolls"], ["The DMV said no", "no"], ["We stopped halfway", "halfway"], ["Their page closed", "closed"], ["Their site is down", "down"], ["A question I can’t answer", "question"], ["Another owner on the title", "owner"], ["Link request ran out", "linkOut"], ["They won’t take Link", "linkNo"], ["Video saved from our call", "call"]];
  const acts: [string, () => void][] = [
    ["Finish a task", () => next && store.setTask(next.id, "done", "Done just now", { news: `${JOBS[next.id].t} is done` })],
    ["Have a task need you", () => wants && store.setTask(wants.id, "needs", wants.id === "brake" ? "Pick a time" : wants.id === "toll" ? TOLL : wants.id === "recall" ? "One recall to look at" : "Check it")],
    ["Suggest a toll and my registration", () => { store.setTask("toll", "ready", TOLL); store.setTask("registration", "ready", "Due Mar 31"); }],
    ["Your turn, 7 min left", () => store.setTask("registration", "needs", REG.agree, myTurn())],
    ["Forget my license number", () => store.setPapers({ license: undefined })],
    ["Show the Owner mode popup again", forgetInvite], ["Replay Get started", store.startIntro], ["Start over", store.reset],
  ];
  return (
    <Sheet open={open} onClose={onClose}>
      <ScrollView style={{ maxHeight: 620 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 12, gap: 16 }}>
        <View style={{ gap: 6 }}><T s={24} m lh={28}>Prototype states</T><T lh={22} c={C.grey}>Not part of the app. For looking at screens you can’t reach by tapping. Version: Jan 1, buyer mode and glass.</T></View>
        <View style={{ borderRadius: 20, backgroundColor: C.soft, paddingHorizontal: 16 }}>
          {rows.map(([t, on, flip], i) => <Press key={t} scale={0.98} label={t} onPress={flip}><View style={[u.between, { height: 56, borderTopWidth: i ? 1 : 0, borderColor: twin("#E4E4E4", "#3B3B3B") }]}><T lh={22}>{t}</T><Toggle on={on} /></View></Press>)}
        </View>
        <T m lh={22}>Registration, payments and videos</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{scenes.map(([t, k]) => <Chip key={k} t={t} on={false} onPress={() => { onClose(); setTimeout(() => onScene(k), 280); }} />)}</View>
        {acts.map(([t, on]) => <Press key={t} scale={0.98} label={t} onPress={() => { onClose(); setTimeout(on, 280); }}><View style={[u.btn, { height: 48, borderRadius: 14, backgroundColor: C.soft }]}><T m lh={22}>{t}</T></View></Press>)}
      </ScrollView>
    </Sheet>
  );
}
