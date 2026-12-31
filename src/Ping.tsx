import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AppState, StyleSheet } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { Easing, FadeIn, FadeOut, Keyframe, useAnimatedProps, interpolate, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { AView, View } from "./Box";
import { G } from "./Glyph";
import { Press } from "./Press";
import { stopped, type Task, type TaskId } from "./store";
import { JOBS, TaskRow, nameOf } from "./Tasks";
import { C, styled, twin } from "./theme";
import { Btn, Swap, T, u } from "./ui";
import { Sheet } from "./Overlays";
import { Ring } from "./Visit";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/* What the car just did, on its tab and in one slider over the chat bar (flow "Slider above the chat bar").
   A green dot on the Tasks icon means done. A yellow number is how many tasks need you.
     Needs you: on Home, Tasks and More it shows for 5 seconds, then goes into the icon and leaves the number. In the chat it
     stays until you act on it or swipe it away, and it's there again when you come back to the chat, unless you swiped it.
     Done: 5 seconds on every page. Nothing waiting: a green dot, until you open Tasks. Something waiting: a green check for a
     second, then the number, and in the chat the one that needs you comes back.
   There's only ever one. Done goes first, and it waits while you type.
   It belongs to the page it came up on: go to another and it slides off with that page, leaving only the number or the dot.
   Every movement plays once, then stays still. With Reduce Motion on, it only fades. */
const AMBER = "#FFC552", GREEN = "#2FB565", BLACK = "#141414"; // on lime it's black in both looks
export const BANNER = 56;
const UP = 5000; // how long it stays
const WORDS = 110, SHRINK = 260, DROP = 300; // its words fade as it closes to a circle over the icon, then that drops in
const CHECK = 1000;
const ICON = { x: -19, y: 11 }; // from the badge to the middle of the Tasks icon

type Job = Task;
const saidBy = (t: Task) => t.news ?? `${nameOf(t)} · ${t.line}`;
export type Ping = ReturnType<typeof usePing>;

/* live: you can see the tab bar. host: a page that shows the banner, and you're not typing. talking: the chat is already on what needs you. fresh: the list as it first was, so starting over isn't news.
   chat: that page is the chat. moving: the pages are sliding. behind: another banner is in front of the one that needs you */
export function usePing({ car, tasks, fresh, needs, live, host, talking, chat, onTasks, moving, behind }: { car?: number; tasks: Task[]; fresh: Task[]; needs: number; live: boolean; host: boolean; talking: boolean; chat: boolean; onTasks: boolean; moving: boolean; behind: boolean }) {
  const [job, setJob] = useState<Job | null>(null); // the banner that's up
  const [queue, setQueue] = useState<Job[]>([]); // finished while you were somewhere without a banner
  const [check, setCheck] = useState(false);
  const [dot, setDot] = useState(false);
  const pop = useSharedValue(1), ring = useSharedValue(1), hop = useSharedValue(1), left = useSharedValue(0);
  const n = useRef(needs); n.current = needs;
  const still = useReducedMotion(), spot = useRef<ComponentRef<typeof View>>(null); // where the badge is on the screen
  const [hush, setHush] = useState(false); // the number is back; the banner waits a moment longer
  const [out, setOut] = useState(false), going = useRef(false); // its time is up; it's on its way to the icon
  const [put, setPut] = useState<TaskId[]>([]); // swiped away
  const [told, setTold] = useState<TaskId[]>([]); // had its 5 seconds, or you saw it on another page: only the chat still shows it
  const [spent, setSpent] = useState(false); // the one that needs you has had its 5 seconds
  const mine = tasks.filter((t) => t.state === "needs").map((t) => t.id), ids = mine.join();
  useEffect(() => { const keep = (l: TaskId[]) => l.filter((i) => mine.includes(i)); setPut(keep); setTold(keep); }, [ids]);

  const was = useRef(tasks), whose = useRef(car);
  useEffect(() => {
    const old = was.current; was.current = tasks;
    if (tasks === old) return;
    const other = whose.current !== car; whose.current = car; // another car has its own list
    if (tasks === fresh || other) { setPut([]); setTold([]); setQueue([]); setJob(null); setCheck(false); setDot(false); return; }
    const done = tasks.filter((t) => t.state === "done" && !stopped(t) && old.some((o) => o.id === t.id && o.state !== "done"));
    if (done.length) setQueue((q) => [...q, ...done]);
  }, [tasks]);

  // in Tasks you can see it for yourself
  useEffect(() => { if (onTasks) setDot(false); }, [onTasks, dot]);

  useEffect(() => {
    if (!host || moving || job || check || !queue.length) return;
    setDot(false); setOut(false); setJob(queue[0]); setQueue((q) => q.slice(1));
    left.value = 1;
    if (!still) left.value = withTiming(0, { duration: UP, easing: Easing.linear });
  }, [host, moving, job, check, queue]);

  // landed: the icon and what's on it give one small pop, and one ring goes out
  const jump = () => {
    if (still) return;
    hop.value = withSequence(withTiming(1.16, { duration: 120 }), withTiming(1, { duration: 180 }));
    pop.value = withSequence(withTiming(1.35, { duration: 120 }), withTiming(1, { duration: 180 }));
    ring.value = withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  };
  const over = () => { going.current = false; setOut(false); setJob(null); if (n.current) { setCheck(true); setHush(true); } else setDot(true); jump(); };
  const away = (swiped: boolean) => { going.current = false; setSpent(false); (swiped ? setPut : setTold)(mine); jump(); };
  // the second timer is for when another banner is in front and this one can't go anywhere
  useEffect(() => { if (!job) return; const t = setTimeout(() => setOut(true), UP), last = setTimeout(over, UP + 1200); return () => { clearTimeout(t); clearTimeout(last); }; }, [job]);
  // you started typing or opened something before it was over: it comes back after
  useEffect(() => { if (host || !job || going.current) return; setQueue((q) => [job, ...q]); setJob(null); }, [host]);
  useEffect(() => { if (!check) return; const t = setTimeout(() => setCheck(false), CHECK); return () => clearTimeout(t); }, [check]);
  useEffect(() => { if (check || !hush) return; const t = setTimeout(() => setHush(false), 350); return () => clearTimeout(t); }, [check, hush]);

  // one more needs you: pop and one ring. One fewer: the number just changes
  const pulse = (wait = 0) => {
    pop.value = withDelay(wait, withSequence(withTiming(1.35, { duration: 120 }), withTiming(1, { duration: 180 })));
    ring.value = withDelay(wait, withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) })));
  };
  const seen = useRef(0);
  useEffect(() => { if (!live) return; if (needs > seen.current) pulse(250); seen.current = needs; }, [needs, live]);
  const on = useRef(live); on.current = live;
  const back = useRef(() => {}); back.current = () => { if (!chat) setTold(mine); if (on.current && n.current) pulse(500); }; // outside the chat, only the number
  useEffect(() => {
    let away = false;
    const s = AppState.addEventListener("change", (a) => { if (a === "background") away = true; else if (a === "active" && away) { away = false; back.current(); } });
    return () => s.remove();
  }, []);

  const up = useRef(false); // it was already up when the pages began to slide; a new one waits until you arrive
  const wait = (!moving || up.current) && !job && !check && !hush && !queue.length && needs > 0 && !talking && mine.some((i) => !put.includes(i) && (chat || !told.includes(i)));
  // outside the chat it has its 5 seconds, counted while you can see it
  const counts = wait && !chat && host && !behind && !moving;
  useEffect(() => { setSpent(false); if (!counts) return; const t = setTimeout(() => setSpent(true), UP); return () => clearTimeout(t); }, [counts, ids]);
  // you went to another page: what you already saw stays behind as the number, and a finished one as its dot or check
  const met = useRef<TaskId[]>([]);
  useEffect(() => { if (moving) return; up.current = host && wait && !behind; met.current = up.current ? mine : met.current.filter((i) => mine.includes(i)); }, [host, wait, behind, moving, ids]);
  const gone = () => { const l = met.current; setTold((o) => [...new Set([...o, ...l])]); if (job) { going.current = false; setOut(false); setJob(null); if (n.current) { setCheck(true); setHush(true); } else setDot(true); } };

  const show = check ? "check" : needs ? "count" : dot ? "dot" : null;
  return { job, check, show, needs, pop, ring, hop, left, spot, out, spent, chat, over, away, jump, leave: () => { going.current = true; }, seen: () => setJob(null), wait, gone, flying: () => going.current, still: !moving } as const;
}

