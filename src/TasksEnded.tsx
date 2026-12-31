import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { StyleSheet, TextInput } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, FadeInDown, FadeOut, FadeOutDown, LayoutAnimationConfig, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { AView, View } from "./Box";
import { CarHeader } from "./CarHeader";
import { GREENS } from "./Fields";
import { G, type GlyphName } from "./Glyph";
import { useIdeas } from "./Plan";
import { Press } from "./Press";
import { PLAN, bare, dayIn, planOf, sorted, will, type Repeat } from "./repeats";
import { stopped, useCars, type Task, type TaskId } from "./store";
import { JOBS, nameOf, nextFor } from "./Tasks";
import { C, F, twin, styled } from "./theme";
import { Btn, EASE, T, u } from "./ui";

/* Tasks once the free trial has ended. It keeps the look from before Dec 31 until Figma has a new one: one switch at the top. Now has what needs you, what it's doing, what it could start
   and what's done; Scheduled has what it will do later. A task is in one of the two, never both. */
const GROUPS = [["needs", "Needs you"], ["running", "In progress"], ["ready", "Ready to start"], ["done", "Done"]] as const;
type Id = (typeof GROUPS)[number][0];
const MOVE = LinearTransition.duration(300), IN = FadeIn.duration(220), OUT = FadeOut.duration(160);
const AMBER = () => twin("#FFCB5C", "#FFD479"), BLACK = "#141414";

