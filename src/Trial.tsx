import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet } from "react-native";
import { FadeIn, FadeOut, SlideInDown, SlideOutDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { AView, View } from "./Box";
import { G, type GlyphName } from "./Glyph";
import { Button } from "./MyCarCards";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { useCars } from "./store";
import { LOGO_ICON } from "./svgs";
import { C, styled, twin } from "./theme";
import { EASE, H1, T, Tick, TopBar, u, useTop } from "./ui";

/* The free week and what follows (Figma sections 2 and 8): trial details, the offer, plans, Apple's sheet, the
   subscription and cancelling. Nothing is ever charged: Subscribe only changes what the prototype shows. */


// ── the sheet behind "Trial · 4 days left" (1698:7445) ──
const WEEK = [["F", "18"], ["S", "19"], ["S", "20"], ["M", "21"], ["T", "22"], ["W", "23"], ["T", "24"]];
export function TrialSheet({ open, onClose, onBook, onLive }: { open: boolean; onClose: () => void; onBook: () => void; onLive: () => void }) {
  const { push, yearly, cancelled, days } = useCars();
  const insets = useSafeAreaInsets();
  const then = (fn: () => void) => () => { onClose(); fn(); };
  return (
    <Sheet open={open} onClose={onClose} dim={0.4}>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 12, gap: 24 }}>
        <View style={{ gap: 8 }}><T s={36} m lh={42} style={{ letterSpacing: -0.7 }}>{days} days left</T><T lh={22} c={C.grey}>Your free trial ends on Dec 25. Everything is unlocked until then.</T></View>
        <View style={{ flexDirection: "row", gap: 5 }}>{WEEK.map(([d, n], i) => [d, n, i < 7 - days ? 0 : i === 7 - days ? 1 : 2] as const).map(([d, n, k]) => <View key={n} style={{ flex: 1, height: 70, borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: [C.ink, C.lime, C.soft][k], borderWidth: k === 1 ? 1.5 : 0, borderColor: twin(C.ink, C.lime) }}><T s={14} lh={18} c={k ? (k === 1 ? C.onLime : C.grey) : C.onInk}>{d}</T><T m lh={22} c={k === 1 ? C.onLime : k ? C.ink : C.onInk}>{n}</T></View>)}</View>
        <View style={{ gap: 14 }}>
          <T m lh={22}>Try before it ends</T>
          <View style={{ borderRadius: 20, backgroundColor: C.soft, paddingHorizontal: 16, paddingVertical: 6 }}>
            {([["service", "Book your brake pads", "I’ll call the shop and find a time", onBook], ["liveMode", "Show me a warning light", "Point your camera and ask", onLive]] as [GlyphName, string, string, () => void][]).map(([ic, t, s, on]) => (
              <Press key={t} scale={0.98} label={t} onPress={then(on)}><View style={[u.row, { height: 68, gap: 14 }]}><View style={z.disc}><G n={ic} size={20} /></View><View style={{ flex: 1, gap: 4 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{s}</T></View><G n="next" size={18} /></View></Press>
            ))}
          </View>
        </View>
        <View style={u.between}>{[["After the trial", cancelled ? "Nothing" : yearly ? "$100 a year" : "$10 a month"], [cancelled ? "No charge" : "First charge Dec 25", cancelled ? "Trial cancelled" : "Apple Account"]].map(([a, b], i) => <View key={a} style={{ gap: 6, alignItems: i ? "flex-end" : "flex-start" }}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22}>{b}</T></View>)}</View>
        <Button tone="line" h={48} label="Manage or cancel" onPress={then(() => push({ k: "subscription" }))} />
      </View>
    </Sheet>
  );
}