const CROSS = FadeIn.duration(220).reduceMotion(ReduceMotion.Never), GONE = FadeOut.duration(220).reduceMotion(ReduceMotion.Never); // no travel: one fades into the other
/* Sits on the icon's top right corner. The size never changes, so nothing around it moves */
export function Badge({ p, dark }: { p: Ping; dark: boolean }) {
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: p.pop.value }] }));
  const ring = useAnimatedStyle(() => ({ opacity: p.ring.value >= 1 ? 0 : 0.9 * (1 - p.ring.value), transform: [{ scale: 1 + p.ring.value * 1.3 }] }));
  const many = p.needs > 9, still = useReducedMotion();
  return (
    <View ref={p.spot} collapsable={false} style={{ width: 24, height: 18, alignItems: "center", justifyContent: "center" }}>
      {p.show === "count" && <AView style={[z.ring, { borderColor: dark ? C.radioOn : twin(AMBER, C.ink) }, ring]} />}
      <AView style={[z.fill, pop]}>
        {p.show === "count" && <AView key="count" entering={FadeIn.duration(320)} exiting={FadeOut.duration(120)} style={[z.disc, { width: many ? 24 : 18, backgroundColor: dark ? C.onLime : twin(AMBER, C.ink) }]}><T s={12} m lh={16} c={dark ? "#FFF" : C.onLime}>{many ? "9+" : p.needs}</T></AView>}
        {p.show === "dot" && <AView key="dot" entering={still ? CROSS : undefined} exiting={FadeOut.duration(320)} style={z.dot} />}
        {p.show === "check" && <AView key="check" entering={still ? CROSS : undefined} exiting={FadeOut.duration(220)} style={[z.disc, { width: 18, backgroundColor: GREEN }]}><G n="check" size={12} color={twin("#FFF", C.onLime)} /></AView>}
      </AView>
    </View>
  );
}

