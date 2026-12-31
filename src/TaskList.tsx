import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, FadeInDown, FadeOut, FadeOutDown, LayoutAnimationConfig, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg from "react-native-svg";
import { AView, Circle, View } from "./Box";
import { CarHeader } from "./CarHeader";
import { G, type GlyphName } from "./Glyph";
import { Button } from "./MyCarCards";
import { useIdeas } from "./Plan";
import { Press } from "./Press";
import { PLAN, bare, dayIn, lineOf, planOf, short, sorted, type Often } from "./repeats";
import { bookedOn, stepOf, stopped, useCars, type Task, type TaskId } from "./store";
import { JOBS, nameOf, nextFor } from "./Tasks";
import { C, twin, styled } from "./theme";
import { EASE, T, u } from "./ui";

/* Tasks (Figma 2250:11496 and 2250:11656, dark 2250:11978 and 2250:12138): plain rows on the page under two tabs.
   Now has what needs you, what it's doing, what it could start and what's done. Scheduled has what comes later: the visits
   it booked and what it does again and again. A task is in one of the two, never both.
   Once the free trial has ended (2265:11495 and 2265:11629, dark 2265:11730 and 2265:11864) it all waits for a plan: Now keeps
   what was under way, Scheduled keeps the dates, and only what's done still opens. */
const GROUPS = [["needs", "Needs you"], ["running", "Running"], ["ready", "Ready to start"], ["done", "Done"]] as const;
type Id = (typeof GROUPS)[number][0] | "paused";
type Coming = { id: string; often: Often; next: string; icon: GlyphName; t: string; sub: string; go: () => void };
const MOVE = LinearTransition.duration(300), IN = FadeIn.duration(220), OUT = FadeOut.duration(160);

type Props = { active: boolean; bottom: number; onAdd: () => void; onOpen: (id: TaskId) => void; onStart: (id: TaskId) => void; onMenu: () => void; onCar: () => void; onCall: () => void; onPressIn: () => void; onPressOut: () => void };

