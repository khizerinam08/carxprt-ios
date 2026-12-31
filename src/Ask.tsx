import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Easing, FadeIn, FadeOut, LinearTransition, useAnimatedKeyboard, useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { AView, View, TextInput } from "./Box";
import { HOMES, HOME_ASK, OWNS, useAgentCtx } from "./Agent";
import { G, type GlyphName } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { REG, answersLine, openAnswers, stopped, useCars, type Papers, type TaskId } from "./store";
import { C, F, SPRING, twin, styled } from "./theme";
import { Btn, CarPic, Swap, T, u } from "./ui";

/* What the car asks you while it fills in someone else's form (Figma "Questions", 2123:11081 to 2123:11858).
   In the chat: the answers it's missing, a card read from a photo, and a check before it sends. Then their site,
   drawn as a sample: nothing real is opened, ticked or sent. */

// ── in the chat ──
export function AskFrame({ icon, t, sub, pill, top, children }: { icon: GlyphName; t: string; sub: string; pill?: { t: string; lime?: boolean }; top?: ReactNode; children: ReactNode }) {
  return (
    <AView layout={LinearTransition.duration(280)} style={[z.card, !!top && { padding: 12 }]}>
      {top}
      <View style={[u.row, { gap: 12 }, !!top && { paddingHorizontal: 4 }]}>
        {!top && <View style={z.tile}><Swap k={icon}><G n={icon} size={18} /></Swap></View>}
        <View style={{ flex: 1, gap: 2 }}><Swap k={t}><T m lh={22} numberOfLines={2}>{t}</T></Swap><Swap k={sub}><T s={14} lh={18} c={C.grey}>{sub}</T></Swap></View>
        {pill && <Swap k={pill.t}><View style={{ height: 26, borderRadius: 13, justifyContent: "center", paddingHorizontal: 10, backgroundColor: pill.lime ? C.lime : C.up }}><T s={12} m lh={16} c={pill.lime ? C.onLime : C.grey}>{pill.t}</T></View></Swap>}
      </View>
      {children}
    </AView>
  );
}
export const Plain = ({ label, onPress }: { label: string; onPress: () => void }) => <Press scale={0.98} label={label} onPress={onPress}><View style={{ height: 40, alignItems: "center", justifyContent: "center" }}><T m lh={22}>{label}</T></View></Press>;
function Pick({ q, items, v, onPick }: { q: string; items: string[]; v?: string; onPick?: (v: string) => void }) {
  return (
    <View style={{ gap: 10 }}>
      <T m lh={22}>{q}</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {items.map((t) => <Press key={t} label={t} onPress={onPick && (() => onPick(t))}><View style={{ height: 44, borderRadius: 14, borderCurve: "continuous", paddingHorizontal: 16, justifyContent: "center", backgroundColor: v === t ? C.ink : C.up }}><T s={14} m lh={18} c={v === t ? C.onInk : C.ink}>{t}</T></View></Press>)}
      </View>
    </View>
  );
}
// how far along it is; the fill slides to each new step
function Bar({ at }: { at: number }) {
  const p = useSharedValue(at);
  useEffect(() => { p.value = withTiming(at, { duration: 400, easing: Easing.out(Easing.ease) }); }, [at]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: twin("#D0D0D0", "#484848"), overflow: "hidden" }}><AView style={[{ height: 6, borderRadius: 3, backgroundColor: C.ink }, fill]} /></View>;
}
export function AskCard({ id }: { id: number }) {
  const { papers, push, tasks } = useCars(), a = useAgentCtx(), done = a.answered(id);
  const [d, setD] = useState(papers.own), [s, setS] = useState(papers.home);
  // one you gave on a call counts too
  useEffect(() => { if (papers.home) setS(papers.home); if (papers.own) setD(papers.own); }, [papers]);
  const n = openAnswers({ ...papers, own: d, home: s });
  // once you've answered, the same card follows the renewal to the end
  const task = tasks.find((x) => x.id === "registration"), over = done && task?.state === "done", off = stopped(task);
  const step = !done ? 2 : task?.line === REG.agree || task?.line === REG.pay || over ? 4 : 3;
  return (
    <AskFrame icon={over && !off ? "check" : "dmv"} t={over && !off ? "Registration renewed" : "Registration renewal"} sub={done ? task?.line ?? "Answered" : n ? answersLine(n) : "All set"} pill={{ t: over ? (off ? "Stopped" : "Done") : `Step ${step} of 4` }}>
      <Bar at={over && !off ? 1 : [0.5, 0.75, 0.9][step - 2]} />
      {!done && <AView exiting={FadeOut.duration(160)} style={{ gap: 12 }}>
      <Pick q="Do you own me or lease me?" items={OWNS} v={d} onPick={setD} />
      {(papers.zip || s) && <Pick q={HOME_ASK} items={HOMES} v={s} onPick={setS} />}
      <View style={{ gap: 12, marginTop: 4 }}>
        <Btn label="Send answers" off={n > 0} onPress={() => a.sendAnswers(id, d!, s)} />
        <Plain label="I’ll fill it in on their page" onPress={() => push({ k: "site", at: "fill", you: true, task: "registration" })} />
      </View>
      </AView>}
    </AskFrame>
  );
}