const Arc = Animated.createAnimatedComponent(Circle);
const R = 12.5, ROUND = 2 * Math.PI * R;
function Timer({ left }: { left: SharedValue<number> }) {
  const arc = useAnimatedProps(() => ({ strokeDashoffset: ROUND * (1 - left.value) }));
  return (
    <Svg width={28} height={28} style={{ transform: [{ rotate: "-90deg" }] }}>
      <Circle cx={14} cy={14} r={R} stroke="rgba(0,0,0,0.15)" strokeWidth={3} fill="none" />
      <Arc animatedProps={arc} cx={14} cy={14} r={R} stroke={BLACK} strokeWidth={3} fill="none" strokeDasharray={[ROUND, ROUND]} />
    </Svg>
  );
}

/* It's about to book by itself: this one goes first, since it has a clock (2124:11556) */
function Counting({ until, now, off, onOpen }: { off: boolean; until: number; now: boolean; onOpen: () => void }) {
  return (
    <AView exiting={off ? undefined : FadeOut.duration(180)} style={z.over}><Rise>
      <Press scale={0.98} label="Booking soon" onPress={onOpen}>
        <View style={z.banner}><View style={z.mark}><G n="calendar" size={17} color="#FFF" /></View><View style={{ flex: 1 }}>{now ? <T m lh={22} c={BLACK}>Booking it now</T> : <Seconds until={until} />}</View>{!now && <View style={{ marginRight: 4 }}><Ring until={until} size={32} onLime /></View>}</View>
      </Press>
    </Rise></AView>
  );
}
function Seconds({ until }: { until: number }) {
  const secs = () => Math.min(20, Math.max(0, Math.ceil((until - Date.now()) / 1000)));
  const [n, setN] = useState(secs);
  useEffect(() => { const t = setInterval(() => setN(secs()), 200); return () => clearInterval(t); }, [until]);
  return <T m lh={22} c={BLACK}>{n === 1 ? "Booking in 1 second" : `Booking in ${n} seconds`}</T>;
}

// their page only waits so long for you
function Left({ until }: { until: number }) {
  const mins = () => Math.max(1, Math.ceil((until - Date.now()) / 60000));
  const [n, setN] = useState(mins);
  useEffect(() => { setN(mins()); const t = setInterval(() => setN(mins()), 5000); return () => clearInterval(t); }, [until]);
  return <>Your turn, {n} min left</>;
}

// up 16 as it fades in
function Rise({ children }: { children: ReactNode }) {
  const at = useSharedValue(0);
  useEffect(() => { at.value = withTiming(1, { duration: 350, easing: Easing.bezier(0.2, 0.8, 0.2, 1) }); }, []);
  const style = useAnimatedStyle(() => ({ opacity: at.value, transform: [{ translateY: 16 * (1 - at.value) }] }));
  return <AView style={style}>{children}</AView>;
}

/* The slider itself goes into the icon: its words fade as it closes to a circle right over Tasks, then the circle drops in and
   is gone. It goes when its time is up, or from wherever you let go of it. Cut short, by a tab or by typing, it counts as landed */