export function Tasks({ active, bottom, onAdd, onOpen, onStart, onMenu, onCar, onCall, onPressIn, onPressOut }: Props) {
  const store = useCars(), { tasks, car, said, setSaid, sched, ended } = store, plans = () => store.push({ k: "plans" }), full = !!car?.full;
  const top = useSafeAreaInsets().top, still = useReducedMotion();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [later, setLater] = useState(false); // which tab
  const [folded, setFolded] = useState<Id[]>(["done"]);
  const turn = (v: boolean) => { setLater(v); ref.current?.scrollTo({ y: 0, animated: false }); };

  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 6000); return () => clearTimeout(t); }, [said]);
  // someone wants to see what's scheduled
  const was = useRef(sched);
  useEffect(() => { if (was.current === sched) return; was.current = sched; turn(true); }, [sched]);

  const list = car ? tasks : [], visits = list.filter((t) => bookedOn(t)), now = list.filter((t) => !bookedOn(t));
  const own = store.repeats.filter((r) => r.car === car?.id);
  // one it's on right now, or already booked, isn't also coming up
  // a paused form or check waits as its date; anything else it was on waits in Now
  const paused = now.filter((t) => (t.state === "needs" || t.state === "running") && !own.some((r) => r.id === planOf(t.id) && r.kind !== "visit"));
  const repeats = own.filter((r) => ![...visits, ...(ended ? paused : now.filter((t) => t.state !== "done"))].some((t) => planOf(t.id) === r.id));
  const coming = sorted<Coming>([
    ...visits.map((t): Coming => ({ id: `visit-${t.id}`, often: "Once", next: dayIn(t.line) ?? "", icon: JOBS[t.id].icon, t: nameOf(t), sub: short(dayIn(t.line) ?? ""), go: () => onOpen(t.id) })),
    ...repeats.map((r) => ({ ...r, sub: ended ? `Was ${lineOf(r).replace("Every", "every")}` : lineOf(r), go: ended ? plans : () => store.push({ k: "repeat", id: r.id }) })),
  ]);
  const done = now.filter((t) => t.state === "done");
  const groups: { id: Id; name: string; l: Task[] }[] = (ended ? [{ id: "paused" as const, name: "Paused", l: paused }, { id: "done" as const, name: "Done", l: done }] : GROUPS.map(([id, name]) => ({ id, name, l: now.filter((t) => t.state === id) }))).filter((g) => g.l.length);
  const ideas = useIdeas().filter((k) => !list.some((t) => planOf(t.id) === k)).slice(0, 4);
  const fold = (id: Id) => { if (id === "done" && folded.includes(id)) setTimeout(() => ref.current?.scrollToEnd({ animated: !still }), 60); /* bring it into view */ setFolded((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])); };

  const row = (t: Task) => {
    const n = JOBS[t.id].steps.length, at = stepOf(t, n), r = own.find((x) => x.id === planOf(t.id));
    const end = ended ? (t.state === "running" ? <T s={14} lh={18} c={C.grey}>{at} of {n}</T> : null)
      : t.state === "needs" ? <Small t={nextFor(t)} main onPress={() => onOpen(t.id)} />
      : t.state === "running" ? <T s={14} lh={18} c={C.grey}>{at} of {n}</T>
      : t.state === "ready" ? <Small t="Start" onPress={() => onStart(t.id)} />
      : !PLAN[planOf(t.id)] ? null
      : r ? <Press label={`Next one ${bare(r.next)}`} onPress={() => store.push({ k: "repeat", id: r.id })}><View style={{ height: 44, justifyContent: "center" }}><T s={14} lh={18} c={C.grey}>Next {bare(r.next)}</T></View></Press>
      : <Small t={stopped(t) ? "Schedule" : "Schedule next"} onPress={() => store.setArrange({ id: planOf(t.id), last: dayIn(t.line), canceled: stopped(t) })} />;
    return <Row key={t.id} icon={t.state === "running" ? <Ring v={at / n} /> : JOBS[t.id].icon} t={nameOf(t)} sub={t.line} end={end} onPress={ended && t.state !== "done" ? plans : () => onOpen(t.id)} />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={ref} contentContainerStyle={{ paddingTop: top + 110, paddingHorizontal: 24, paddingBottom: bottom + (said ? 104 : 40) }} showsVerticalScrollIndicator={false} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled">
        <View style={[u.row, { gap: 8 }]}>
          {["Now", "Scheduled"].map((t, i) => {
            const on = later === !!i;
            return <Press key={t} outer={{ flex: 1 }} label={`${t}${on ? ", showing" : ""}`} onPress={() => turn(!!i)}><View style={[z.tab, { backgroundColor: on ? C.ink : C.surface }]}><T s={14} m lh={18} c={on ? C.onInk : C.ink}>{t}</T></View></Press>;
          })}
        </View>
        {ended && (
          <View style={{ marginTop: 32 }}>
            <T s={20} m lh={24} accessibilityRole="header">{later ? "Your tasks are paused" : "Your free trial has ended"}</T>
            <T lh={22} c={C.grey} style={{ marginTop: 4, marginBottom: 16 }}>{later ? "I saved your dates. Pick a plan to restart." : "Pick a plan and I’ll carry on."}</T>
            <Button tone="main" h={48} label="See plans" onPress={plans} />
          </View>
        )}
        <AView key={later ? "later" : "now"} entering={still || !active ? undefined : IN} style={{ marginTop: later && coming.length ? 16 : 24 }}>
          <LayoutAnimationConfig skipEntering>
            {!later && groups.map((g, i) => {
              const shut = folded.includes(g.id);
              return (
                <AView key={g.id} layout={still ? undefined : MOVE} entering={IN} exiting={OUT} style={{ marginTop: i ? 12 : 0 }}>
                  <Head t={g.name} n={g.l.length} shut={shut} onPress={() => fold(g.id)} />
                  {!shut && g.l.map((t) => <AView key={t.id} layout={still ? undefined : MOVE} entering={IN} exiting={OUT}>{row(t)}</AView>)}
                </AView>
              );
            })}
            {!later && full && !folded.includes("done") && groups.some((g) => g.id === "done") && <AView key="history" layout={still ? undefined : MOVE} entering={IN}><Press label="See all history" outer={{ alignSelf: "flex-start" }} onPress={() => store.push({ k: "activity" })}><View style={{ height: 48, justifyContent: "center" }}><T s={14} m lh={18} style={{ textDecorationLine: "underline" }}>See all history</T></View></Press></AView>}
            {!later && !groups.length && !ended && <Nothing key="empty" t="Nothing to do yet" sub={car ? "Ask me for something and it’ll show up here." : "Add your car and I’ll start looking after it."} />}

            {later && coming.map((r) => <AView key={r.id} layout={still ? undefined : MOVE} exiting={OUT}><Row icon={r.icon} t={r.t} sub={r.sub} onPress={r.go} /></AView>)}
            {later && !coming.length && !ended && (
              <View key="none">
                <Nothing t="Nothing scheduled yet" sub={car ? "Tell me what comes around again and I’ll take care of it." : "Add your car first and I’ll take care of what comes around again."} />
                {!!car && ideas.length > 0 && <View style={{ marginTop: 16 }}><Head t="Good ones to start with" />{ideas.map((k) => <Row key={k} icon={PLAN[k].icon} t={PLAN[k].t} sub={PLAN[k].tip} onPress={() => store.setArrange({ id: k })} />)}</View>}
              </View>
            )}
            {later && !!car && !ended && <AView key="add" layout={still ? undefined : MOVE} style={{ marginTop: coming.length || ideas.length ? 16 : 24 }}><Press scale={0.98} label="Add something to repeat" onPress={onAdd}><View style={z.add}><G n="add" size={14} /><T m lh={22}>Add something to repeat</T></View></Press></AView>}
          </LayoutAnimationConfig>
        </AView>
      </ScrollView>
      <LinearGradient pointerEvents="none" colors={[C.bg, C.bg, C.bg + "00"]} locations={[0, 0.88, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: top + 106 }} />
      <LinearGradient pointerEvents="none" colors={[C.bg + "00", C.bg, C.bg]} locations={[0, 36 / (bottom + 44), 1]} style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: bottom + 44 }} />
      {said && (
        <AView key={said.t} entering={still ? IN : FadeInDown.duration(260)} exiting={still ? OUT : FadeOutDown.duration(180)} accessibilityLiveRegion="polite" style={[z.said, { bottom: bottom + 8 }]}>
          <T s={15} lh={20} c={C.onInk} style={{ flex: 1 }}>{said.t}</T>
          <Press label="Undo" onPress={() => { said.undo(); setSaid(null); }}><View style={{ height: 44, paddingHorizontal: 14, justifyContent: "center" }}><T s={15} m lh={20} c={twin(C.lime, C.onInk)}>Undo</T></View></Press>
        </AView>
      )}
      <CarHeader onMenu={onMenu} onCar={onCar} onCall={onCall} onPressIn={onPressIn} onPressOut={onPressOut} />
    </View>
  );
}