// ── the offer (1690:21449) ──
const PERKS = [["Live view", "See your car’s battery, range and locks"], ["Service, sorted", "Told what’s due before it’s due"], ["Bookings for you", "Ask in the chat and I book the visit"], ["Your paperwork", "Receipts and documents read and filed"]];
export function FreeTrial({ onDone }: { onDone: () => void }) {
  const store = useCars();
  const insets = useSafeAreaInsets();
  const [pay, setPay] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingTop: insets.top + 50, paddingHorizontal: 20, paddingBottom: insets.bottom + 14 }}>
        <T s={28} m lh={32} style={{ letterSpacing: -0.5 }}>{"Try CarXprt for Owners\nfree for 7 days"}</T>
        <T lh={22} c={C.grey} style={{ marginTop: 12 }}>You pay nothing today. After 7 days Apple charges your account and your plan starts, unless you cancel first.</T>
        <View style={{ marginTop: 14, borderRadius: 24, backgroundColor: C.surface, paddingHorizontal: 20, paddingVertical: 10, flexShrink: 1 }}>
          {PERKS.map(([t, s], i) => <View key={t} style={[u.row, { gap: 14, paddingVertical: 19, borderTopWidth: i ? 1 : 0, borderColor: twin("#EEEEEE", C.line), flexShrink: 1 }]}><Tick /><View style={{ flex: 1, gap: 4 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{s}</T></View></View>)}
        </View>
        <View style={{ flex: 1, justifyContent: "center", minHeight: 48 }}><T s={14} lh={18} c={C.grey} center>After 7 days: $100 a year or $10 a month, charged automatically. Cancel anytime.</T></View>
        <View style={{ gap: 10 }}><Button tone="main" h={48} label="Start free trial" onPress={() => setPay(true)} /><Button tone="white" h={48} label="See plans" onPress={() => store.push({ k: "plans" })} /></View>
      </View>
      {pay && <AppleSheet trial onClose={() => setPay(false)} onPaid={onDone} />}
    </View>
  );
}

// ── plans (1690:21494, and 1690:25249 once the trial is over) ──
export function Plans({ onDone }: { onDone: () => void }) {
  const store = useCars(), { yearly, setYearly, ended } = store;
  const top = useTop(), insets = useSafeAreaInsets();
  const [pay, setPay] = useState(false);
  const Option = ({ y, t, price, per, note, end }: { y: boolean; t: string; price: string; per: string; note: string; end?: ReactNode }) => {
    const on = yearly === y;
    return (
      <Press label={`${t}, ${price} ${per}`} scale={0.985} onPress={() => setYearly(y)}>
        <View style={{ flexDirection: "row", gap: 12, borderRadius: 24, backgroundColor: C.surface, borderWidth: 2, borderColor: on ? C.ink : C.surface, padding: 18, minHeight: 98 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, marginTop: 2, borderWidth: on ? 7 : 1.5, borderColor: on ? C.ink : C.radioFaint, backgroundColor: C.surface }} />
          <View style={{ flex: 1, gap: 6 }}><T m lh={22}>{t}</T><View style={{ flexDirection: "row", alignItems: "baseline", gap: 3 }}><T s={28} m lh={32} style={{ letterSpacing: -0.5 }}>{price}</T><T s={14} lh={18} c={C.grey}>{per}</T></View></View>
          <View style={{ alignItems: "flex-end", justifyContent: end ? "space-between" : "flex-start", paddingTop: end ? 0 : 3 }}>{end}<T s={14} lh={18} c={C.grey}>{note}</T></View>
        </View>
      </Press>
    );
  };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingTop: top, paddingHorizontal: 20, paddingBottom: insets.bottom + 14 }}>
        <H1>Pick a plan</H1>
        <T lh={22} c={C.grey} style={{ marginTop: 4 }}>{ended ? "Your free trial ended on 25 Dec. Pick a plan to get it all back." : "Full access to CarXprt. Cancel anytime in Settings."}</T>
        <View style={{ gap: 12, marginTop: ended ? 14 : 34 }}>
          {Option({ y: true, t: "Yearly", price: "$100", per: "/ year", note: "$8.33 a month", end: <View style={{ height: 24, borderRadius: 12, backgroundColor: C.lime, paddingHorizontal: 10, justifyContent: "center" }}><T s={12} m lh={16} c={C.onLime}>Save $20</T></View> })}
          {Option({ y: false, t: "Monthly", price: "$10", per: "/ month", note: "Billed monthly" })}
        </View>
        <T s={14} lh={18} c={C.grey} style={{ marginTop: 16 }}>{ended ? "Your car’s records and task history stay either way." : "Your 7 free days come first. You won’t be charged until they end."}</T>
        <View style={{ flex: 1 }} />
        <T s={14} lh={18} c={C.grey} center style={{ marginBottom: 14 }}>Paid through your Apple Account. Renews until you cancel.</T>
        <Button tone="main" h={48} label="Subscribe" onPress={() => setPay(true)} />
      </View>
      <TopBar onBack={store.pop} />
      {pay && <AppleSheet trial={!ended} onClose={() => setPay(false)} onPaid={onDone} />}
    </View>
  );
}