const SHADE = { shadowColor: "#000", shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.12 };
function Fly({ p, go, hint, label, mark, onPress, onLand, children }: { p: Ping; go?: boolean; hint?: boolean; label: string; mark: ReactNode; onPress: () => void; onLand: (swiped: boolean) => void; children: ReactNode }) {
  const base = useRef<ComponentRef<typeof View>>(null), box = useSharedValue({ w: 0, dx: 0, dy: 0 }), still = useReducedMotion();
  const x = useSharedValue(0), y = useSharedValue(0), words = useSharedValue(1), close = useSharedValue(0), drop = useSharedValue(0);
  const [off, setOff] = useState(false), at = useRef<"up" | "going" | "landed">("up"), byHand = useRef(false), end = useRef(onLand); end.current = onLand;
  const finish = () => { if (at.current === "landed") return; at.current = "landed"; end.current(byHand.current); };
  const leave = (swiped = false) => {
    if (at.current !== "up") return;
    byHand.current = swiped;
    if (still || !base.current || !p.spot.current) return finish();
    at.current = "going"; setOff(true); p.leave();
    base.current.measureInWindow((bx, by, bw, bh) => p.spot.current?.measureInWindow((sx, sy, sw, sh) => {
      box.value = { w: bw, dx: sx + sw / 2 + ICON.x - bx - BANNER / 2, dy: sy + sh / 2 + ICON.y - by - bh / 2 };
      words.value = withTiming(0, { duration: WORDS });
      close.value = withTiming(1, { duration: SHRINK, easing: Easing.bezier(0.5, 0, 0.2, 1) });
      drop.value = withDelay(SHRINK, withTiming(1, { duration: DROP, easing: Easing.bezier(0.5, 0, 0.9, 0.6) }, (ok) => { if (ok) scheduleOnRN(finish); }));
    }));
  };
  useEffect(() => { if (go) leave(); }, [go]);
  useEffect(() => () => { if (at.current === "going") finish(); }, []);
  // once, a little after it lands: it dips to show you can push it away
  useEffect(() => { if (hint && !still) y.value = withDelay(1350, withSequence(withTiming(6, { duration: 200, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 280, easing: Easing.inOut(Easing.quad) }))); }, []);
  const pan = usePanGesture({
    enabled: !off, activeOffsetX: [-6, 6], activeOffsetY: [-1000, 6],
    onUpdate: (e) => { "worklet"; const side = Math.abs(e.translationX) > Math.abs(e.translationY); x.value = side ? e.translationX : 0; y.value = side ? 0 : Math.max(0, e.translationY); },
    onDeactivate: (e) => {
      "worklet";
      const side = Math.abs(x.value) > y.value, far = side ? Math.abs(x.value) > 90 || Math.abs(e.velocityX) > 600 : y.value > 22 || e.velocityY > 500;
      if (far) { scheduleOnRN(leave, true); return; }
      x.value = withSpring(0, { damping: 30, stiffness: 260 }); y.value = withSpring(0, { damping: 30, stiffness: 260 });
    },
  });
  const whole = useAnimatedStyle(() => {
    const k = close.value, d = drop.value, b = box.value;
    return { opacity: interpolate(d, [0.45, 1], [1, 0], "clamp"), transform: [{ translateX: x.value * (1 - k) + b.dx * k }, { translateY: y.value * (1 - k) + b.dy * d }, { scale: 1 - 0.375 * d }] };
  });
  const face = useAnimatedStyle(() => ({ width: box.value.w ? box.value.w + (BANNER - box.value.w) * close.value : ("100%" as const) }));
  const inside = useAnimatedStyle(() => ({ opacity: words.value }));
  return (
    <View ref={base} collapsable={false} pointerEvents={off ? "none" : "auto"}>
      <GestureDetector gesture={pan}><AView style={[{ transformOrigin: [BANNER / 2, BANNER / 2, 0] }, whole]}>
        <Press scale={0.98} label={label} onPress={onPress} actions={{ Dismiss: () => leave(true) }}>
          <AView style={[z.face, SHADE, face]} />
          {hint && <AView style={[z.handle, inside]} />}
          <View style={z.row}><View style={z.mark}>{mark}</View><AView style={[z.words, inside]}>{children}</AView></View>
        </Press>
      </AView></GestureDetector>
    </View>
  );
}
const SINK = new Keyframe({ from: { opacity: 1, transform: [{ translateY: 0 }] }, to: { opacity: 0, transform: [{ translateY: 16 }] } }).duration(250);