function Head({ t, n, shut, onPress }: { t: string; n?: number; shut?: boolean; onPress?: () => void }) {
  const body = <View style={[u.row, { height: 38, gap: 8, marginBottom: -6 }]}><T lh={22} c={C.grey} accessibilityRole="header">{t}{n ? ` · ${n}` : ""}</T>{onPress && <Arrow shut={!!shut} />}</View>;
  return onPress ? <Press scale={0.985} label={`${t}, ${n}, ${shut ? "show" : "hide"}`} onPress={onPress}>{body}</Press> : body;
}
// 76 from one row to the next. The row and its button are two things to tap
function Row({ icon, t, sub, end, onPress }: { icon: GlyphName | ReactNode; t: string; sub: string; end?: ReactNode; onPress: () => void }) {
  return (
    <View style={[u.row, { gap: 12, height: 76 }]}>
      <Press scale={0.985} label={`${t}: ${sub}`} onPress={onPress} outer={{ flex: 1 }}>
        <View style={[u.row, { gap: 16, height: 64 }]}>
          <View style={{ width: 24, alignItems: "center" }}>{typeof icon === "string" ? <G n={icon as GlyphName} size={20} color={C.grey} /> : icon}</View>
          <View style={{ flex: 1, gap: 4 }}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{t}</T><T s={14} lh={18} c={C.grey} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{sub}</T></View>
        </View>
      </Press>
      {end}
    </View>
  );
}
const Small = ({ t, main, onPress }: { t: string; main?: boolean; onPress: () => void }) => <Press label={t} onPress={onPress}><View style={[z.btn, { backgroundColor: main ? C.ink : C.surface }]}><T s={14} m lh={18} c={main ? C.onInk : C.ink} maxFontSizeMultiplier={1.3}>{t}</T></View></Press>;
const Nothing = ({ t, sub }: { t: string; sub: string }) => <View style={{ paddingTop: 8, gap: 4 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View>;
// how far along it is
const LEN = 2 * Math.PI * 9.7;
const Ring = ({ v }: { v: number }) => <Svg width={22} height={22} viewBox="0 0 22 22" fill="none"><Circle cx={11} cy={11} r={9.7} stroke={C.knob} strokeWidth={2.6} /><Circle cx={11} cy={11} r={9.7} stroke={C.ink} strokeWidth={2.6} strokeDasharray={[LEN * v, LEN]} transform="rotate(-90 11 11)" /></Svg>;
function Arrow({ shut }: { shut: boolean }) {
  const p = useSharedValue(shut ? 1 : 0);
  useEffect(() => { p.value = withTiming(shut ? 1 : 0, { duration: 220, easing: EASE }); }, [shut]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 * p.value}deg` }] }));
  return <AView style={a}><G n="open" size={16} color={C.grey} /></AView>;
}

const z = styled(() => StyleSheet.create({
  tab: { height: 48, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  btn: { height: 40, borderRadius: 20, paddingHorizontal: 18, alignItems: "center", justifyContent: "center" },
  add: { height: 48, borderRadius: 14, borderCurve: "continuous", borderWidth: 1, borderColor: C.edge, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  said: { position: "absolute", left: 14, right: 14, minHeight: 54, borderRadius: 27, backgroundColor: C.ink, flexDirection: "row", alignItems: "center", paddingLeft: 20, paddingRight: 8 },
}));