// ── a stand-in for Apple's own purchase sheet (1808:7586). Tapping Subscribe charges nothing ──
export function AppleSheet({ trial, onClose, onPaid }: { trial: boolean; onClose: () => void; onPaid: () => void }) {
  const { yearly, setPlan, setCancelled } = useCars();
  const insets = useSafeAreaInsets();
  const [ok, setOk] = useState(false);
  const price = yearly ? "$100.00" : "$10.00";
  const buy = () => { setOk(true); setTimeout(() => { setPlan(trial ? "trial" : "paid"); setCancelled(false); onPaid(); }, 900); };
  const rows = trial ? [["7-day free trial", "Starting today", "$0.00"], [yearly ? "Then every year" : "Then every month", "Starting Dec 25", price]] : [[yearly ? "Every year" : "Every month", "Starting today", price]];
  return (
    <View style={StyleSheet.absoluteFill}>
      <AView entering={FadeIn.duration(200)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.4)" }]}><Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={onClose} /></AView>
      <AView entering={SlideInDown.duration(380).easing(EASE)} exiting={SlideOutDown.duration(240)} style={{ position: "absolute", left: 8, right: 8, bottom: 8, borderRadius: 40, backgroundColor: C.surface, padding: 24, paddingTop: 18, paddingBottom: Math.max(20, insets.bottom), gap: 20 }}>
        <View style={u.between}><T s={20} m lh={24}>App Store</T><Press label="Close" onPress={onClose}><View style={[z.disc, { width: 30, height: 30, backgroundColor: C.soft }]}><G n="close" size={14} /></View></Press></View>
        <View style={[u.row, { gap: 14 }]}><View style={{ width: 60, height: 60, borderRadius: 14, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><SvgXml xml={LOGO_ICON} width={38} height={38} /></View><View style={{ flex: 1, gap: 4 }}><T m lh={22}>CarXprt for Owners, {yearly ? "yearly" : "monthly"}</T><T s={14} lh={18} c={C.grey}>CarXprt · Subscription</T></View></View>
        <View style={{ borderRadius: 16, backgroundColor: C.soft, paddingHorizontal: 16 }}>{rows.map(([a, b, c], i) => <View key={a} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: twin("#DDD", "#3B3B3B") }}><View style={{ gap: 2 }}><T m lh={22}>{a}</T><T s={14} lh={18} c={C.grey}>{b}</T></View><T m lh={22}>{c}</T></View>)}</View>
        <T s={14} lh={18} c={C.grey}>{trial ? "Cancel at least a day before the trial ends and you won’t be charged. Manage it in Settings, under your Apple Account." : "Renews until you cancel. Manage it in Settings, under your Apple Account."}</T>
        <View style={{ gap: 14 }}>
          <Press label="Subscribe" scale={0.98} onPress={ok ? undefined : buy}><View style={{ height: 50, borderRadius: 14, backgroundColor: "#007AFF", alignItems: "center", justifyContent: "center" }}>{ok ? <AView entering={FadeIn.duration(180)}><G n="check" size={24} color={C.onInk} /></AView> : <T m lh={22} c={C.onInk}>Subscribe</T>}</View></Press>
          <T s={14} lh={18} c={C.grey} center>{ok ? "Done" : "Confirm with Face ID"}</T>
        </View>
      </AView>
    </View>
  );
}