export type Today = { onOpen: () => void; onAway: () => void }; // one that repeats is booked for today: it stays until you open it or put it away
export function Banner({ p, tasks, until, now, today, inChat, onOpen, onCount }: { p: Ping; tasks: Task[]; until?: number; now: boolean; today?: Today; inChat: boolean; onOpen: (id: TaskId | null) => void; onCount: () => void }) {
  const still = useReducedMotion();
  if (until || now) return <Counting off={!p.still} until={until ?? 0} now={now} onOpen={onCount} />;
  const done = p.job, gone = !p.still ? undefined : still ? GONE : SINK; // sliding away with its page, it needs no fade of its own
  if (today && !done) return (
    <AView key="today" exiting={gone} style={z.over}><Rise><Fly p={p} label="Booking today at 10 AM" mark={<G n="calendar" size={17} color="#FFF" />} onPress={today.onOpen} onLand={() => { today.onAway(); p.jump(); }}>
      <View style={{ flex: 1 }}><T m lh={22} c={BLACK}>Booking today at 10 AM</T></View><View style={z.view}><T s={14} m lh={18} c="#FFF">Open</T></View>
    </Fly></Rise></AView>
  );
  // the one with a clock goes first, then a booking that didn't work (the chat already shows that one)
  const mine = tasks.filter((t) => t.state === "needs"), turn = mine.find((t) => t.until), stuck = inChat ? undefined : mine.find((t) => t.scene === "full"), first = turn ?? stuck ?? mine[0];
  const one = !!turn || !!stuck || p.needs === 1, why = one && !!first?.scene;
  if (!done && (!p.wait || !first)) return null;
  const text = done ? saidBy(done) : turn ? <Left until={turn.until!} /> : one ? saidBy(first!) : `${p.needs} tasks need you`;
  return (
    <AView key={done ? `done-${done.id}` : "needs"} exiting={gone} style={z.over}>
      <Rise><Fly p={p} go={p.still && (done ? p.out : p.spent)} hint={!done && p.chat} onLand={done ? p.over : p.away} label={typeof text === "string" ? text : "Your turn"} onPress={() => { p.seen(); onOpen(done ? done.id : !one ? null : first!.id); }}
        mark={done ? <View style={z.tick}><G n="check" size={17} color={twin("#FFF", BLACK)} /></View> : <Swap k={one ? first!.id + why : "many"}><G n={why ? "info" : turn ? "website" : !one ? "reminder" : JOBS[first!.id].icon} size={17} color="#FFF" /></Swap>}>
          <Swap k={typeof text === "string" ? text : "turn"} style={{ flex: 1 }}><T m lh={22} c={BLACK} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{text}</T></Swap>
          {done ? <Timer left={p.left} /> : <View style={z.view}><T s={14} m lh={18} c="#FFF">{why ? "See why" : "View"}</T></View>}
      </Fly></Rise>
    </AView>
  );
}

/* Several things at once: the banner opens them as one list (2124:11175) */
export function NeedsSheet({ open, tasks, onClose, onOpen, onTasks }: { open: boolean; tasks: Task[]; onClose: () => void; onOpen: (id: TaskId) => void; onTasks: () => void }) {
  const insets = useSafeAreaInsets();
  const l = tasks.filter((t) => t.state === "needs");
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 12, gap: 12 }}>
        <T s={24} m lh={28}>{l.length === 1 ? "1 task needs you" : `${l.length} tasks need you`}</T>
        {l.map((t) => <TaskRow key={t.id} t={t} bg={C.soft} onPress={() => onOpen(t.id)} />)}
        <Btn tone="line" label="Open Tasks" onPress={onTasks} />
      </View>
    </Sheet>
  );
}

const z = styled(() => StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  disc: { position: "absolute", height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  dot: { position: "absolute", width: 10, height: 10, borderRadius: 5, backgroundColor: GREEN },
  ring: { position: "absolute", width: 18, height: 18, borderRadius: 9, borderWidth: 1.5 },
  face: { position: "absolute", left: 0, top: 0, height: BANNER, borderRadius: BANNER / 2, backgroundColor: C.lime },
  handle: { position: "absolute", top: 5, left: "50%", marginLeft: -14, width: 28, height: 3, borderRadius: 1.5, backgroundColor: "rgba(0,0,0,0.3)" },
  words: { ...u.row, flex: 1, gap: 10 },
  tick: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: twin(BLACK, "#FFFFFF") },
  row: { ...u.row, height: BANNER, paddingHorizontal: 8, gap: 12 },
  over: { position: "absolute", left: 16, right: 16, bottom: 0 }, // one banner takes the other's place
  banner: { ...u.row, height: BANNER, borderRadius: BANNER / 2, backgroundColor: C.lime, paddingHorizontal: 8, gap: 12, ...SHADE },
  view: { height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: "center", backgroundColor: BLACK },
  mark: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: BLACK },
}));
