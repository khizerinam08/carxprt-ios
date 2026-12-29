import { ArrowUp } from "./sheetIcons";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedKeyboard, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import { AddCar } from "./AddCar";
import { CarPage } from "./CarPage";
import { AddWidgetsSheet, useWidgets } from "./Widgets";
import { CarMenu } from "./CarMenu";
import { CarStage, useStage } from "./CarStage";
import { AgentCtx, useAgent } from "./Agent";
import { Connectors } from "./Connectors";
import { AiShare, Parked } from "./FirstTime";
import { Events } from "./Events";
import { Finder } from "./Finder";
import { G } from "./Glyph";
import { GetStarted } from "./GetStarted";
import { Glass } from "./Glass";
import { ChatHome } from "./Home";
import { CarSideIcon, MoreIcon } from "./icons";
import { OnItSheet } from "./OnItSheet";
import { LiveMode } from "./LiveMode";
import { More } from "./More";
import { MyCar, SeesSheet } from "./MyCar";
import type { SheetId } from "./MyCarCards";
import { MyCarSheet } from "./MyCarSheets";
import { AddMenu, CalendarSheet, VoiceCall, type AddPick } from "./Overlays";
import { Press } from "./Press";
import { Activity, BookingProfile, DrivingProfile, EditCar } from "./Profiles";
import { Report } from "./Report";
import { useCars, type Screen } from "./store";
import { TaskDetail, Tasks } from "./Tasks";
import { FreeTrial, LockedSheet, Plans, Subscription, TrialSheet } from "./Trial";
import { INTRO_BG } from "./Intro";
import { HOUSE } from "./svgs";
import { C, CHAT, F, HOME, MORE, TASKS } from "./theme";
import { BG, Push } from "./ui";

/* The four tabs (Home, Chat, Tasks, More) under one glass composer and the lime-pill tab bar. Every screen stays mounted.
   From back to front: the pages side by side, My car, the one car on top of them all, Events, then the bar and the sheets. */

const TAB_W = 72;
const TAB_GAP = 8;

type Props = { tab: number; x: SharedValue<number>; onTab: (i: number, now?: boolean) => void; onMenu: () => void; onLock: (locked: boolean) => void; ask: { n: number; to: "live" | "car" }; events: boolean; ev: SharedValue<number>; inputRef: RefObject<ComponentRef<typeof TextInput> | null> };

