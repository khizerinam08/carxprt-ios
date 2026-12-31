import { AView, View } from "./Box";
import { NOW } from "./repeats";
import { ArrowUp } from "./sheetIcons";
import { useEffect, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions } from "react-native";
import { Extrapolation, interpolate, useAnimatedKeyboard, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { SvgXml } from "react-native-svg";
import { AddCar } from "./AddCar";
import { CarPage } from "./CarPage";
import { AddWidgetsSheet, useWidgets } from "./Widgets";
import { CarMenu } from "./CarMenu";
import { CarStage, useStage } from "./CarStage";
import { AgentCtx, forgetChat, useAgent } from "./Agent";
import { Connectors } from "./Connectors";
import { AiShare, Parked } from "./FirstTime";
import { Events } from "./Events";
import { Finder } from "./Finder";
import { G } from "./Glyph";
import { GetStarted } from "./GetStarted";
import { Glass } from "./Glass";
import { ChatHome } from "./Home";
import { MoreIcon, TaskListIcon } from "./icons";
import { OnItSheet } from "./OnItSheet";
import { LiveMode } from "./LiveMode";
import { More } from "./More";
import { MyCar, SeesSheet } from "./MyCar";
import type { SheetId } from "./MyCarCards";
import { MyCarSheet } from "./MyCarSheets";
import { StopSheet } from "./Visit";
import { LicenseSheet, TheirSite, type SiteAt, type SiteEnd } from "./Ask";
import { AddMenu, CalendarSheet, VoiceCall, type AddPick } from "./Overlays";
import { BANNER, Badge, Banner, NeedsSheet, usePing } from "./Ping";
import { Press } from "./Press";
import { Activity, BookingProfile, DrivingProfile, EditCar } from "./Profiles";
import { Report } from "./Report";
import { CANCELED, REG, bookedOn, myTurn, TOLL, freshFor, useCars, type Screen, type TaskId } from "./store";
import { JOBS, TaskDetail } from "./Tasks";
import { Tasks } from "./TaskList";
import { FreeTrial, LockedSheet, Plans, Subscription, TrialSheet } from "./Trial";
import { Account, Settings } from "./Settings";
import { HOUSE } from "./svgs";
import { C, CHAT, F, HOME, MORE, TASKS, twin, styled } from "./theme";
import { Push } from "./ui";
import { RepeatPage } from "./Scheduled";
import { ArrangeSheet } from "./Arrange";
import { IdeaSheet, type Pick } from "./Idea";
import { NAMES, type Job } from "./visits";
import { BillSheets, PayPage } from "./Paying";
import type { Scene } from "./bills";
import { Handle, PaperSheets, Paperwork, Shares, TitleSheet } from "./Paperwork";

/* The four tabs (Home, Chat, Tasks, More) under one glass composer and the lime-pill tab bar. Every screen stays mounted.
   From back to front: the pages side by side, My car, the one car on top of them all, Events, then the bar and the sheets. */

const TAB_W = 72;
const TAB_GAP = 8;

type Props = { tab: number; x: SharedValue<number>; onTab: (i: number, now?: boolean) => void; onMenu: () => void; onLock: (locked: boolean) => void; ask: { n: number; to: string }; events: boolean; ev: SharedValue<number>; inputRef: RefObject<ComponentRef<typeof TextInput> | null>; cover?: ReactNode };

export function Shell({ tab, x, onTab, onMenu, onLock, ask: req, events, ev, inputRef, cover }: Props) {
  const at = events ? -1 : tab; // Events covers the pages, so no tab is the current one
  const inChat = at === CHAT;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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

  // the one conversation with the agent; tapping the composer keeps you on the page, and sending opens it
  const cars = useCars(), { ended, locked } = cars;
  const agent = useAgent(cars.car?.name ?? null, locked, cars.plan === "none", cars.who, !!cars.car && !cars.car.full && !cars.car.plate && !cars.car.vin, (day) => cars.setTask("brake", "done", `Booked for Dec ${day}`, { news: `Brake service booked, Dec ${day}` }));
  const [text, setText] = useState("");
  const [writing, setWriting] = useState(false); // the composer has the keyboard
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
    if (!locked && cars.car && /grind|nois|squeal|squeak/i.test(q)) cars.setTask("brake", "running", "Finding service centers", { at: 0.25 });
  };
  const send = () => { ask(text); setText(""); };
  const [carTab, setCarTab] = useState(0);
  const showCar = (i: number) => { inputRef.current?.blur(); setAddOpen(false); setCarTab(i); stage.show(); };
  const openCar = () => showCar(0);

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
  const [idea, setIdea] = useState<TaskId | null>(null); // something it could start, opened up
  const [list, setList] = useState(false); // everything that needs you, from the banner
  const lock = onIt || call || live || !!gate || carsOpen || !!sheet || sees || trial || list || agent.licSheet || agent.titleSheet || agent.script.homes || !!agent.script.bills.sheet || !!agent.script.del || agent.visits.asking || !!cars.arrange || !!idea || agent.calSheet || widgets.sheet || stage.open || cars.intro || cars.stack.length > 0;
  useEffect(() => { onLock(lock); }, [lock]);
  // full screens cover everything, so the composer lets go of the keyboard
  useEffect(() => { if (cars.stack.length) { inputRef.current?.blur(); setAddOpen(false); } }, [cars.stack.length]);
  // going to another page puts the keyboard away. Sending goes to the chat, and there it stays up
  useEffect(() => { if (!inChat) inputRef.current?.blur(); }, [at]);
  // the side menu asks for these two
  useEffect(() => { if (!req.n) return; const sc = req.to.split("scene:")[1]; if (sc) toChat(() => play(sc)); else if (req.to === "live") startLive(); else if (cars.car) openCar(); else cars.push({ k: "add" }); }, [req.n]);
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
  const toChat = (then?: () => void) => { cars.clear(); goChat(); if (then) setTimeout(then, 700); };
  // prototype only: the ones you can’t get to by tapping
  const play = (k: string) => { const b = agent.script.bills; if (k === "linkOut") b.linkOut(); else if (k === "linkNo") b.linkNo(); else if (k === "call") agent.script.videos.fromCall(); else b.scene(k as Scene); };
  // back from a scheduled task, you’re on Tasks at that group
  const saw = useRef(cars.sched);
  useEffect(() => { if (saw.current === cars.sched) return; saw.current = cars.sched; if (stage.open) stage.hide(); onTab(TASKS, true); }, [cars.sched]);
  const focusChat = () => { goChat(); setTimeout(() => inputRef.current?.focus(), 420); };
  // what happened on someone else's site
  const leftSite = (id: TaskId, r: SiteEnd, at: SiteAt) => {
    if (at === "book") { cars.pop(); return void setTimeout(() => agent.visits.site(r === "booked" || r === "stopped" ? r : "closed"), 320); }
    if (r === "booked") { cars.setTask(id, "done", "Booked for Dec 10", { news: `${JOBS[id].t} booked, Dec 10`, when: "Wed, Dec 10 · 9:30 AM" }); return cars.pop(); }
    if (r === "closed") { if (at !== "person") cars.setTask(id, at === "agree" ? "needs" : "running", at === "agree" ? REG.agree : REG.fill, at === "agree" ? myTurn() : { at: 0.4 }); return cars.pop(); }
    if (r === "sent") cars.setTask(id, "needs", REG.pay, { news: "Registration is ready to pay" });
    else if (r === "refused") cars.setTask(id, "needs", REG.agree, myTurn());
    else cars.setTask(id, "done", "You stopped this one", CANCELED);
    if (at === "person") return cars.pop();
    toChat(() => (r === "sent" ? agent.tell("The DMV has the form. It’s ready to pay when you are.", "registration") : agent.tell(r === "refused" ? "The DMV needs you to confirm both. It’s in your tasks when you’re ready." : "Okay, I stopped. Nothing was sent to the DMV.")));
  };
  // the welcome screen fades in first, then what was under it is tidied away
  const leave = (then: () => void) => { inputRef.current?.blur(); stage.hide(); cars.startIntro(); setTimeout(then, 700); };
  const screen = (v: Screen) => {
    switch (v.k) {
      case "add": return !v.route && !v.link ? <GetStarted add={{ rental: v.rental, onClose: cars.pop, onAdded: () => { cars.clear(); goTab(HOME); } }} /> : <AddCar route={v.route} link={v.link} onClose={cars.pop} onAnalyse={() => toChat(() => agent.analyse())} onSetup={() => { cars.clear(); goTab(HOME); }} />;
      case "edit": return <EditCar id={v.id} />;
      case "booking": return <BookingProfile id={v.id} />;
      case "driving": return <DrivingProfile id={v.id} />;
      case "activity": return <Activity onUpload={() => toChat(agent.sendReceipt)} />;
      case "connectors": return <Connectors onBack={cars.pop} />;
      case "task": return <TaskDetail id={v.id} onChat={() => toChat()} onPay={(id) => toChat(() => agent.script.bills.payTask(id))} />;
      case "pay": return <PayPage mode={v.mode} bill={agent.script.bills.bill} onEnd={(r) => { cars.pop(); setTimeout(() => agent.script.bills.left(v.mode, r), 420); }} />;
      case "site": return <TheirSite at={v.at} you={v.you} task={v.task} visit={v.visit} onEnd={(r, at) => leftSite(v.task, r, at)} />;
      case "repeat": return <RepeatPage id={v.id} onNow={(r) => (locked ? cars.push({ k: "plans" }) : toChat(() => first(() => agent.script.now(r), r.kind === "visit")))} />;
      case "paperwork": return <Paperwork open={v.open} onPhoto={() => toChat(agent.script.addPhoto)} />;
      case "handle": return <Handle />;
      case "shares": return <Shares />;
      case "aiShare": return <AiShare onAllow={() => allowed("aiShare")} />;
      case "parked": return <Parked onDone={() => allowed("parked")} />;
      case "freeTrial": return <FreeTrial onDone={() => { if (cars.plan === "none") cars.setSetup("open"); cars.clear(); }} />;
      case "plans": return <Plans onDone={cars.clear} />;
      case "subscription": return <Subscription />;
      case "settings": return <Settings onCustomize={() => { cars.clear(); onTab(HOME, true); showCar(1); }} onSignOut={() => leave(cars.clear)} />;
      case "account": return <Account onDelete={() => leave(() => { forgetChat(); cars.wipe(); })} />;
      case "report": return <Report insured={agent.b.insured} onBook={() => toChat(agent.bookBrakes)} onUpdate={() => agent.setB((b) => ({ ...b, insured: true }))} onSort={() => toChat(agent.bookBrakes)} />;
      case "finder": return <Finder onBack={cars.pop} onPick={(p) => {
        if (v.for !== "chat") cars.update(v.for, { dealer: p.name, city: `${p.city} · ${p.mi} mi away` });
        if (v.for === "chat" || v.for === cars.car?.id) agent.pickPlace(p);
        cars.pop();
      }} />;
    }
  };

  // how many tasks are waiting on you
  const needs = cars.car && !ended ? cars.tasks.filter((t) => t.state === "needs").length : 0;
  const onTasks = at === TASKS && !stage.open;
  // the number on Tasks, and the banner. It waits while you type, and keeps quiet about what the chat is already asking
  const shown = !lock && !stage.open;
  const typing = !!text.trim();
  // the banner lives on one page and slides with it. Once you've arrived somewhere else it's put away, and the next one comes up there
  const [page, setPage] = useState(at), moving = page !== at, chatty = page === CHAT;
  const host = shown && !addOpen && !typing && page >= 0;
  const talking = chatty && cars.tasks.every((t) => t.state !== "needs" || !!t.scene || agent.visits.active(t.id) || (t.id === "registration" && agent.msgs.some((m) => (m.card === "ask" || m.card === "sendCheck") && !agent.answered(m.id))));
  const [away, setAway] = useState(false), [back, setBack] = useState(0); // the countdown's card is scrolled out of sight; bring it back
  const quiet = chatty && !away; // its card is counting right there
  const until = quiet ? undefined : agent.visits.count?.until, booking = !quiet && !!agent.visits.now && !agent.visits.now.slow;
  // one that repeats gets booked today
  const [put, setPut] = useState(false);
  const due = locked ? undefined : cars.repeats.find((r) => r.car === cars.car?.id && r.kind === "visit" && r.book && r.next === NOW);
  useEffect(() => setPut(false), [due?.id]);
  const ping = usePing({ tasks: cars.tasks, fresh: freshFor(cars.car), car: cars.car?.id, needs, live: shown, host, talking, chat: chatty, onTasks: onTasks && !lock && !moving, moving, behind: !!until || booking || (!!due && !put) });
  // it says so once: when something else takes its place, or you open a page or type, it's been seen
  const todayUp = host && !!due && !put && !until && !booking && !ping.job, sawToday = useRef(false);
  useEffect(() => { if (sawToday.current && !todayUp) setPut(true); sawToday.current = todayUp; }, [todayUp]);
  const arrive = useRef(() => {});
  arrive.current = () => { if (host && due && !until && !booking && !ping.job) setPut(true); ping.gone(); setPage(at); };
  useEffect(() => { if (!moving) return; if (ping.flying()) return arrive.current(); const t = setTimeout(() => arrive.current(), 400); return () => clearTimeout(t); }, [at, moving]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: (page - x.value) * width }] }), [page, width]);
  const hop = useAnimatedStyle(() => ({ transform: [{ scale: ping.hop.value }] }));
  const today = due && !put ? { onOpen: () => { setPut(true); cars.push({ k: "repeat", id: due.id }); setTimeout(cars.showSched, 450); }, onAway: () => setPut(true) } : undefined;
  const room = until || booking || today || ping.job || ping.wait ? BANNER + 8 : 0; // so the last card can scroll clear of it
  const roomOn = (i: number) => (page === i ? room : 0);
  const openTask = (id: TaskId | null) => {
    if (!id) return setList(true);
    const t = cars.tasks.find((x) => x.id === id);
    if (t?.state === "ready") return setIdea(id);
    if (agent.visits.active(id) && t?.state !== "done") return goChat();
    if (t?.scene && id === "registration" && t.state !== "done") return first(() => { goChat(); setTimeout(agent.renew, 320); });
    if (id !== "registration" || (t && (t.state === "done" || t.line === REG.pay))) return cars.push({ k: "task", id });
    if (t?.line === REG.agree || t?.line === REG.fill) return cars.push({ k: "site", at: t.line === REG.agree ? "agree" : "fill", task: id });
    first(() => { goChat(); setTimeout(agent.renew, 320); });
  };
  // from My car: the same sheet as from Tasks, or the chat if it isn't waiting there
  const rotate = () => { const t = cars.tasks.find((x) => x.id === "rotation"); if (t && t.state !== "done") openTask("rotation"); else ask(bookedOn(t) ? "Change my tire rotation booking" : "Book my tire rotation"); };
  // from its row or its drawer: it starts in the chat, with your usual
  const start = (id: TaskId, p: Pick = {}) => {
    setIdea(null);
    if (locked) return cars.push({ k: "plans" });
    if (id === "registration") return first(() => { goChat(); setTimeout(() => agent.start(), 420); });
    if (id === "toll") return toChat(() => agent.script.bills.payTask(id));
    first(() => { goChat(); setTimeout(() => agent.visits.want(id === "recall" ? "brake" : (id as Job), `Book my ${NAMES[id === "recall" ? "brake" : (id as Job)][1]}`, p.visit), 420); }, true);
  };
  // the car works while you look around: a little after you sign in, the toll check finds one
  const tolls = cars.owner.back && !!cars.car?.full && !ended && cars.tasks.some((t) => t.id === "toll" && t.state === "running");
  useEffect(() => { if (!tolls || !shown) return; const t = setTimeout(() => cars.setTask("toll", "needs", TOLL, { news: "Toll invoice, $12.40" }), 12000); return () => clearTimeout(t); }, [tolls, shown]);
  // you closed their site while it was typing: it carries on, up to the part only you can do
  const filling = cars.tasks.some((t) => t.line === REG.fill) && !cars.stack.length;
  useEffect(() => { if (!filling) return; const t = setTimeout(() => cars.setTask("registration", "needs", REG.agree, myTurn()), 4000); return () => clearTimeout(t); }, [filling]);
  // nobody came back in time, so their page closed
  const turn = cars.stack.length ? undefined : cars.tasks.find((t) => t.until)?.until;
  useEffect(() => { if (!turn) return; const t = setTimeout(() => cars.setTask("registration", "needs", "Their page closed", { news: "The DMV’s page closed", scene: "closed" }), Math.max(0, turn - Date.now())); return () => clearTimeout(t); }, [turn]);
  const press = { onPressIn: stage.pressIn, onPressOut: stage.pressOut };
  const ground = stage.open ? C.bg : inChat ? (agent.msgs.length > 0 ? C.bg : C.bg) : at === TASKS ? C.bg : C.bg; // the fade matches whichever background is showing
  return (
    <View style={[s.root, { backgroundColor: ground }]}>
      <Page i={TASKS} x={x}><Tasks active={onTasks} bottom={bar + roomOn(TASKS)} onAdd={() => first(() => { goChat(); setTimeout(agent.script.plan.start, 320); })} onOpen={openTask} onStart={(id) => start(id)} onMenu={onMenu} onCar={openCar} onCall={startCall} {...press} /></Page>
      <Page i={HOME} x={x}>
        <CarPage bottom={bar + roomOn(HOME)} w={widgets} stage={stage} onMenu={onMenu} onCar={openCar} onCars={() => setCarsOpen(true)} onTrial={() => (ended ? cars.push({ k: "plans" }) : cars.plan === "none" ? cars.push({ k: "freeTrial" }) : setTrial(true))}
          onLook={() => first(() => { goChat(); agent.choices(); })} onOnIt={() => showOnIt(true)} onConnectors={() => cars.push({ k: "connectors" })} onAsk={ask}
          onReceipt={() => pick("files")} onLive={startLive} onChat={focusChat} onCalendar={() => agent.setCalSheet(true)} />
      </Page>
      <Page i={MORE} x={x}><More bottom={bar + roomOn(MORE)} onMenu={onMenu} onAsk={ask} /></Page>
      <Page i={CHAT} x={x}>
        <AgentCtx.Provider value={agent}><ChatHome onMenu={onMenu} onAsk={ask} onReceipt={() => pick("files")} active={inChat} onCall={startCall} onCar={openCar} {...press} bottom={bar} over={roomOn(CHAT)} onAway={setAway} back={back} msgs={agent.msgs} prev={agent.prev.length > 0} onPrev={agent.resume} typing={agent.typing} streamId={agent.streamId} status={agent.status} /></AgentCtx.Provider>
      </Page>
      <MyCar stage={stage} bottom={bar} onClose={() => stage.hide()} onCars={() => setCarsOpen(true)} onSheet={setSheet} onSees={() => setSees(true)} onPapers={() => first(() => toChat(agent.script.setup))} start={carTab} a={{ ask, receipt: () => pick("files") }} />
      <CarStage stage={stage} x={x} />
      <Events open={events} at={ev} bottom={bar} onMenu={onMenu} onAdd={() => { setText("Add an event: "); inputRef.current?.focus(); }} onSheet={setSheet} />

      {/* writing on a page that isn't the chat: a touch anywhere on the page puts the keyboard away, and what you wrote stays */}
      {writing && !inChat && <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close keyboard" onPressIn={() => inputRef.current?.blur()} />}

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
          <AView style={[s.pill, pillStyle]} />
          {["Home", "Chat", "Tasks", "More"].map((label, i) => (
            <Press key={label} onPress={() => goTab(i)} style={s.tab} label={label}>
              {i === HOME ? <SvgXml xml={HOUSE(stage.open || at === HOME ? C.onLime : C.grey)} width={18} height={19} />
                : i === CHAT ? <G n="chat" size={22} color={inChat && !stage.open ? C.onLime : C.grey} />
                : i === TASKS ? <AView style={hop}><TaskListIcon color={onTasks ? C.onLime : C.grey} /></AView>
                : <MoreIcon color={at === MORE && !stage.open ? C.onLime : C.grey} />}
            </Press>
          ))}
        </View>
      </View>

      <AView style={[s.bar, { bottom: composerAt }, inset, lift]}>
        {onTasks && ended ? (
          <Press scale={0.98} label="Pick a plan to start new tasks" onPress={() => cars.push({ k: "plans" })}><Glass style={[s.composer, { gap: 12, paddingHorizontal: 16 }]} tint={C.bar}><G n="lock" size={20} color={C.grey} /><Text style={[s.input, { height: 22, lineHeight: 22, color: twin("#80807E", "#9A9A9A") }]}>Pick a plan to start new tasks</Text><G n="mic" size={20} /></Glass></Press>
        ) : (
          <Glass style={s.composer} tint={C.bar}>
            <Press label="Add" onPress={() => setAddOpen((v) => !v)}><G n="add" size={24} /></Press>
            <TextInput ref={inputRef} style={s.input} placeholder={onTasks ? "Start a new task…" : at === MORE && !stage.open ? "Search..." : cars.car ? `Ask your ${cars.car.name}${cars.car.name.length > 14 ? "" : " anything"}…` : "Ask me anything…"} placeholderTextColor={twin("#9E9E9E", "#9A9A9A")} returnKeyType="send"
              value={text} onChangeText={setText} onFocus={() => { setAddOpen(false); setWriting(true); }} onBlur={() => setWriting(false)} onSubmitEditing={send} submitBehavior="submit" />
            {/* the mic turns into a send button once there's something to send */}
            {text.trim() ? (
              <Press label="Send" onPress={send}><View style={s.send}><ArrowUp size={20} color={C.onInk} strokeWidth={2.25} /></View></Press>
            ) : (
              <Press label="Dictate"><G n="mic" size={24} /></Press>
            )}
          </Glass>
        )}
      </AView>
      {/* over the composer, so the dot can fall past it from the banner */}
      <View pointerEvents="none" style={[s.badge, { bottom: insets.bottom + 4 + 32, left: width / 2 + TAB_GAP / 2 + 43 }]}><Badge p={ping} dark={onTasks} /></View>
      {host && <AView key={page} pointerEvents="box-none" style={[s.bar, { bottom: composerAt + 48 + 8 }, slide]}><AView pointerEvents="box-none" style={lift}><Banner p={ping} tasks={cars.tasks} until={until} now={booking} today={today} inChat={chatty} onOpen={openTask} onCount={() => (inChat ? setBack((n) => n + 1) : goChat())} /></AView></AView>}
      <AddMenu open={addOpen} bottom={composerAt + 48 + 12} rest={composerAt} kb={kb.height} onPick={pick} onClose={() => setAddOpen(false)} />
      <NeedsSheet open={list} tasks={cars.tasks} onClose={() => setList(false)} onOpen={(id) => { setList(false); openTask(id); }} onTasks={() => { setList(false); goTab(TASKS); }} />
      <LicenseSheet open={agent.licSheet} onClose={() => agent.setLicSheet(false)} onSave={agent.saveLicense} />
      <TitleSheet open={agent.titleSheet} onClose={() => agent.setTitleSheet(false)} onSave={agent.saveTitle} />
      <AgentCtx.Provider value={agent}><PaperSheets /><BillSheets b={agent.script.bills} /></AgentCtx.Provider>
      <StopSheet a={agent.visits} />
      <OnItSheet open={onIt} onClose={() => showOnIt(false)} />
      <AddWidgetsSheet w={widgets} />
      <CalendarSheet open={agent.calSheet} onClose={() => agent.setCalSheet(false)} onPick={agent.connect} />
      <VoiceCall open={call} onClose={() => setCall(false)} onLive={() => { setCall(false); setLive(true); }} />
      <CarMenu open={carsOpen} top={insets.top + (stage.open ? 212 : 80)} onClose={() => setCarsOpen(false)} onInfo={openCar} />
      <MyCarSheet id={sheet} onClose={() => setSheet(null)} a={{ sheet: setSheet, ask, receipt: () => pick("files"), rotate }} />
      <SeesSheet open={sees} onClose={() => setSees(false)} />
      <TrialSheet open={trial} onClose={() => setTrial(false)} onBook={() => ask("Find a slot for my brake pads")} onLive={startLive} />
      <LockedSheet what={gate} onClose={() => setGate(null)} />
      {/* buyer mode lies over all of it, so owner mode is as you left it when you come back */}
      {cover}
      {cars.stack.map((v) => <Push key={v.key} onBack={cars.pop} up={v.k === "add"} bg={["activity", "connectors", "settings", "account"].includes(v.k) ? C.bg : undefined}>{screen(v)}</Push>)}
      <IdeaSheet id={idea} onClose={() => setIdea(null)} onGo={start} />
      <ArrangeSheet onNow={(r) => (locked ? cars.push({ k: "plans" }) : toChat(() => first(() => agent.script.now(r), r.kind === "visit")))} />
      <LiveMode open={live} onClose={() => setLive(false)} />
    </View>
  );
}

// a page slides in from the side; each is a screen-width apart, so x moves them all together
function Page({ i, x, children }: { i: number; x: SharedValue<number>; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (i - x.value) * width }] }));
  return <AView style={[StyleSheet.absoluteFill, style]}>{children}</AView>;
}

const s = styled(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  fade: { position: "absolute", left: 0, right: 0, bottom: 0 },
  bar: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  composer: { height: 48, borderRadius: 24, flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 12 },
  send: { width: 32, height: 32, borderRadius: 16, marginRight: -4, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  input: { ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 48 },
  tabs: { flexDirection: "row", alignSelf: "center", gap: TAB_GAP, paddingVertical: 10 },
  pill: { position: "absolute", top: 10, left: 0, width: TAB_W, height: 40, borderRadius: 20, backgroundColor: C.lime },
  badge: { position: "absolute" },
  tab: { width: TAB_W, height: 40, alignItems: "center", justifyContent: "center" },
}));
