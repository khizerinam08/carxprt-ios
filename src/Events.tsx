import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions } from "react-native";
import { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { Calendar, daysTo, eventOn, mon, useEvents, useToday, type Event } from "./Calendar";
import { G } from "./Glyph";
import { Glass } from "./Glass";
import { BurgerIcon } from "./icons";
import { Button, type SheetId } from "./MyCarCards";
import { Press } from "./Press";
import { ProgressiveBlur } from "./ProgressiveBlur";
import { useCars } from "./store";
import { C, styled, twin } from "./theme";
import { T, u } from "./ui";

/* Events (Figma 2086:11247): the month, what's coming up and what's done. It opens from the side menu and covers the
   pages under the chat bar; picking a tab slides it away. Tapping a date opens the same details as in My car. */
export function Events({ open, at, bottom, onMenu, onAdd, onSheet }: { open: boolean; at: SharedValue<number>; bottom: number; onMenu: () => void; onAdd: () => void; onSheet: (s: SheetId) => void }) {
  const store = useCars(), { car } = store, all = useEvents(), today = useToday();
  const { width } = useWindowDimensions();
  const top = useSafeAreaInsets().top;
  const ref = useRef<any>(null);
  const [run, setRun] = useState(0); // each visit starts at the top, on this month
  useEffect(() => { if (open) { setRun((n) => n + 1); ref.current?.scrollTo({ y: 0, animated: false }); } }, [open]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, 1 - at.value) * width }] }));
  const known = !!car?.full;
  const line = (e: Event) => e.done ?? (e.sheet === "papers" ? `Renew it in ${daysTo(today, e)} days` : [e.at, e.time].filter(Boolean).join(" · "));
  const list = (title: string, rows: Event[]) => (
    <>
      <T s={24} m lh={28} style={{ marginTop: 32, marginBottom: 14, marginLeft: 4, letterSpacing: -0.4 }}>{title}</T>
      <View style={[z.card, { paddingVertical: 8 }]}>
        {rows.map((e, i) => (
          <Press key={e.t} scale={0.985} label={`${e.t}, ${mon(e.m)} ${e.d}, ${line(e)}`} onPress={() => onSheet(e.sheet)}>
            <View style={[u.row, { height: 76, gap: 20 }]}>
              {i > 0 && <View style={{ position: "absolute", left: 60, right: 0, top: 0, height: 1, backgroundColor: twin("#EEEEEE", C.line) }} />}
              <View style={{ width: 40, alignItems: "center", gap: 2 }}><T s={12} lh={16} c={C.grey}>{mon(e.m)}</T><T s={20} m lh={24}>{e.d}</T></View>
              <View style={{ flex: 1, gap: 4 }}><T m lh={22} numberOfLines={1}>{e.t}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{line(e)}</T></View>
              <G n="next" size={16} />
            </View>
          </Press>
        ))}
      </View>
    </>
  );
  return (
    <AView style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }, slide]} pointerEvents={open ? "auto" : "none"} accessibilityElementsHidden={!open} aria-hidden={!open}>
      <ScrollView ref={ref} contentContainerStyle={{ paddingTop: top + 76, paddingHorizontal: 16, paddingBottom: bottom + 24 }} showsVerticalScrollIndicator={false}>
        <View style={[z.card, { paddingTop: 16, paddingBottom: 20 }]}><Calendar key={run} events={known} quiet gap={16} onDay={(y, m, d) => { const e = eventOn(all, y, m, d); if (e) onSheet(e.sheet); }} /></View>
        {known ? <>{list("Coming up", all.filter((e) => !e.done))}{list("Done", all.filter((e) => e.done))}</> : (
          <View style={[z.card, { marginTop: 12, paddingVertical: 20 }]}>
            <T s={24} m lh={28}>Nothing due yet</T>
            <T lh={22} c={C.grey} style={{ marginTop: 4, marginBottom: 16 }}>{!car ? "Add your car and I’ll keep track of what’s next." : car.miles == null ? "Add your mileage and I’ll work out what’s next." : "Add your last service and I’ll work out what’s next."}</T>
            <Button tone="main" label={!car ? "Add your car" : car.miles == null ? "Add mileage" : "Update mileage"} onPress={() => store.push(car ? { k: "driving", id: car.id } : { k: "add" })} />
          </View>
        )}
      </ScrollView>
      <ProgressiveBlur height={top + 72} tint={C.bg} />
      <View pointerEvents="box-none" style={[z.head, { top: top + 10 }]}>
        <Press onPress={onMenu} label="Open menu"><Glass style={z.round} interactive tint={C.glass}><BurgerIcon /></Glass></Press>
        <T s={18} m lh={24}>Events</T>
        <Press onPress={onAdd} label="Add an event"><Glass style={z.round} interactive tint={C.glass}><G n="add" size={18} /></Glass></Press>
      </View>
    </AView>
  );
}
const z = styled(() => StyleSheet.create({
  card: { borderRadius: 36, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 20 },
  head: { position: "absolute", left: 16, right: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
