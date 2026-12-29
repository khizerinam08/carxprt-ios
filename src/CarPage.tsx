import { LinearGradient } from "expo-linear-gradient";
import {
  CalendarCheck, Camera, Check, ChevronDown, ChevronUp, GripHorizontal, List, MessageCircle, Minus, MoveDiagonal2, Play, Plug, Plus, Receipt, ScanLine, Upload, X,
  type LucideIcon,
} from "./sheetIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { GestureDetector, ScrollView, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  Easing, FadeIn, FadeOut, LinearTransition, ZoomIn, cancelAnimation, interpolate, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Glass } from "./Glass";
import { homeStage, type Stage } from "./CarStage";
import { SetupCard } from "./FirstTime";
import { G } from "./Glyph";
import { BurgerIcon } from "./icons";
import { Press } from "./Press";
import { ShowMe } from "./ShowMe";
import { useCars, type Route as AddRoute } from "./store";
import { C, F, SPRING } from "./theme";
import { AddedPill, WidgetBody, pack, type Spot, type WidgetId, type Widgets } from "./Widgets";
import { CarPic } from "./ui";

/* Home (Figma 1878:7969 "Home · new text sizes"): your car on top, then widgets you can rearrange. A car that still
   has gaps gets the Get set up cards first. Hold one (or tap +) to edit: they wobble, − removes one, drag moves it, Done finishes (964:8549).
   + also opens the Add widgets sheet (965:8293), which lives in Shell so it can cover the tab bar. */

const SOFT = C.bg;

type Props = {
  bottom: number; w: Widgets; stage: Stage; onMenu: () => void; onOnIt: () => void; onCar: () => void; onCars: () => void; onTrial: () => void;
  onConnectors: () => void; onReceipt: () => void; onLive: () => void; onChat: () => void; onCalendar: () => void; onAsk: (q: string) => void; onLook: () => void;
};

/* The header stays put while the widgets scroll under it. The car is drawn by CarStage, above every page: scrolling
   shrinks it into the header (1913:11022), and a tap opens My car out of it */