// ── Subscription and cancelling (1690:24239, 1690:24295) ──
export function Subscription() {
  const store = useCars(), { plan, yearly, cancelled, setCancelled, push, days } = store;
  const top = useTop(), insets = useSafeAreaInsets();
  const [sure, setSure] = useState(false);
  const off = plan === "ended" || plan === "none", trial = plan === "trial", cost = yearly ? "$100" : "$10", per = yearly ? "a year" : "a month";
  const stopped = cancelled || off;
  const rows: [string, string, string?, (() => void)?][] = [
    ["Plan", off ? "None" : `${yearly ? "Yearly" : "Monthly"} · ${cost} ${per}`, off ? "Pick a plan" : "Change", () => push({ k: "plans" })],
    ["Payment", "Apple Account", "Update", () => {}],
    ["Next charge", stopped ? "None" : trial ? `${cost} on Dec 25` : `${cost} in ${yearly ? "a year" : "a month"}`],
  ];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingTop: top, paddingHorizontal: 20, paddingBottom: insets.bottom + 14 }}>
        <H1>Subscription</H1>
        <View style={{ borderRadius: 24, backgroundColor: C.surface, padding: 20, marginTop: 20 }}>
          <View style={u.between}><View style={{ height: 30, borderRadius: 15, backgroundColor: off ? C.soft : C.lime, justifyContent: "center", paddingHorizontal: 12 }}><T s={14} m lh={18} c={off ? C.ink : C.onLime}>{trial ? "Free trial" : plan === "paid" ? "Active" : plan === "none" ? "No plan" : "Trial ended"}</T></View><T s={14} lh={18} c={C.grey}>CarXprt for Owners</T></View>
          <T s={32} m lh={38} style={{ marginTop: 12, letterSpacing: -0.6 }}>{trial ? `${days} days left` : plan === "paid" ? "All unlocked" : plan === "none" ? "Not started" : "Trial over"}</T>
          <T s={14} lh={18} c={C.grey} style={{ marginTop: 10 }}>{trial ? (cancelled ? "Your trial ends on Dec 25. You won’t be charged." : `Your trial ends on Dec 25. Then ${cost} ${per}, paid through your Apple Account.`) : plan === "paid" ? `${cost} ${per}, paid through your Apple Account.` : "Your records and task history are still here."}</T>
          {trial && <><View style={{ flexDirection: "row", gap: 4, marginTop: 14, marginBottom: 12 }}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <View key={i} style={{ flex: 1, height: 10, borderRadius: 3, backgroundColor: i < 7 - days ? C.ink : C.div }} />)}</View><View style={u.between}><T s={14} lh={18} c={C.grey}>Started Dec 18</T><T s={14} lh={18} c={C.grey}>{cancelled ? "Ends Dec 25" : "First charge Dec 25"}</T></View></>}
        </View>
        <View style={{ borderRadius: 24, backgroundColor: C.surface, paddingHorizontal: 16, paddingVertical: 4, marginTop: 12 }}>
          {rows.map(([a, b, btn, on], i) => <View key={a} style={[u.between, { height: 72, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}><View style={{ gap: 3 }}><T s={14} lh={18} c={C.grey}>{a}</T><T m lh={22}>{b}</T></View>{btn && <Press label={`${btn} ${a.toLowerCase()}`} onPress={on}><View style={{ height: 34, borderRadius: 17, backgroundColor: C.soft, justifyContent: "center", paddingHorizontal: 14 }}><T s={14} m lh={18}>{btn}</T></View></Press>}</View>)}
        </View>
        <View style={{ flex: 1 }} />
        {trial && !cancelled && <><T s={14} lh={18} c={C.grey} center style={{ marginBottom: 14 }}>Cancel before Dec 25 and you won’t be charged. You keep full access until then.</T>
          <Press label="Cancel trial" scale={0.98} onPress={() => setSure(true)}><View style={[u.btn, { height: 48, borderRadius: 14, backgroundColor: C.surface }]}><T m lh={22} c={C.red}>Cancel trial</T></View></Press></>}
        {trial && cancelled && <Button tone="main" h={48} label="Keep my trial" onPress={() => setCancelled(false)} />}
        {off && <Button tone="main" h={48} label="See plans" onPress={() => push({ k: plan === "none" ? "freeTrial" : "plans" })} />}
      </View>
      <TopBar onBack={store.pop} />
      <Sheet open={sure} onClose={() => setSure(false)} dim={0.4}>
        <View style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: insets.bottom + 14, gap: 16 }}>
          <View style={{ gap: 10 }}><T s={24} m lh={28}>Cancel your free trial?</T><T lh={22} c={C.grey}>You won’t be charged on Dec 25, and you keep full access until then. After that, these stop:</T></View>
          <View style={{ borderRadius: 20, backgroundColor: C.soft, paddingHorizontal: 14, paddingVertical: 6 }}>{["Bookings when you ask in chat", "Call mode and Live mode", "Starting new tasks"].map((t) => <View key={t} style={[u.row, { height: 40, gap: 10 }]}><G n="lock" size={16} color={C.grey} /><T lh={22}>{t}</T></View>)}</View>
          <T s={14} lh={18} c={C.grey}>Your car’s records and task history stay here either way.</T>
          <Button tone="main" h={48} label="Keep my trial" onPress={() => setSure(false)} />
          <Press label="Yes, cancel trial" scale={0.98} onPress={() => { setCancelled(true); setSure(false); }}><View style={[u.btn, { height: 48, borderRadius: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.edge }]}><T m lh={22} c={C.red}>Cancel trial</T></View></Press>
        </View>
      </Sheet>
    </View>
  );
}

