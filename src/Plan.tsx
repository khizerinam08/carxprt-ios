import { useState } from "react";
import { View } from "./Box";
import { useAgentCtx } from "./Agent";
import { GREENS } from "./Fields";
import { G } from "./Glyph";
import { Press } from "./Press";
import { Chip } from "./Rows";
import { PLAN, choices, planOf, will } from "./repeats";
import { useCars } from "./store";
import { C } from "./theme";
import { Btn, T, u } from "./ui";

/* Scheduling something in the chat (flow "Tasks, Now and Scheduled"): what, how often, then what it will do */
const card = () => ({ borderRadius: 24, borderCurve: "continuous" as const, backgroundColor: C.tray, padding: 16, gap: 12 });
const panel = () => ({ borderRadius: 16, borderCurve: "continuous" as const, backgroundColor: C.up, paddingHorizontal: 16 });
// what isn't scheduled yet, most useful first
export const useIdeas = () => { const s = useCars(); return ["rotation", "filter", "fluid", "battery", "tolls", "registration"].filter((k) => !s.repeats.some((r) => r.id === k && r.car === s.car?.id) && !s.tasks.some((t) => planOf(t.id) === k && t.state !== "done" && t.state !== "ready")); };

export function PlanPick({ id }: { id: number }) {
  const a = useAgentCtx(), done = a.answered(id), now = useIdeas(), [l] = useState(() => now.slice(0, 4));
  return (
    <View style={[card(), { padding: 8 }]}><View style={panel()}>{l.map((k, i) => (
      <Press key={k} scale={0.985} label={PLAN[k].t} onPress={done ? undefined : () => a.script.plan.pick(id, k)}>
        <View style={[u.row, { minHeight: 62, gap: 12, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}><G n={PLAN[k].icon} size={20} /><View style={{ flex: 1 }}><T m lh={22}>{PLAN[k].t}</T><T s={14} lh={18} c={C.grey}>{PLAN[k].tip}</T></View>{!done && <G n="next" size={18} color={C.grey} />}</View>
      </Press>
    ))}</View></View>
  );
}
export function OftenPick({ id }: { id: number }) {
  const a = useAgentCtx(), done = a.answered(id), r = a.msgs.find((m) => m.id === id)?.r ?? "";
  if (done) return null;
  return <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{[...choices(r).filter((_, i, l) => (PLAN[r] ? !i || i > l.length - 3 : i < 3)), "Once" as const].map((o) => <Chip key={o} t={o === "Once" ? "Just once" : o} bg={C.surface} on={false} onPress={() => a.script.plan.often(id, r, o, o === "Once" ? "Just once" : o)} />)}</View>;
}
export function Planned({ id }: { id: number }) {
  const a = useAgentCtx(), s = useCars(), k = a.msgs.find((m) => m.id === id)?.r, r = s.repeats.find((x) => x.id === k && x.car === s.car?.id);
  return (
    <View style={card()}>
      <View style={[u.row, { gap: 12 }]}><View style={{ flex: 1, gap: 2 }}><T s={18} m lh={24}>{r ? `${r.t} scheduled` : "Not scheduled anymore"}</T><T s={15} lh={21} c={C.grey}>{r ? will(r) : "You took this one off."}</T></View><View style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: r ? GREENS.soft() : C.up }}><G n={r ? "check" : "close"} size={20} color={r ? GREENS.ink() : C.grey} /></View></View>
      {r && <>
        <View style={panel()}>{([["Repeats", r.often === "Once" ? "Just this once" : r.often], ...(r.where ? [["I use", r.where]] : [])] as [string, string][]).map(([a, b], i) => <View key={a} style={[u.between, { minHeight: 48, gap: 12, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22} numberOfLines={1} style={{ flexShrink: 1 }}>{b}</T></View>)}</View>
        <View style={{ flexDirection: "row", gap: 8 }}><Btn outer={{ flex: 1 }} tone="line" label="Edit" onPress={() => s.setArrange({ id: r.id, edit: true })} /><Btn outer={{ flex: 1.4 }} label="See in Scheduled" onPress={s.showSched} /></View>
      </>}
    </View>
  );
}
