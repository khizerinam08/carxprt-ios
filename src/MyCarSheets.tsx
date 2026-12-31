import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View } from "./Box";
import { Tread } from "./Art";
import { daysTo, mon, useEvents, useToday } from "./Calendar";
import { G, type GlyphName } from "./Glyph";
import { Button, Months, RECORDS, type CardActions, type SheetId } from "./MyCarCards";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { bookedOn, num, useCars } from "./store";
import { C, styled, twin } from "./theme";
import { T, Tick, u } from "./ui";

/* The details behind each My car card (Figma 1690:31783, 31941, 32115, 32287, 32471, 32649) */

const Soft = ({ children, style }: { children: ReactNode; style?: object }) => <View style={[{ backgroundColor: C.soft, borderRadius: 20, padding: 16 }, style]}>{children}</View>;
const Prog = ({ v, color = C.ink }: { v: number; color?: string }) => <View style={{ height: 6, borderRadius: 3, backgroundColor: twin("#E0E0E0", "#484848"), overflow: "hidden" }}><View style={{ width: `${v * 100}%`, height: 6, borderRadius: 3, backgroundColor: color }} /></View>;
const Row = ({ icon, t, sub, end }: { icon: GlyphName; t: string; sub: string; end?: ReactNode }) => (
  <View style={[u.row, { gap: 14 }]}><View style={s.disc}><G n={icon} size={20} /></View><View style={{ flex: 1, gap: 6 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View>{end}</View>
);
const Fine = () => <Tick size={22} />;
const Pair = ({ a, b }: { a: string; b: string }) => <View style={[u.between, { marginTop: 14, marginBottom: 12 }]}><T s={20} m lh={24}>{a}</T><T s={14} lh={18} c={C.grey}>{b}</T></View>;

const HEAD: Record<SheetId, [string, string]> = {
  brakes: ["Front brake pads", "They’re nearly worn out, so it’s best not to wait."],
  cover: ["I found a better warranty", "I compared 3. This one covers me the longest."],
  papers: ["Registration and insurance", "I’ll remind you 30 days before either one runs out."],
  warranties: ["Warranties", "I’ll check these before you pay for a repair."],
  events: ["Events", "Booked visits go by date, the rest by miles."],
  health: ["Car health", "Everything I checked looks good."],
  records: ["Records", "6 saved. They help show what your car is worth."],
  money: ["Money", "What you’ve spent, and what your car could sell for."],
};

export function MyCarSheet({ id, onClose, a }: { id: SheetId | null; onClose: () => void; a: CardActions }) {
  const store = useCars();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [last, setLast] = useState<SheetId>("brakes"); // what's inside stays while it slides away
  useEffect(() => { if (id) setLast(id); }, [id]);
  const k = id ?? last;
  const then = (fn: () => void) => () => { onClose(); fn(); };
  const plans = then(() => store.push({ k: "plans" }));
  const act = (label: string, q: string, tone: "main" | "line") => store.ended ? <Button h={48} tone={tone} label="See plans" onPress={plans} /> : <Button h={48} tone={tone} label={label} onPress={then(() => a.ask(q))} />;
  const rot = bookedOn(store.tasks.find((t) => t.id === "rotation"));
  const service = useEvents().find((e) => e.t === "20k service"), odo = store.car?.miles ?? 18420, milesTo = (n: number) => (n > odo ? `${num(n - odo)} mi left` : "Due now");
  const today = useToday(), regDays = daysTo(today, { y: 2027, m: 2, d: 31 }), insMonths = Math.floor(daysTo(today, { y: 2027, m: 5, d: 14 }) / 30.4);
  const body = {
    brakes: () => <>
      <Soft><View style={u.between}><T s={24} m lh={28}>3 mm left</T><T s={14} lh={18} c={C.grey}>of 10 mm</T></View><View style={{ marginTop: 14 }}><Prog v={0.3} /></View></Soft>
      <Soft><View style={u.between}><T lh={22}>Brake pads and rotor check</T><T m lh={22}>Est. $640</T></View></Soft>
      {act("Book it", "Find a slot for my brake pads", "main")}
    </>,
    cover: () => <>
      <Soft><Row icon="coverage" t="Factory warranty" sub="Repairs, but not brakes or tires" /><Pair a="Until Mar 2028" b="What I have now" /><Prog v={0.4} /></Soft>
      <Soft><Row icon="coverage" t="Extended warranty" sub="Repairs, brakes and electronics" /><Pair a="Until Mar 2031" b="$1,890 once" /><Prog v={1} /></Soft>
      {act("Get it for me", "Get me the extended warranty", "main")}
      <Button h={48} label="Not now" onPress={onClose} />
    </>,
    papers: () => <>
      <Soft><Row icon="idCard" t="Registration" sub="Virginia · every 12 months" /><Pair a={`${regDays} days left`} b="Expires Mar 31" /><Prog v={regDays / 365} /></Soft>
      <Soft><Row icon="insurance" t="Insurance" sub="Policy ending 7731" /><Pair a={`${insMonths} months left`} b="Renews Jun 14" /><Prog v={insMonths / 12} /></Soft>
      {act("Renew registration now", "Renew my registration", "line")}
    </>,
    warranties: () => <>
      <Soft><Row icon="coverage" t="Factory warranty" sub="Repairs, but not brakes or tires" /><Pair a="31,580 mi left" b="Ends Mar 2028" /><Prog v={0.63} /></Soft>
      <Soft><Row icon="battery" t="Battery warranty" sub="The high-voltage battery" /><Pair a="81,580 mi left" b="Ends Mar 2032" /><Prog v={0.82} /></Soft>
      <Button label="Add a plan" onPress={then(a.receipt)} />
    </>,
    events: () => <>
      {([["tires", "Tire rotation", rot ? `Booked for ${[rot.day, rot.time].filter(Boolean).join(", ")}` : `Next at ${num(19620)} mi`, milesTo(19620)], ...(service && !service.done ? [["service", service.t, `Booked for ${mon(service.m)} ${service.d}, ${service.time}`, milesTo(20000)]] : [])] as [GlyphName, string, string, string][]).map(([ic, t, sub, left]) => <Soft key={t}><Row icon={ic} t={t} sub={sub} /><View style={{ marginTop: 14, marginBottom: 14 }}><Prog v={0.16} /></View><T s={14} lh={18} c={C.grey}>{left}</T></Soft>)}
      <View style={{ gap: 20 }}>{store.ended || !a.rotate ? act("Book tire rotation", "Book my tire rotation", "main") : <Button h={48} tone="main" label={rot ? "Change booking" : "Book tire rotation"} onPress={then(a.rotate)} />}<Button h={48} label="Update mileage" onPress={then(() => store.push({ k: "driving" }))} /></View>
    </>,
    health: () => <>
      <View style={{ flexDirection: "row", gap: 10, height: 244 }}>
        <Soft style={{ flex: 1 }}>
          <View style={u.between}><T s={14} lh={18} c={C.grey}>Tire tread</T><Fine /></View><T s={20} m lh={24}>2 years left</T>
          <View style={{ position: "absolute", left: 0, right: 0, bottom: 12, height: 140, alignItems: "center" }}><View style={{ width: 163, height: 140, transform: [{ scale: 0.9 }] }}><Tread x={0} y={0} /></View></View>
        </Soft>
        <View style={{ flex: 1, gap: 10 }}>
          <Soft style={{ flex: 1, justifyContent: "space-between" }}><View><View style={u.between}><T s={14} lh={18} c={C.grey}>Battery health</T><Fine /></View><T s={20} m lh={24}>96%</T></View><Prog v={0.96} /><T s={14} lh={18} c={C.grey}>Checked Sep 22</T></Soft>
          <Soft style={{ flex: 1, justifyContent: "space-between" }}><View><View style={u.between}><T s={14} lh={18} c={C.grey}>Recalls</T><Fine /></View><T s={20} m lh={24}>None open</T></View><T s={14} lh={18} c={C.grey}>Checked Nov 11</T></Soft>
        </View>
      </View>
      <Soft><T s={14} lh={18} c={C.grey}>Each number is how much tread is left, in 32nds of an inch. Under 4/32, it’s time to replace.</T></Soft>
    </>,
    records: () => <>
      <Soft style={{ gap: 32 }}>{RECORDS.map(([ic, t, sub]) => <Press key={t} label={t} scale={0.98} onPress={then(() => store.push({ k: "activity" }))}><Row icon={ic} t={t} sub={sub} end={<G n="next" size={18} />} /></Press>)}</Soft>
      <Button h={48} tone="main" label="Add receipt" onPress={then(a.receipt)} />
      <Button h={48} label="See all 6" onPress={then(() => store.push({ k: "activity" }))} />
    </>,
    money: () => <>
      <Soft><T s={14} lh={18} c={C.grey}>Spent in 2026</T><T s={24} m lh={28} style={{ marginTop: 12, marginBottom: 14 }}>$1,609</T><Months /></Soft>
      <Soft style={{ gap: 12 }}><T s={14} lh={18} c={C.grey}>Trade-in estimate</T><T s={24} m lh={28}>$82,300</T><Prog v={0.5} /><View style={u.between}><T s={14} lh={18} c={C.grey}>$78,900 low</T><T s={14} lh={18} c={C.grey}>$85,700 high</T></View></Soft>
      <Button h={48} label="List your car" onPress={then(() => a.ask("What is my car worth?"))} />
    </>,
  }[k];
  return (
    <Sheet open={!!id} onClose={onClose}>
      <ScrollView style={{ maxHeight: height - insets.top - 60 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 12, gap: 20 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
        <View style={{ gap: 8 }}><T s={24} m lh={28}>{HEAD[k][0]}</T><T lh={22} c={C.grey}>{HEAD[k][1]}</T></View>
        {body()}
      </ScrollView>
    </Sheet>
  );
}
const s = styled(() => StyleSheet.create({ disc: { width: 40, height: 40, borderRadius: 20, backgroundColor: twin(C.surface, C.soft), alignItems: "center", justifyContent: "center" } }));