export type Props = { active: boolean; bottom: number; onAdd: () => void; onOpen: (id: TaskId) => void; onStart: (id: TaskId) => void; onMenu: () => void; onCar: () => void; onCall: () => void; onPressIn: () => void; onPressOut: () => void };
export function TasksEnded({ active, bottom, onAdd, onOpen, onStart, onMenu, onCar, onCall, onPressIn, onPressOut }: Props) {
  const store = useCars(), { tasks, ended, car, said, setSaid, sched } = store, full = !!car?.full;
  const top = useSafeAreaInsets().top, still = useReducedMotion();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const [later, setLater] = useState(false); // which side of the switch
  const [folded, setFolded] = useState<Id[]>(["done"]);
  const [find, setFind] = useState<string | null>(null); // what you're searching for; null when you're not
  const q = find?.trim().toLowerCase() ?? "";
  const up = (animated = true) => ref.current?.scrollTo({ y: 0, animated });
  const turn = (v: boolean) => { setLater(v); up(false); };

  useEffect(() => { if (!active) setFind(null); }, [active]);
  useEffect(() => { if (!said) return; const t = setTimeout(() => setSaid(null), 6000); return () => clearTimeout(t); }, [said]);
  // someone wants to see what's scheduled
  const was = useRef(sched);
  useEffect(() => { if (was.current === sched) return; was.current = sched; setFind(null); turn(true); }, [sched]);

  const list = !car ? [] : ended && full ? [{ id: "brake", state: "done", line: "Booked for Sep 22" }, { id: "toll", state: "done", line: "Paid on Nov 3" }, ...tasks.filter((t) => t.id === "rotation"), { id: "registration", state: "ready", line: "Due Mar 31" }] as Task[] : tasks;
  const live = list.filter((t) => t.state !== "done"), own = store.repeats.filter((r) => r.car === car?.id);
  const nextOf = (t: Task) => own.find((r) => r.id === planOf(t.id));
  const repeats = sorted(own.filter((r) => !live.some((t) => planOf(t.id) === r.id)));
  const hits = (n: string) => n.toLowerCase().includes(q);
  const groups = GROUPS.map(([id, name]) => ({ id, name, l: list.filter((t) => t.state === id && hits(nameOf(t))) })).filter((g) => g.l.length);
  const found = repeats.filter((r) => hits(r.t)), searching = find !== null;
  const ideas = useIdeas();
  const needs = ended ? 0 : list.filter((t) => t.state === "needs").length;
  const fold = (id: Id) => { if (id === "done" && folded.includes(id)) setTimeout(() => ref.current?.scrollToEnd({ animated: !still }), 60); /* bring it into view */ setFolded((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])); };
  const again = (t: Task) => (ended ? store.push({ k: "plans" }) : store.setArrange({ id: planOf(t.id), last: dayIn(t.line), canceled: stopped(t) }));

  const row = (t: Task, i: number) => {
    const r = t.state === "done" ? nextOf(t) : undefined, off = stopped(t), lock = ended && t.state === "ready";
    const press = () => (lock ? store.push({ k: "plans" }) : onOpen(t.id));
    const end = t.state === "needs" ? <Small t={nextFor(t)} bg={AMBER()} c={BLACK} onPress={press} />
      : t.state === "running" ? <G n="next" size={18} color={C.grey} />
      : t.state === "ready" ? <Small t="Start" icon={lock ? "lock" : undefined} bg={lock ? C.soft : C.ink} c={lock ? C.grey : C.onInk} onPress={() => (lock ? press() : onStart(t.id))} />
      : !PLAN[planOf(t.id)] ? null
      : r ? <Press label={`Next one ${bare(r.next)}`} onPress={() => store.push({ k: "repeat", id: r.id })}><View style={[u.row, { height: 44, gap: 6 }]}>{r.often !== "Once" && <Loop />}<T s={14} m lh={18}>{bare(r.next)}</T></View></Press>
      : <Small t={off ? "Schedule" : "Schedule next"} bg={C.soft} c={C.ink} onPress={() => again(t)} />;
    const disc = t.state === "needs" ? { bg: AMBER(), n: JOBS[t.id].icon, c: BLACK } : t.state === "done" ? (off ? { bg: C.soft, n: "close" as const, c: C.grey } : { bg: GREENS.soft(), n: "check" as const, c: GREENS.ink() }) : { bg: C.soft, n: JOBS[t.id].icon, c: C.ink };
    return <Row key={t.id} first={!i || t.state === "needs"} disc={disc} t={nameOf(t)} sub={t.line} dot={t.state === "running"} end={end} onPress={press} />;
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView ref={ref} contentContainerStyle={{ paddingTop: top + 122, paddingHorizontal: 20, paddingBottom: bottom + (said ? 104 : 40) }} showsVerticalScrollIndicator={false} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {searching ? (
          <AView key="find" entering={IN} style={z.find}>
            <G n="search" size={20} color={C.grey} />
            <TextInput autoFocus value={find} onChangeText={setFind} placeholder="Search tasks" placeholderTextColor={twin("#80807E", "#9A9A9A")} returnKeyType="search" autoCorrect={false} style={{ ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 46, padding: 0 }} />
            <Press label="Close search" onPress={() => setFind(null)}><View style={z.hit}><G n="close" size={20} color={C.grey} /></View></Press>
          </AView>
        ) : (
          <AView key="switch" entering={IN} style={[u.row, { gap: 8 }]}>
            <Switch at={later ? 1 : 0} onPick={(i) => turn(!!i)} needs={needs} later={repeats.length} />
            {!!car && <Press label="Search tasks" onPress={() => { setFind(""); up(); }}><View style={z.search}><G n="search" size={20} /></View></Press>}
          </AView>
        )}
        {ended && !searching && (
          <View style={z.ended}>
            <View style={{ gap: 4 }}><T m lh={22} c={twin("#FFF", C.ink)}>Your free trial has ended</T><T s={14} lh={18} c={twin("#C8C8C8", C.grey)}>Your tasks and dates are saved.</T></View>
            <Press outer={{ alignSelf: "flex-start" }} label="See plans" onPress={() => store.push({ k: "plans" })}><View style={[z.btn, { backgroundColor: twin("#FFFFFF", C.ink) }]}><T s={14} m lh={18} c={C.onLime}>See plans</T></View></Press>
          </View>
        )}
        <AView key={searching ? "all" : later ? "later" : "now"} entering={still ? undefined : IN} style={{ marginTop: 6 }}>
          <LayoutAnimationConfig skipEntering>
            {(searching || !later) && groups.map((g) => {
              const shut = !searching && folded.includes(g.id);
              return (
                <AView key={g.id} layout={still ? undefined : MOVE} entering={IN} exiting={OUT} style={{ marginTop: 6 }}>
                  <Head t={g.name} n={g.l.length} shut={shut} onPress={searching ? undefined : () => fold(g.id)} />
                  {!shut && (g.id === "needs" ? <View style={{ gap: 6 }}>{g.l.map((t, i) => <AView key={t.id} layout={still ? undefined : MOVE} exiting={OUT} style={[z.card, { backgroundColor: twin("#FCF1D3", "#2A2212") }]}>{row(t, i)}</AView>)}</View>
                    : <View style={z.card}>{g.l.map(row)}</View>)}
                </AView>
              );
            })}
            {!searching && !later && full && !ended && !folded.includes("done") && <AView key="history" layout={still ? undefined : MOVE} entering={IN}><Press label="See all history" outer={{ alignSelf: "center" }} onPress={() => store.push({ k: "activity" })}><View style={{ height: 48, justifyContent: "center" }}><T s={15} m lh={20} style={{ textDecorationLine: "underline" }}>See all history</T></View></Press></AView>}
            {(searching ? found.length > 0 : later && repeats.length > 0) && (
              <AView key="later" layout={still ? undefined : MOVE} style={{ marginTop: 6 }}>
                <Head t={searching ? "Scheduled" : ended ? "Paused" : "Coming up"} n={(searching ? found : repeats).length} />
                <View style={z.card}>{(searching ? found : repeats).map((r, i) => <Row key={r.id} first={!i} disc={{ bg: C.soft, n: r.icon, c: C.ink }} t={r.t} sub={ended ? wasOn(r) : will(r)} end={<View style={[u.row, { gap: 10 }]}>{r.often !== "Once" && <Loop />}{!ended && <G n="next" size={18} color={C.grey} />}</View>} onPress={ended ? undefined : () => store.push({ k: "repeat", id: r.id })} />)}</View>
              </AView>
            )}
            {!searching && later && !repeats.length && (
              <View key="none" style={{ marginTop: 14, gap: 6 }}>
                <View style={[z.card, { padding: 20, gap: 4 }]}><T s={18} m lh={24}>Nothing scheduled yet</T><T s={15} lh={21} c={C.grey}>{car ? "Tell me what comes around again and I’ll take care of it." : "Add your car first and I’ll take care of what comes around again."}</T></View>
                {!!car && !ended && ideas.length > 0 && <View><Head t="Good ones to start with" /><View style={z.card}>{ideas.slice(0, 4).map((k, i) => <Row key={k} first={!i} disc={{ bg: C.soft, n: PLAN[k].icon, c: C.ink }} t={PLAN[k].t} sub={PLAN[k].tip} end={<View style={[u.row, { gap: 10 }]}><Loop /><G n="next" size={18} color={C.grey} /></View>} onPress={() => store.setArrange({ id: k })} />)}</View></View>}
              </View>
            )}
            {!searching && later && !!car && !ended && <AView key="add" layout={still ? undefined : MOVE} style={{ marginTop: 14 }}><Btn tone="white" h={52} icon={<G n="add" size={18} />} label="Schedule something" onPress={onAdd} /></AView>}
            {!searching && !later && !groups.length && <View key="empty" style={[z.card, { padding: 20, gap: 4, marginTop: 14 }]}><T s={18} m lh={24}>Nothing to do yet</T><T s={15} lh={21} c={C.grey}>{car ? "Ask me for something and it’ll show up here." : "Add your car and I’ll start looking after it."}</T></View>}
          </LayoutAnimationConfig>
          {!!q && !groups.length && !found.length && <AView entering={IN} style={{ paddingTop: 18 }}><T lh={22} c={C.grey}>No tasks match that.</T></AView>}
        </AView>
      </ScrollView>
      <LinearGradient pointerEvents="none" colors={[C.bg, C.bg, C.bg + "00"]} locations={[0, 0.88, 1]} style={{ position: "absolute", top: 0, left: 0, right: 0, height: top + 116 }} />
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
const wasOn = (r: Repeat) => `Was ${r.often === "Every week" ? r.often.toLowerCase() : bare(r.next)}`;

// Now with how many need you, and Scheduled with how many are coming
function Switch({ at, onPick, needs, later }: { at: number; onPick: (i: number) => void; needs: number; later: number }) {
  const x = useSharedValue(at), w = useSharedValue(0), still = useReducedMotion();
  useEffect(() => { x.value = still ? at : withTiming(at, { duration: 240, easing: EASE }); }, [at]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * w.value }], width: w.value }));
  return (
    <View style={z.switch}>
      <View style={{ flex: 1, flexDirection: "row" }} onLayout={(e) => { w.value = e.nativeEvent.layout.width / 2; }}>
        <AView style={[z.pill, pill]} />
        {["Now", "Scheduled"].map((t, i) => {
          const on = at === i, n = i ? later : needs, c = on ? C.onInk : C.ink;
          return (
            <Press key={t} outer={{ flex: 1 }} label={`${t}${n ? `, ${n}${i ? "" : n === 1 ? " needs you" : " need you"}` : ""}${on ? ", showing" : ""}`} onPress={() => onPick(i)}>
              <View style={[u.row, { height: 40, justifyContent: "center", gap: 8 }]}><T s={15} m lh={20} c={c}>{t}</T>{n > 0 && (i ? <T s={14} lh={18} c={c} style={{ opacity: 0.8 }}>{n}</T> : <View style={z.count}><T s={12} m lh={16} c={BLACK}>{n}</T></View>)}</View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}
function Head({ t, n, shut, onPress }: { t: string; n?: number; shut?: boolean; onPress?: () => void }) {
  const body = <View style={[u.between, { minHeight: 44, paddingHorizontal: 4 }]}><View style={[u.row, { gap: 6 }]}><T m lh={22} accessibilityRole="header">{t}</T>{!!n && <T lh={22} c={C.grey}>{n}</T>}</View>{onPress && <Arrow shut={!!shut} />}</View>;
  return onPress ? <Press scale={0.985} label={`${t}, ${n}, ${shut ? "show" : "hide"}`} onPress={onPress}>{body}</Press> : body;
}
function Row({ first, disc, t, sub, dot, end, onPress }: { first?: boolean; disc: { bg: string; n: GlyphName; c: string }; t: string; sub: string; dot?: boolean; end?: ReactNode; onPress?: () => void }) {
  const words = (
    <View style={[u.row, { gap: 12, paddingVertical: 10, minHeight: 62 }]}>
      <View style={[z.disc, { backgroundColor: disc.bg }]}><G n={disc.n} size={18} color={disc.c} /></View>
      <View style={{ flex: 1 }}><T m lh={21} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{t}</T><View style={[u.row, { gap: 6 }]}>{dot && <View style={z.dot} />}<T s={14} lh={19} c={C.grey} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86} style={{ flexShrink: 1 }}>{sub}</T></View></View>
    </View>
  );
  // the row and its button are two things to tap
  return <View style={[u.row, { gap: 8, paddingLeft: 14, paddingRight: 10, borderTopWidth: first ? 0 : 1, borderColor: C.div }]}><View style={{ flex: 1 }}>{onPress ? <Press scale={0.985} label={`${t}: ${sub}`} onPress={onPress}>{words}</Press> : words}</View>{end}</View>;
}
const Small = ({ t, bg, c, icon, onPress }: { t: string; bg: string; c: string; icon?: GlyphName; onPress: () => void }) => <Press label={t} onPress={onPress}><View style={[z.btn, { backgroundColor: bg }]}>{icon && <G n={icon} size={14} color={c} />}<T s={14} m lh={18} c={c} maxFontSizeMultiplier={1.3}>{t}</T></View></Press>;
// it repeats
const Loop = ({ size = 16 }: { size?: number }) => <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={C.grey} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessibilityLabel="Repeats"><Path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" /></Svg>;
function Arrow({ shut }: { shut: boolean }) {
  const p = useSharedValue(shut ? 1 : 0);
  useEffect(() => { p.value = withTiming(shut ? 1 : 0, { duration: 220, easing: EASE }); }, [shut]);
  const a = useAnimatedStyle(() => ({ transform: [{ rotate: `${-90 * p.value}deg` }] }));
  return <AView style={a}><G n="open" size={18} color={C.grey} /></AView>;
}

const z = styled(() => StyleSheet.create({
  hit: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  find: { flexDirection: "row", alignItems: "center", height: 48, borderRadius: 24, backgroundColor: C.surface, gap: 10, paddingLeft: 14 },
  search: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  switch: { flex: 1, height: 48, borderRadius: 24, backgroundColor: C.surface, padding: 4 },
  pill: { position: "absolute", left: 0, top: 0, height: 40, borderRadius: 20, backgroundColor: C.ink },
  count: { minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: twin("#FFCB5C", "#FFD479"), alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, overflow: "hidden" },
  disc: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.lime, borderWidth: 1.5, borderColor: C.radioOn },
  btn: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  ended: { borderRadius: 24, borderCurve: "continuous", backgroundColor: twin(C.ink, C.surface), padding: 20, gap: 16, marginTop: 14 },
  said: { position: "absolute", left: 14, right: 14, minHeight: 54, borderRadius: 27, backgroundColor: C.ink, flexDirection: "row", alignItems: "center", paddingLeft: 20, paddingRight: 8 },
}));