// a line you can put right: the pencil opens it, the tick keeps it
export type Line = { k: keyof Papers | "car"; t: string; v: string; check?: boolean };
export function Lines({ rows, onEdit }: { rows: Line[]; onEdit?: (k: keyof Papers, v: string) => void }) {
  const [open, setOpen] = useState<string | null>(null), [text, setText] = useState("");
  return (
    <View style={{ borderRadius: 16, backgroundColor: C.up, paddingHorizontal: 16, paddingVertical: 4 }}>
      {rows.map((r, i) => {
        const on = open === r.k, keep = () => { setOpen(null); if (text.trim()) onEdit?.(r.k as keyof Papers, text.trim()); };
        return (
          <View key={r.k} style={[u.row, { gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <T s={14} lh={18} c={C.grey}>{r.t}{r.check && !on ? " · please check" : ""}</T>
              {on ? <TextInput autoFocus value={text} onChangeText={setText} onSubmitEditing={keep} returnKeyType="done" autoCorrect={false} style={{ ...F.medium, fontSize: 16, color: C.ink, height: 24, padding: 0 }} />
                : r.check ? <View style={{ alignSelf: "flex-start", maxWidth: "100%", borderRadius: 6, backgroundColor: C.lime, paddingHorizontal: 6, paddingVertical: 2 }}><T m lh={22} c={C.onLime} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{r.v}</T></View>
                : <T m lh={22} numberOfLines={1} c={r.v ? C.ink : twin("#757575", "#B0B0B0")}>{r.v || (onEdit ? "Tap the pencil to add it" : "Removed")}</T>}
            </View>
            {onEdit && r.k !== "car" && <Press label={on ? `Keep ${r.t}` : `Change ${r.t}`} onPress={on ? keep : () => { setText(r.v.startsWith("Ends in") ? "" : r.v); setOpen(r.k); }}><View style={[z.tile, { backgroundColor: on ? C.ink : C.soft }]}><G n={on ? "check" : "edit"} size={18} color={on ? C.onInk : C.ink} /></View></Press>}
          </View>
        );
      })}
    </View>
  );
}
const last4 = (v: string) => v.replace(/[^a-z0-9]/gi, "").slice(-4);

// read from a photo of your registration card. What it isn't sure of is marked
export function ReadCard({ id }: { id: number }) {
  const { car, setPapers } = useCars(), a = useAgentCtx(), done = a.answered(id);
  const [v, setV] = useState<Papers>({ plate: `${car?.plate || "TYC 4821"} · ${car?.state || "Virginia"}`, title: "4821", vin: "WP0AC2Y15RSA04821", ends: "Mar 31" });
  const [sure, setSure] = useState(false);
  return (
    <AskFrame icon="idCard" t="Registration card" sub={done ? "Saved" : "Read from your photo"}>
      <Lines rows={[{ k: "plate", t: "Plate", v: v.plate! }, { k: "title", t: "Title number", v: `Ends in ${v.title}` }, { k: "vin", t: "VIN", v: v.vin!, check: !sure && !done }, { k: "ends", t: "Registration ends", v: v.ends! }]}
        onEdit={done ? undefined : (k, t) => { if (k === "vin") setSure(true); setV((o) => ({ ...o, [k]: k === "title" ? last4(t) : t })); }} />
      {!done && <><Btn label="Save these" onPress={() => { setPapers(v); a.act(id, "read.go"); }} /><Btn tone="line" label="Take the photo again" onPress={() => a.act(id, "read.again")} /></>}
    </AskFrame>
  );
}

// the last look before anything leaves the app
export function SendCard({ id }: { id: number }) {
  const { car, papers: p, setPapers } = useCars(), a = useAgentCtx(), done = a.answered(id);
  const ready = !!p.zip && !!p.license && !!p.policy;
  return (
    <AskFrame icon="dmv" t="Registration renewal" sub={done ? "Checked" : "Nothing is paid yet"}>
      <Lines rows={[{ k: "car", t: "Car", v: car ? [car.year, car.model, car.trim].filter(Boolean).join(" ") : "" }, { k: "zip", t: "Home address", v: p.zip ?? "" }, { k: "license", t: "Your license", v: p.license ? `Ends in ${p.license}` : "" }, { k: "policy", t: "Insurance policy", v: p.policy ? `Ends in ${p.policy}` : "" }]}
        onEdit={done ? undefined : (k, t) => setPapers({ [k]: k === "license" || k === "policy" ? last4(t) : t })} />
      {!done && <><Btn off={!ready} label="Looks right, send it" onPress={() => a.act(id, "send.go")} /><Plain label="Not yet" onPress={() => a.act(id, "send.no")} /></>}
    </AskFrame>
  );
}

// ── your license number: typed once, then only the last 4 are kept ──
export function LicenseSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (last: string) => void }) {
  const insets = useSafeAreaInsets(), kb = useAnimatedKeyboard();
  const [v, setV] = useState("");
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => { if (!open) return; setV(""); const t = setTimeout(() => ref.current?.focus(), 420); return () => { clearTimeout(t); ref.current?.blur(); }; }, [open]);
  const room = useAnimatedStyle(() => ({ height: Math.max(insets.bottom, kb.height.value) }));
  const ok = last4(v).length === 4;
  const save = () => { if (ok) onSave(last4(v)); };
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12, gap: 12 }}>
        <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>Your license number</T><T lh={22} c={C.grey}>The DMV needs it for the renewal.</T></View>
        <View style={{ borderRadius: 14, borderCurve: "continuous", backgroundColor: C.soft, paddingHorizontal: 18, paddingVertical: 12, gap: 2 }}>
          <T s={14} lh={18} c={C.grey}>Driver’s license number</T>
          <TextInput ref={ref} value={v} onChangeText={setV} onSubmitEditing={save} placeholder="Type it here" placeholderTextColor={twin("#757575", "#9A9A9A")} autoCapitalize="characters" autoCorrect={false} returnKeyType="done" style={{ ...F.regular, fontSize: 16, color: C.ink, height: 24, padding: 0 }} />
        </View>
        <View style={[u.row, { gap: 8 }]}><G n="lock" size={16} color={C.grey} /><View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey}>I keep it locked. After this, only the last 4 show.</T></View></View>
        <Btn tone="line" label="Scan the card instead" onPress={() => setV("T62 41 7730")} />
        <Btn label="Save and carry on" off={!ok} onPress={save} />
      </View>
      <AView style={room} />
    </Sheet>
  );
}