export function CarPage({ bottom, w, stage, onMenu, onOnIt, onCar, onCars, onTrial, onConnectors, onReceipt, onLive, onChat, onCalendar, onAsk, onLook }: Props) {
  const store = useCars();
  const car = store.car;
  const [demo, setDemo] = useState(false); // "Show me how" is playing, so the car steps back
  const scroll = useRef<any>(null);
  const { width } = useWindowDimensions();
  const { y: stageY, h: stageH, shrink: HOME_SHRINK } = homeStage(width);
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [car?.id]); // another car starts at its top
  useEffect(() => { if (demo) scroll.current?.scrollTo({ y: HOME_SHRINK, animated: true }); }, [demo]);
  const startEdit = () => { setDemo(false); w.setEditing(true); };
  const { top } = useSafeAreaInsets();
  const [dragging, setDragging] = useState(false);
  const [small, setSmall] = useState(false); // the car is up in the header, so that's where you tap it
  const W = width - 32, full = !!car?.full;
  const { at, height } = pack(w.items, W, full);
  const gridY = useRef(0);
  // where it's let go decides its place: try it in every spot and keep the one that lands nearest
  const drop = (id: WidgetId, dx: number, dy: number) => {
    setDragging(false);
    if (!dx && !dy) return;
    const it = w.items.find((x) => x.id === id)!, rest = w.items.filter((x) => x.id !== id), from = at[id];
    let best = 0, near = Infinity;
    for (let i = 0; i <= rest.length; i++) {
      const s = pack([...rest.slice(0, i), it, ...rest.slice(i)], W, full).at[id];
      const d = Math.hypot(s.x - from.x - dx, s.y - from.y - dy);
      if (d < near) { near = d; best = i; }
    }
    w.move(id, best);
  };
  useEffect(() => { if (w.added && at[w.added]) scroll.current?.scrollTo({ y: gridY.current + at[w.added].y - 240, animated: true }); }, [w.added]);

  const { home, p } = stage;
  const onScroll = useAnimatedScrollHandler((e) => { home.value = e.contentOffset.y; });
  useAnimatedReaction(() => home.value > HOME_SHRINK * 0.6, (v, was) => { if (v !== was) scheduleOnRN(setSmall, v); });
  const big = useAnimatedStyle(() => ({ opacity: interpolate(home.value, [0, HOME_SHRINK * 0.45], [1, 0], "clamp") }));
  const shade = useAnimatedStyle(() => ({ opacity: interpolate(home.value, [0, HOME_SHRINK], [0, 1], "clamp") }));
  const cards = useAnimatedStyle(() => ({ transform: [{ translateY: 80 * p.value }] })); // they sink away as My car opens
  const plusLeft = w.editing && small, plusMoved = w.editing;
  const tap = { onPress: car ? onCar : () => store.push({ k: "add" }), onPressIn: stage.pressIn, onPressOut: stage.pressOut };

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[{ flex: 1 }, cards]}>
        <Scroller ref={scroll} style={{ flex: 1 }} scrollEnabled={!dragging} onScroll={onScroll} scrollEventThrottle={16}
          contentContainerStyle={{ paddingTop: top + stageY, paddingBottom: bottom + (w.sheet ? 380 : 24), paddingHorizontal: 16, gap: 16 }}
          keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* the car stands here; this is what you tap, and what you scroll by */}
          <Pressable accessibilityRole="button" accessibilityLabel={car ? `Open ${car.name}` : "Add your car"} {...tap} style={{ height: stageH }} />
          {w.editing && (
            <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={s.hint}>
              <Text style={s.hintText}>Hold and drag to move · tap − to remove</Text>
            </Animated.View>
          )}
          {store.ended && !w.editing && (
            <Press scale={0.98} label="Your free week is over. See plans" onPress={() => store.push({ k: "plans" })}>
              <View style={[s.card, s.row, { gap: 14, paddingVertical: 14 }]}>
                <View style={s.disc}><CarPic img={car?.img ?? null} w={34} /></View>
                <View style={{ flex: 1, gap: 2 }}><Text style={s.h16}>Your free week is over</Text><Text style={s.sub}>Pick a plan and I’ll keep booking</Text></View><G n="next" size={18} />
              </View>
            </Press>
          )}

          {!car ? <StartHere onPick={(route) => store.push({ k: "add", route })} />
            : w.editing ? null : store.setup || store.plan === "none" ? <SetupCard onLook={onLook} /> : !car.full && <GetSetUp key={car.id} demo={demo} setDemo={setDemo} onEdit={startEdit} onProfile={() => store.push({ k: "booking", id: car.id })} onConnectors={onConnectors} onReceipt={onReceipt} onChat={onChat} onLive={onLive} />}

          <Animated.View layout={LinearTransition.duration(320)} style={{ height }} onLayout={(e) => { gridY.current = e.nativeEvent.layout.y; }}>
            {w.items.map((it, i) => (
              <Slot key={it.id} id={it.id} index={i} spot={at[it.id]} editing={w.editing} added={w.added === it.id} onEdit={startEdit} onRemove={() => w.remove(it.id)} onResize={() => w.resize(it.id)}
                onLift={() => setDragging(true)} onDrop={(dx, dy) => drop(it.id, dx, dy)}>
                <WidgetBody id={it.id} size={it.size} on={{ onIt: onOnIt, chat: onChat, calendar: onCalendar, ask: onAsk, receipt: onReceipt }} />
              </Slot>
            ))}
          </Animated.View>

          {!w.editing && <Press label="Edit widgets" onPress={startEdit} outer={{ alignSelf: "center", marginTop: 8 }}><View style={{ paddingHorizontal: 20 }}><Text style={s.link}>Edit widgets</Text></View></Press>}
        </Scroller>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: top + 104 }, shade]}>
        <LinearGradient colors={["#EEEEEE", "#EEEEEE", "rgba(238,238,238,0)"]} locations={[0, 0.86, 1]} style={{ flex: 1 }} />
      </Animated.View>

      {/* menu, the car's name, and + (the name, + and Done while editing) */}
      <View pointerEvents="box-none" style={[s.top, { position: "absolute", left: 16, right: 16, top: top + 12 }]}>
        {!w.editing && (
          <Press onPress={onMenu} label="Open menu">
            <Glass style={s.glass40} interactive tint="rgba(255,255,255,0.5)"><BurgerIcon /></Glass>
          </Press>
        )}
        <Animated.View pointerEvents={small ? "none" : "box-none"} style={[{ flex: 1 }, big]}><CarName open={false} left={w.editing} onPress={onCars} onTrial={onTrial} /></Animated.View>
        {/* while editing, + hops to the left of the small car once you scroll. It scales, as glass can't fade */}
        <Animated.View key={plusLeft ? "left" : "right"} entering={plusMoved ? ZoomIn.duration(180) : undefined} style={plusLeft && { position: "absolute", left: 0 }}>
          <Press label="Add widgets" onPress={() => { w.setEditing(true); w.setSheet(true); }}>
            <Glass style={s.glass40} interactive tint="rgba(255,255,255,0.5)"><Plus size={20} color={C.ink} strokeWidth={2} /></Glass>
          </Press>
        </Animated.View>
        {w.editing && (
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
            <Press label="Done" onPress={() => w.setEditing(false)}><View style={s.done}><Text style={s.doneText}>Done</Text></View></Press>
          </Animated.View>
        )}
      </View>
      {small && <Pressable accessibilityRole="button" accessibilityLabel={car ? `Open ${car.name}` : "Add your car"} {...tap} style={{ position: "absolute", alignSelf: "center", top: top + 8, width: 130, height: 82 }} />}
    </View>
  );
}
const Scroller = Animated.createAnimatedComponent(ScrollView);