export function Shell({ tab, x, onTab, onMenu, onLock, ask: req, events, ev, inputRef }: Props) {
  const at = events ? -1 : tab; // Events covers the pages, so no tab is the current one
  const inChat = at === CHAT;
  const insets = useSafeAreaInsets();
  const bar = 48 + 12 + 60 + insets.bottom + 4; // composer, gap, tab row, home indicator

  const stage = useStage(); // the car, and My car opening out of it
  // the lime pill rides along with the pages, so it follows a swipe too
  const pillStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, ev.value), transform: [{ translateX: x.value * (TAB_W + TAB_GAP) * (1 - stage.p.value) }] }));

  // the composer and the tab row are separate: only the composer rides up with the keyboard (8 above it);
  // the tab row stays put at the bottom and the keyboard simply covers it
  const tabsH = 60 + insets.bottom + 4;
  const composerAt = tabsH + 12;
  const kb = useAnimatedKeyboard();
  // the composer is a little wider on Home (386, against 370 on the other pages)
  const inset = useAnimatedStyle(() => { const v = interpolate(x.value, [HOME, CHAT], [-8, 0], Extrapolation.CLAMP) * (1 - Math.min(1, ev.value)); return { left: v, right: v }; });
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, kb.height.value + 8 - composerAt) }] }));

  // the one conversation with the agent; tapping the composer opens it, before you type anything
  const cars = useCars(), { ended, locked } = cars;
  const agent = useAgent(cars.car?.name ?? null, locked, cars.plan === "none", cars.who, !!cars.car && !cars.car.full && !cars.car.plate && !cars.car.vin);
  const [text, setText] = useState("");
  // My car fades out over whatever is behind it, so what you're going to is put there first
  const goChat = () => { const over = stage.open; if (over) stage.hide(); if (!inChat) onTab(CHAT, over); };
  const goTab = (i: number) => { const over = stage.open; if (over) stage.hide(); onTab(i, over); };
  // the first chat asks to share data with the AI, and the first booking asks where you park; then it does what you wanted
  const after = useRef<{ go: () => void; place: boolean } | null>(null);
  const first = (go: () => void, place = false) => {
    if (cars.aiOk && (!place || cars.parkedOk)) return go();
    inputRef.current?.blur(); after.current = { go, place };
    cars.push({ k: cars.aiOk ? "parked" : "aiShare" });
  };
  const allowed = (k: "aiShare" | "parked") => {
    const next = after.current; cars.clear();
    if (k === "aiShare") cars.setAiOk(true); else cars.setParkedOk(true);
    if (k === "aiShare" && next?.place && !cars.parkedOk) return cars.push({ k: "parked" });
    if (next) setTimeout(next.go, 320);
  };
  const ask = (q: string) => { if (q.trim()) first(() => askNow(q), !locked && !!cars.car && /slot|book|appointment|grind|nois|squeal|squeak/i.test(q)); };
  const askNow = (q: string) => { agent.send(q); goChat();
    if (!locked && cars.car && /grind|nois|squeal|squeak/i.test(q)) cars.setTask("brake", "running", "Step 1 of 4 · Finding service centers");
  };
  const send = () => { ask(text); setText(""); };
  const openCar = () => { inputRef.current?.blur(); setAddOpen(false); stage.show(); };

  // "CarXprt is on it" opens as a sheet over everything; swipes between pages pause while it's up
  const [onIt, setOnIt] = useState(false);
  const showOnIt = (v: boolean) => { setOnIt(v); if (v) inputRef.current?.blur(); };

  // the + menu, a voice call and Live mode open over everything; side swipes pause while one is up
  const widgets = useWidgets(!!cars.car?.full);
  const [addOpen, setAddOpen] = useState(false);
  const [call, setCall] = useState(false);
  const [live, setLive] = useState(false);
  const [gate, setGate] = useState<"call" | "live" | null>(null); // the trial is over, so these need a plan
  const [carsOpen, setCarsOpen] = useState(false); // your cars, dropped down from the name
  const [sheet, setSheet] = useState<SheetId | null>(null);
  const [sees, setSees] = useState(false);
  const [trial, setTrial] = useState(false);
  const lock = onIt || call || live || !!gate || carsOpen || !!sheet || sees || trial || agent.calSheet || widgets.sheet || stage.open || cars.intro || cars.stack.length > 0;
  useEffect(() => { onLock(lock); }, [lock]);
  // full screens cover everything, so the composer lets go of the keyboard
  useEffect(() => { if (cars.stack.length) { inputRef.current?.blur(); setAddOpen(false); } }, [cars.stack.length]);
  // leaving the chat puts the keyboard away, so the next tap on the composer opens it again
  useEffect(() => { if (!inChat) inputRef.current?.blur(); }, [inChat]);
  // the side menu asks for these two
  useEffect(() => { if (!req.n) return; if (req.to === "live") startLive(); else if (cars.car) openCar(); else cars.push({ k: "add" }); }, [req.n]);
  useEffect(() => { if (!cars.car && stage.open) stage.hide(); }, [cars.car]);
  const startCall = () => { inputRef.current?.blur(); if (locked) setGate("call"); else first(() => setCall(true)); };
  const startLive = () => { inputRef.current?.blur(); if (locked) setGate("live"); else first(() => setLive(true)); };
  const pick = (p: AddPick) => {
    setAddOpen(false);
    if (p === "camera" || p === "photos") first(() => { agent.sendPhoto(); goChat(); });
    else if (p === "files") first(() => { agent.sendReceipt(); goChat(); });
    else if (p === "live") startLive();
    else cars.push({ k: "connectors" });
  };

  // from any full screen back to the conversation, then do something in it
  const toChat = (then?: () => void) => { cars.clear(); goChat(); if (then) setTimeout(then, 320); };
  const focusChat = () => { goChat(); setTimeout(() => inputRef.current?.focus(), 420); };
  const screen = (v: Screen) => {
    switch (v.k) {
      case "add": return !v.route && !v.link ? <GetStarted add={{ rental: v.rental, onClose: cars.pop }} /> : <AddCar route={v.route} link={v.link} onClose={cars.pop} onAnalyse={() => toChat(() => agent.analyse())} onSetup={() => { cars.clear(); goTab(HOME); }} />;
      case "edit": return <EditCar id={v.id} />;
      case "booking": return <BookingProfile id={v.id} />;
      case "driving": return <DrivingProfile id={v.id} />;
      case "activity": return <Activity onUpload={() => toChat(agent.sendReceipt)} />;
      case "connectors": return <Connectors onBack={cars.pop} />;
      case "task": return <TaskDetail id={v.id} onChat={() => toChat()} />;
      case "aiShare": return <AiShare onAllow={() => allowed("aiShare")} />;
      case "parked": return <Parked onDone={() => allowed("parked")} />;
      case "freeTrial": return <FreeTrial onDone={() => { if (cars.plan === "none") cars.setSetup("open"); cars.clear(); }} />;
      case "plans": return <Plans onDone={cars.clear} />;
      case "subscription": return <Subscription />;
      case "report": return <Report insured={agent.b.insured} onBook={() => toChat(agent.bookBrakes)} onUpdate={() => agent.setB((b) => ({ ...b, insured: true }))} onSort={() => toChat(agent.bookBrakes)} />;
      case "finder": return <Finder onBack={cars.pop} onPick={(p) => {
        if (v.for !== "chat") cars.update(v.for, { dealer: p.name, city: `${p.city} · ${p.mi} mi away` });
        if (v.for === "chat" || v.for === cars.car?.id) agent.pickPlace(p);
        cars.pop();
      }} />;
    }
  };

  // how many tasks are waiting on you
  const needs = cars.car?.full && !ended ? cars.tasks.filter((t) => t.state === "needs").length : 0;
  const onTasks = at === TASKS && !stage.open;
  const press = { onPressIn: stage.pressIn, onPressOut: stage.pressOut };
  const ground = stage.open ? C.bg : inChat ? (agent.msgs.length > 0 ? INTRO_BG : C.bg) : at === TASKS ? BG : C.bg; // the fade matches whichever background is showing
  return (
    <View style={[s.root, { backgroundColor: ground }]}>
      <Page i={TASKS} x={x}><Tasks bottom={bar} onMenu={onMenu} onCar={openCar} onCall={startCall} {...press} /></Page>
      <Page i={HOME} x={x}>
        <CarPage bottom={bar} w={widgets} stage={stage} onMenu={onMenu} onCar={openCar} onCars={() => setCarsOpen(true)} onTrial={() => (ended ? cars.push({ k: "plans" }) : cars.plan === "none" ? cars.push({ k: "freeTrial" }) : setTrial(true))}
          onLook={() => first(() => { goChat(); agent.choices(); })} onOnIt={() => showOnIt(true)} onConnectors={() => cars.push({ k: "connectors" })} onAsk={ask}
          onReceipt={() => pick("files")} onLive={startLive} onChat={focusChat} onCalendar={() => agent.setCalSheet(true)} />
      </Page>
      <Page i={MORE} x={x}><More bottom={bar} onMenu={onMenu} onAsk={ask} /></Page>
      <Page i={CHAT} x={x}>
        <AgentCtx.Provider value={agent}><ChatHome onMenu={onMenu} onAsk={ask} onReceipt={() => pick("files")} active={inChat} onCall={startCall} onCar={openCar} {...press} bottom={bar} msgs={agent.msgs} prev={agent.prev.length > 0} onPrev={agent.resume} typing={agent.typing} streamId={agent.streamId} status={agent.status} /></AgentCtx.Provider>
      </Page>
      <MyCar stage={stage} bottom={bar} onClose={() => stage.hide()} onCars={() => setCarsOpen(true)} onSheet={setSheet} onSees={() => setSees(true)} a={{ ask, receipt: () => pick("files") }} />
      <CarStage stage={stage} x={x} />
      <Events open={events} at={ev} bottom={bar} onMenu={onMenu} onAdd={() => { setText("Add an event: "); focusChat(); }} onSheet={setSheet} />

      {/* the tab bar's fill: solid up to the middle of the composer, then fading out to clear at the composer's top edge.
          The sized View keeps the Svg to that strip */}
      <View pointerEvents="none" style={[s.fade, { height: composerAt + 48 }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={ground} stopOpacity="0" />
            <Stop offset={24 / (composerAt + 48)} stopColor={ground} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#fade)" />
      </Svg>
      </View>

      <View style={[s.bar, { paddingBottom: insets.bottom + 4 }]}>
        <View style={s.tabs}>
          <Animated.View style={[s.pill, pillStyle]} />
          {["Home", "Chat", "Tasks", "More"].map((label, i) => (
            <Press key={label} onPress={() => goTab(i)} style={s.tab} label={label}>
              {i === HOME ? <SvgXml xml={HOUSE(stage.open || at === HOME ? C.ink : C.grey)} width={18} height={19} />
                : i === CHAT ? <G n="chat" size={22} color={inChat && !stage.open ? C.ink : C.grey} />
                : i === TASKS ? <CarSideIcon color={onTasks ? C.ink : C.grey} />
                : <MoreIcon color={at === MORE && !stage.open ? C.ink : C.grey} />}
              {/* how many things need you, as in the "CarXprt is on it" widget */}
              {i === TASKS && needs > 0 && <View style={s.badge}><Text style={s.badgeText}>{needs}</Text></View>}
            </Press>
          ))}
        </View>
      </View>

      <Animated.View style={[s.bar, { bottom: composerAt }, inset, lift]}>
        {onTasks && ended ? (
          <Press scale={0.98} label="Pick a plan to start new tasks" onPress={() => cars.push({ k: "plans" })}><Glass style={s.composer} tint="rgba(255,255,255,0.5)"><G n="lock" size={20} color={C.grey} /><Text style={[s.input, { height: 22, lineHeight: 22, color: C.grey }]}>Pick a plan to start new tasks</Text></Glass></Press>
        ) : (
          <Glass style={s.composer} tint="rgba(255,255,255,0.5)">
            <Press label="Add" onPress={() => setAddOpen((v) => !v)}><G n="add" size={24} /></Press>
            <TextInput ref={inputRef} style={s.input} placeholder={onTasks ? "Start a new task…" : at === MORE && !stage.open ? "Search..." : cars.car ? `Ask your ${cars.car.name}${cars.car.name.length > 14 ? "" : " anything"}…` : "Ask me anything…"} placeholderTextColor="#9E9E9E" returnKeyType="send"
              value={text} onChangeText={setText} onFocus={() => { setAddOpen(false); goChat(); }} onSubmitEditing={send} submitBehavior="submit" />
            {/* the mic turns into a send button once there's something to send */}
            {text.trim() ? (
              <Press label="Send" onPress={send}><View style={s.send}><ArrowUp size={20} color="#FFF" strokeWidth={2.25} /></View></Press>
            ) : (
              <Press label="Dictate"><G n="mic" size={24} /></Press>
            )}
          </Glass>
        )}
      </Animated.View>
      <AddMenu open={addOpen} bottom={composerAt + 48 + 12} rest={composerAt} kb={kb.height} onPick={pick} onClose={() => setAddOpen(false)} />
      <OnItSheet open={onIt} onClose={() => showOnIt(false)} />
      <AddWidgetsSheet w={widgets} />
      <CalendarSheet open={agent.calSheet} onClose={() => agent.setCalSheet(false)} onPick={agent.connect} />
      <VoiceCall open={call} onClose={() => setCall(false)} onLive={() => { setCall(false); setLive(true); }} />
      <CarMenu open={carsOpen} top={insets.top + (stage.open ? 212 : 80)} onClose={() => setCarsOpen(false)} onInfo={openCar} />
      <MyCarSheet id={sheet} onClose={() => setSheet(null)} a={{ sheet: setSheet, ask, receipt: () => pick("files") }} />
      <SeesSheet open={sees} onClose={() => setSees(false)} />
      <TrialSheet open={trial} onClose={() => setTrial(false)} onBook={() => ask("Find a slot for my brake pads")} onLive={startLive} />
      <LockedSheet what={gate} onClose={() => setGate(null)} />
      {cars.stack.map((v) => <Push key={v.key} onBack={cars.pop} up={v.k === "add"} bg={v.k === "activity" || v.k === "connectors" ? C.bg : undefined}>{screen(v)}</Push>)}
      <LiveMode open={live} onClose={() => setLive(false)} />
    </View>
  );
}

// a page slides in from the side; each is a screen-width apart, so x moves them all together
function Page({ i, x, children }: { i: number; x: SharedValue<number>; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (i - x.value) * width }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  composer: { height: 48, borderRadius: 24, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 12 },
  send: { width: 32, height: 32, borderRadius: 16, marginRight: -4, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  input: { ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 48 },
  tabs: { flexDirection: "row", alignSelf: "center", gap: TAB_GAP, paddingVertical: 10 },
  pill: { position: "absolute", top: 10, left: 0, width: TAB_W, height: 40, borderRadius: 20, backgroundColor: C.lime },
  badge: { position: "absolute", left: 40, top: 2, width: 18, height: 18, borderRadius: 9, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  badgeText: { ...F.medium, fontSize: 12, lineHeight: 16, color: "#FFF" },
  tab: { width: TAB_W, height: 40, alignItems: "center", justifyContent: "center" },
});