// ── their site ──
const JOB: Partial<Record<TaskId, string>> = { fluid: "Brake fluid change", rotation: "Tire rotation", filter: "Cabin filter" };
export type SiteEnd = "sent" | "refused" | "stopped" | "closed" | "booked";
export type SiteAt = "fill" | "agree" | "person" | "book"; // book: watching it book a visit
export function TheirSite({ at: from, you, task, visit, onEnd }: { at: SiteAt; you?: boolean; task: TaskId; visit?: { where: string; when: string; stay: string }; onEnd: (r: SiteEnd, at: SiteAt) => void }) {
  const insets = useSafeAreaInsets();
  const { car, papers } = useCars();
  const [at, setAt] = useState(from);
  const [mine, setMine] = useState(!!you); // you took over the typing
  const full = visit ? [JOB[task] ?? "Brake service", visit.when, visit.stay] : [car?.plate || (papers.plate ?? "").split(" · ")[0], (papers.zip ?? "").replace(/\D/g, "").slice(-5), last4(car?.vin || papers.vin || "4821")];
  const [v, setV] = useState(you ? full : ["", "", ""]); // what I already filled in is still there
  const now = full.findIndex((t, i) => v[i].length < t.length);
  const typing = (at === "fill" || at === "book") && !mine;
  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => (now < 0 ? (visit ? onEnd("booked", at) : setAt("agree")) : setV((o) => o.map((x, i) => (i === now ? full[i].slice(0, x.length + 1) : x)))), now < 0 ? 1100 : v[now] ? 70 : 520);
    return () => clearTimeout(t);
  }, [typing, now, v]);
  const y = useSharedValue(0);
  useEffect(() => { y.value = withSpring((now < 0 ? 2 : now) * 84, SPRING); }, [now]);
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const [ticks, setTicks] = useState([false, false]);

  const page = at === "fill" || at === "book" ? <>
      <T s={20} m lh={24}>{visit ? "Book a visit" : "Your car"}</T>
      <View style={{ gap: 14 }}>
        {(visit ? ["Service", "Date and time", "While it’s in"] : ["Plate number", "ZIP code", "Last 4 of the VIN"]).map((t, i) => (
          <View key={t} style={{ gap: 6 }}>
            <T s={14} lh={18} c={C.grey}>{t}</T>
            <View style={[z.box, typing && now === i && { borderColor: C.ink, borderWidth: 1.5 }]}>{mine ? <TextInput value={v[i]} onChangeText={(x) => setV((o) => o.map((w, j) => (j === i ? x : w)))} accessibilityLabel={t} style={{ ...F.regular, fontSize: 16, color: C.ink, height: 44, padding: 0 }} /> : <T lh={22} numberOfLines={1}>{v[i]}</T>}</View>
          </View>
        ))}
        {typing && (
          <AView pointerEvents="none" style={[{ position: "absolute", left: 110, top: 54, flexDirection: "row", alignItems: "flex-start", gap: 4 }, move]}>
            <Svg width={20} height={20}><Path d="M1.5 1.5 L18.5 7.5 L10.5 10.5 L7.5 18.5 Z" fill={C.ink} stroke={C.surface} strokeWidth={1} /></Svg>
            <View style={{ height: 26, borderRadius: 13, backgroundColor: C.lime, justifyContent: "center", paddingHorizontal: 10 }}><T s={12} m lh={16} c={C.onLime} numberOfLines={1}>{car?.name}</T></View>
          </AView>
        )}
      </View>
    </> : at === "agree" ? <>
      <View style={{ gap: 14 }}><T s={20} m lh={24}>Please confirm</T><T lh={22} c={C.grey}>Every owner confirms these before renewing.</T></View>
      {["My car is insured", "My address is correct"].map((t, i) => <Tick key={t} t={t} on={ticks[i]} onPress={() => setTicks((o) => o.map((x, j) => (j === i ? !x : x)))} />)}
    </> : <>
      <T s={20} m lh={24}>One quick check</T>
      <Tick big t="I’m a person" on={ticks[0]} onPress={() => setTicks([!ticks[0], false])} />
    </>;
  const panel: { tag: string; turn?: boolean; t: string; sub: string; go: ReactNode; stop: string } = at === "agree"
    ? { tag: "Your turn", turn: true, t: "Only you can agree to this.", sub: "Tick what you’re happy with. I’ll do the rest.", go: <Btn label="Done, carry on" onPress={() => onEnd(ticks[0] && ticks[1] ? "sent" : "refused", at)} />, stop: "Stop this renewal" }
    : at === "person" ? { tag: "Your turn", turn: true, t: "Tick the box so I can book.", sub: "Their site stops me here. Nothing is booked yet.", go: <Btn label="Done, finish my booking" off={!ticks[0]} onPress={() => onEnd("booked", at)} />, stop: "Don’t book it" }
    : mine ? { tag: "Your turn", turn: true, t: "Over to you.", sub: "Change what you like. Nothing is sent yet.", go: <Btn label="Done, carry on" off={v.some((x) => !x.trim())} onPress={() => (visit ? onEnd("booked", at) : setAt("agree"))} />, stop: visit ? "Stop this booking" : "Stop" }
    : { tag: "Step 3 of 4", t: "I’m filling this in for you.", sub: "Close this if you like. I’ll keep going.", go: <Btn tone="line" label="Let me take over" onPress={() => setMine(true)} />, stop: visit ? "Stop this booking" : "Stop" };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8 }}>
      <View style={[u.row, { gap: 6, paddingLeft: 16, paddingRight: 66 }]}>
        <Press label="Close their site" onPress={() => onEnd("closed", at)}><View style={[u.round, { width: 44, height: 44, borderRadius: 22 }]}><G n="close" size={20} /></View></Press>
        <View style={[u.row, { flex: 1, height: 44, borderRadius: 22, backgroundColor: C.surface, justifyContent: "center", gap: 8 }]}><G n="lock" size={14} color={C.grey} /><T s={14} m lh={18}>{visit ? `${visit.where.toLowerCase().replace(/ /g, "")}.com` : at === "person" ? "riversideporsche.com" : "dmv.virginia.gov"}</T></View>
      </View>
      <View style={{ flex: 1, margin: 16, borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, overflow: "hidden" }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 24, gap: 14 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets><AView key={at} entering={FadeIn.duration(260)} style={{ gap: 14 }}>{page}</AView></ScrollView>
      </View>
      <View style={[z.panel, { paddingBottom: Math.max(16, insets.bottom + 2) }]}>
        <View style={u.between}><CarPic img={car?.img ?? null} hex={car?.hex} w={72} /><View style={{ height: 26, borderRadius: 13, justifyContent: "center", paddingHorizontal: 10, backgroundColor: panel.turn ? C.lime : C.soft }}><T s={12} m lh={16} c={panel.turn ? C.onLime : C.grey}>{panel.tag}</T></View></View>
        <View style={{ gap: 12, marginTop: 12, marginBottom: 12 }}><T s={20} m lh={24}>{panel.t}</T><T lh={22} c={C.grey}>{panel.sub}</T></View>
        {panel.go}
        <View style={{ height: 12 }} />
        <Plain label={panel.stop} onPress={() => onEnd("stopped", at)} />
      </View>
    </View>
  );
}
function Tick({ t, on, big, onPress }: { t: string; on: boolean; big?: boolean; onPress: () => void }) {
  const w = big ? 28 : 22;
  return (
    <Press scale={0.98} label={t} onPress={onPress}>
      <View style={[u.row, { minHeight: big ? 70 : 52, borderRadius: 6, borderWidth: 1, borderColor: C.edge, backgroundColor: big ? C.soft : C.surface, paddingHorizontal: big ? 16 : 14, gap: 12 }]}>
        <View style={{ width: w, height: w, borderRadius: 4, borderWidth: on ? 0 : 1, borderColor: C.mute, backgroundColor: on ? C.ink : C.surface, alignItems: "center", justifyContent: "center" }}>{on && <G n="check" size={w - 8} color={C.onInk} />}</View>
        <View style={{ flex: 1 }}><T lh={22}>{t}</T></View>
      </View>
    </Press>
  );
}

const z = styled(() => StyleSheet.create({
  card: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.tray, padding: 16, gap: 12 },
  tile: { width: 40, height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: C.up, alignItems: "center", justifyContent: "center" },
  box: { height: 46, borderRadius: 6, borderWidth: 1, borderColor: C.edge, justifyContent: "center", paddingHorizontal: 12, backgroundColor: C.surface },
  panel: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderCurve: "continuous", paddingHorizontal: 20, paddingTop: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: -6 } },
}));