// the car's name with its trial label; a tap on the name drops your cars down, a tap on the label shows the trial
export function CarName({ open, left, onPress, onTrial }: { open: boolean; left?: boolean; onPress: () => void; onTrial: () => void }) {
  const { car, plan, days } = useCars(), { width: W } = useWindowDimensions();
  return (
    <View style={{ gap: 8, alignItems: left ? "flex-start" : "center" }}>
      <Press scale={0.97} label="Your cars" onPress={onPress}>
        <View style={[s.nameRow, !left && { maxWidth: W - 136 }]}>
          <Text style={[s.name, { flexShrink: 1 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{car ? car.name : "Add your first car"}</Text>
          {!left && (open ? <ChevronUp size={20} color={C.ink} strokeWidth={1.75} /> : <ChevronDown size={20} color={C.ink} strokeWidth={1.75} />)}
        </View>
      </Press>
      {!car ? <Text style={s.sub} numberOfLines={1}>Everything here starts with it</Text>
        : plan !== "paid" && <Press label="Your trial" onPress={onTrial}><View style={s.trial}><Text style={s.trialText}>{plan === "ended" ? "Trial ended" : plan === "none" ? "Start free week" : `Trial · ${days} days left`}</Text></View></Press>}
    </View>
  );
}

// no car yet (Figma 1136:8287): the four ways to add one
const WAYS: [LucideIcon, string, AddRoute][] = [[Camera, "Take a photo", "photo"], [Upload, "Upload a doc", "doc"], [Plug, "Connect it", "connect"], [List, "Pick from a list", "list"]];
function StartHere({ onPick }: { onPick: (r: AddRoute) => void }) {
  return (
    <View style={{ gap: 12 }}>
      <View style={[s.row, { justifyContent: "space-between", paddingHorizontal: 4 }]}><Text style={s.h20}>Start here</Text><Text style={s.sub13}>Takes a minute</Text></View>
      <View style={{ borderRadius: 36, borderCurve: "continuous", backgroundColor: C.lime, padding: 20, gap: 8 }}>
        {[WAYS.slice(0, 2), WAYS.slice(2)].map((r, i) => (
          <View key={i} style={{ flexDirection: "row", gap: 8 }}>
            {r.map(([Icon, t, to]) => (
              <Press key={t} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => onPick(to)}>
                <View style={{ height: 82, borderRadius: 16, backgroundColor: C.surface, padding: 14, justifyContent: "space-between" }}><Icon size={22} color={C.ink} strokeWidth={1.75} /><Text style={s.h15}>{t}</Text></View>
              </Press>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

// one widget on the page: it holds still normally; while editing it wobbles, shows −, and follows a held drag
function Slot({ id, index, spot, editing, added, onEdit, onRemove, onResize, onLift, onDrop, children }: {
  id: WidgetId; index: number; spot: Spot; editing: boolean; added: boolean; onEdit: () => void; onRemove: () => void; onResize: () => void;
  onLift: () => void; onDrop: (dx: number, dy: number) => void; children: ReactNode;
}) {
  const tilt = (index % 2 ? -1.2 : 1.2) * (spot.w > 200 ? 0.6 : 1);
  const wob = useSharedValue(0);
  const tx = useSharedValue(0), ty = useSharedValue(0);
  const lifted = useSharedValue(0);
  useEffect(() => {
    if (editing) wob.value = withRepeat(withSequence(withTiming(1, { duration: 130 + index * 7, easing: Easing.inOut(Easing.sin) }), withTiming(-1, { duration: 130 + index * 7, easing: Easing.inOut(Easing.sin) })), -1, true);
    else { cancelAnimation(wob); wob.value = withTiming(0, { duration: 150 }); }
  }, [editing]);

  // hold to start editing; once editing, a held drag moves the widget
  const pan = usePanGesture({
    activateAfterLongPress: 280,
    onActivate: () => { "worklet"; lifted.value = withSpring(1, SPRING); if (!editing) scheduleOnRN(onEdit); scheduleOnRN(onLift); },
    onUpdate: (e) => { "worklet"; if (editing) { tx.value = e.translationX; ty.value = e.translationY; } },
    onDeactivate: () => {
      "worklet";
      const dx = tx.value, dy = ty.value;
      lifted.value = withSpring(0, SPRING);
      tx.value = withSpring(0, SPRING);
      ty.value = withSpring(0, SPRING);
      scheduleOnRN(onDrop, dx, dy);
    },
  });
  const style = useAnimatedStyle(() => ({
    zIndex: lifted.value > 0.01 ? 10 : 0,
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { scale: 1 + lifted.value * 0.03 },
      { rotate: `${editing ? tilt + wob.value * 0.5 : 0}deg` },
    ],
    shadowOpacity: lifted.value * 0.18,
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View layout={LinearTransition.springify().damping(24).stiffness(220)} entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)}
        style={[{ position: "absolute", left: spot.x, top: spot.y, width: spot.w, height: spot.h, shadowColor: "#000", shadowRadius: 24, shadowOffset: { width: 0, height: 12 } }, style]}>
        <View style={{ flex: 1 }} pointerEvents={editing ? "none" : "auto"}>{children}</View>
        {added && <Animated.View pointerEvents="none" entering={FadeIn.duration(200)} exiting={FadeOut.duration(300)} style={s.added}><AddedPill /></Animated.View>}
        {editing && (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(100)} style={s.remove}>
            <Press label={`Remove ${id}`} onPress={onRemove}><View style={s.removeDot}><Minus size={14} color="#FFF" strokeWidth={2.5} /></View></Press>
          </Animated.View>
        )}
        {editing && (
          <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(100)} style={s.resize}>
            <Press label={`Resize ${id}`} onPress={onResize}><View style={s.removeDot}><MoveDiagonal2 size={13} color="#FFF" strokeWidth={2.5} /></View></Press>
          </Animated.View>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

// ── Get set up (Figma 981:8287, 1092, 1135): one lime card per first step; swipe through them, the button
//    takes you there and ticks it off, and the next one slides in. "Make Home yours" plays a little demo ──
function GetSetUp({ demo, setDemo, onEdit, onProfile, onConnectors, onReceipt, onChat, onLive }: {
  demo: boolean; setDemo: (v: boolean) => void; onEdit: () => void; onProfile: () => void; onConnectors: () => void; onReceipt: () => void; onChat: () => void; onLive: () => void;
}) {
  const { width } = useWindowDimensions();
  const W = width - 32, STEP = W + 12;
  const [done, setDone] = useState<number[]>([]);
  const [at, setAt] = useState(0);
  const [hidden, setHidden] = useState(false);
  const ref = useRef<any>(null);
  const steps: [LucideIcon, string, string, string, () => void][] = [
    [CalendarCheck, "Answer once, book forever", "A few questions now and I’ll handle every booking. You can edit it anytime.", "Answer questions", onProfile],
    [Plug, "Link your connectors", "So I can see your service history, insurance and calendar.", "Link connectors", onConnectors],
    [Receipt, "Add receipts and documents", "Snap or upload invoices, registration and your insurance card.", "Add receipts", onReceipt],
    [GripHorizontal, "Make Home yours", "Choose what shows here and put it in any order.", "Show me how", () => setDemo(true)],
    [MessageCircle, "Try the chat", "Ask me anything about your car, like “When is my next service due?”", "Start a chat", onChat],
    [ScanLine, "Try Live mode", "Point your camera at a part or a warning light and I’ll tell you what it is.", "Open Live mode", onLive],
  ];
  const go = (i: number) => {
    if (!done.includes(i)) setDone((d) => [...d, i]);
    steps[i][4]();
    if (i === 3) return; // the demo plays right here
    const next = steps.findIndex((_, k) => k > i && !done.includes(k));
    if (next > 0) setTimeout(() => ref.current?.scrollTo({ x: next * STEP, animated: true }), 400);
  };
  if (hidden) return null;
  return (
    <Animated.View exiting={FadeOut.duration(200)} layout={LinearTransition.duration(320)} style={{ gap: 12 }}>
      <View style={[s.row, { justifyContent: "space-between", paddingHorizontal: 4 }]}>
        <Text style={s.h20}>Get set up</Text>
        <Text style={s.sub13}>{done.length} of 6 done</Text>
      </View>
      <ScrollView ref={ref} horizontal showsHorizontalScrollIndicator={false} snapToInterval={STEP} scrollEnabled={!demo} decelerationRate="fast"
        style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, alignItems: "flex-start" }}
        onScroll={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / STEP))} scrollEventThrottle={32}>
        {steps.map(([Icon, title, text, btn], i) => {
          const ok = done.includes(i);
          if (i === 3 && demo) return <Animated.View key="demo" entering={FadeIn.duration(260)} style={[s.stepCard, { width: W }]}><ShowMe w={W - 42} onClose={() => setDemo(false)} onEdit={onEdit} /></Animated.View>;
          return (
            <View key={title} style={[s.stepCard, { width: W }]}>
              <View style={[s.row, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                <View style={s.stepIcon}><Icon size={24} color={C.ink} strokeWidth={2} /></View>
                <Press label="Dismiss" onPress={() => setHidden(true)}><View style={s.stepX}><X size={14} color={C.ink} strokeWidth={2} /></View></Press>
              </View>
              <View style={{ gap: 4 }}>
                <Text style={s.stepNo}>Step {i + 1} of 6</Text>
                <Text style={s.stepTitle} numberOfLines={1} adjustsFontSizeToFit>{title}</Text>
                <Text style={[s.stepText, { minHeight: 44 }]}>{text}</Text>
              </View>
              <Press scale={0.98} label={btn} onPress={() => go(i)}>
                <View style={s.stepBtn}>
                  {ok ? <Check size={18} color={C.ink} strokeWidth={2.25} /> : i === 3 ? <Play size={16} color={C.ink} fill={C.ink} strokeWidth={2} /> : null}
                  <Text style={s.h16}>{btn}</Text>
                </View>
              </Press>
            </View>
          );
        })}
      </ScrollView>
      <View style={[s.row, { justifyContent: "center", gap: 6 }]}>
        {steps.map((_, i) => (
          <View key={i} style={{ width: i === at ? 20 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? C.ink : done.includes(i) ? "#969696" : "#D6D6D6" }} />
        ))}
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58 },
  glass40: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  done: { height: 44, borderRadius: 22, backgroundColor: C.ink, paddingHorizontal: 20, justifyContent: "center" },
  doneText: { ...F.medium, fontSize: 16, lineHeight: 22, color: "#FFF" },
  hint: { alignSelf: "center", backgroundColor: C.surface, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 8 },
  hintText: { ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  name: { ...F.medium, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: C.ink, flexShrink: 1 },
  trial: { backgroundColor: C.lime, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  trialText: { ...F.regular, fontSize: 14, lineHeight: 18, color: C.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  disc: { width: 40, height: 40, borderRadius: 20, backgroundColor: SOFT, alignItems: "center", justifyContent: "center" },
  card: { backgroundColor: C.surface, borderRadius: 30, borderCurve: "continuous", padding: 16, gap: 14 },
  h16: { ...F.medium, fontSize: 16, lineHeight: 22, letterSpacing: -0.08, color: C.ink },
  h15: { ...F.medium, fontSize: 15, lineHeight: 20, color: C.ink },
  link: { ...F.medium, fontSize: 14, lineHeight: 18, color: C.grey },
  sub: { ...F.regular, fontSize: 14, lineHeight: 18, color: C.grey },
  remove: { position: "absolute", left: 0, top: 0 },
  resize: { position: "absolute", right: 2, bottom: 2 },
  added: { ...StyleSheet.absoluteFill, borderRadius: 36, borderCurve: "continuous", borderWidth: 3, borderColor: C.lime },
  removeDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.ink, borderWidth: 2, borderColor: "#FFF", alignItems: "center", justifyContent: "center" },
  h20: { ...F.medium, fontSize: 20, lineHeight: 24, letterSpacing: -0.2, color: C.ink },
  sub13: { ...F.regular, fontSize: 13, lineHeight: 18, color: C.grey },
  stepCard: { backgroundColor: C.lime, borderRadius: 36, borderCurve: "continuous", padding: 20, gap: 16 },
  stepIcon: { width: 52, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: C.ink, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  stepX: { width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center", marginTop: 10 },
  stepNo: { ...F.regular, fontSize: 13, lineHeight: 18, color: C.ink },
  stepTitle: { ...F.medium, fontSize: 22, lineHeight: 28, color: C.ink },
  stepText: { ...F.regular, fontSize: 15, lineHeight: 22, color: C.ink },
  stepBtn: { height: 48, borderRadius: 14, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
});