// ── call and Live mode once the trial is over (1690:24925, 1690:25019) ──
export function LockedSheet({ what, onClose }: { what: "call" | "live" | null; onClose: () => void }) {
  const { push, car, plan } = useCars(), fresh = plan === "none";
  const insets = useSafeAreaInsets();
  const [last, setLast] = useState<"call" | "live">("call");
  if (what && what !== last) setLast(what);
  const live = (what ?? last) === "live";
  return (
    <Sheet open={!!what} onClose={onClose} dim={0.4}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: insets.bottom + 14, alignItems: "center" }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n={live ? "video" : "call"} size={26} color={C.onInkLime} /></View>
        <T s={24} m lh={28} style={{ marginTop: 16 }}>{`${live ? "Live mode" : "Call mode"} needs ${fresh ? "your free week" : "a plan"}`}</T>
        <T lh={22} c={C.grey} center style={{ marginTop: 12, marginBottom: 30 }}>{fresh ? `Start it and you can ${live ? "show me your car through the camera" : `talk to your ${car?.name ?? "car"} hands-free`}. Nothing to pay today.` : live ? "Pick a plan to show me your car through the camera and get answers as you look." : `Your free trial ended on 25 Dec. Pick a plan to talk to your ${car?.name ?? "car"} hands-free again.`}</T>
        <View style={{ alignSelf: "stretch", gap: 14 }}><Button tone="main" h={48} label={fresh ? "Start my free week" : "See plans"} onPress={() => { onClose(); push({ k: fresh ? "freeTrial" : "plans" }); }} /><Button tone="line" h={48} label="Not now" onPress={onClose} /></View>
      </View>
    </Sheet>
  );
}
const z = styled(() => StyleSheet.create({ disc: { width: 40, height: 40, borderRadius: 20, backgroundColor: twin(C.surface, C.soft), alignItems: "center", justifyContent: "center" } }));
