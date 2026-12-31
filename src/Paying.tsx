import { useState, type ReactNode } from "react";
import { Keyboard, ScrollView, StyleSheet } from "react-native";
import { FadeIn, useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View, TextInput } from "./Box";
import { Plain } from "./Ask";
import { PLATE, PRICE, inYears, money, type Bill, type Bills, type BillSheet, type Found, type PageMode } from "./bills";
import { G } from "./Glyph";
import { Sheet } from "./Overlays";
import { FactRow, type Fact } from "./Paperwork";
import { Press } from "./Press";
import { Note, Row, RowCard } from "./Rows";
import { useCars } from "./store";
import { C, F, twin, styled } from "./theme";
import { Btn, CarPic, T, u } from "./ui";

/* The sheets and pages for paying (Figma 2127:11183 to 2127:12631). bills.ts decides what each answer leads to */
const last4 = (v: string) => { const x = v.replace(/[^a-z0-9]/gi, ""); return x.length >= 4 ? x.slice(-4) : null; };
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const Dot = ({ on }: { on: boolean }) => <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 6 : 1.5, borderColor: on ? C.radioOn : C.radio, backgroundColor: on ? C.lime : C.hole }} />;
const Head = ({ t, sub }: { t: string; sub?: string }) => <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>{t}</T>{sub && <T lh={22} c={C.grey}>{sub}</T>}</View>;
const Pick = ({ t, sub, end, on, onPress }: { t: string; sub?: string; end: string; on: boolean; onPress: () => void }) => (
  <Press scale={0.98} label={t} onPress={onPress}><View style={[u.row, { minHeight: 52, gap: 12, borderRadius: 14, borderCurve: "continuous", backgroundColor: C.soft, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1.5, borderColor: on ? C.ink : C.soft }]}><View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T>{sub && <T s={14} lh={18} c={C.grey}>{sub}</T>}</View><T m lh={22}>{end}</T><Dot on={on} /></View></Press>
);

export function BillSheets({ b }: { b: Bills }) {
  const one = (k: BillSheet, body: ReactNode, shut = () => b.setSheet(null)) => <Sheet key={k} open={b.sheet === k} onClose={shut}>{body}</Sheet>;
  return (
    <>
      {one("years", <Years b={b} />)}
      {one("link", <LinkOffer b={b} />)}
      {one("pay", <PaySheet b={b} />)}
      {one("went", <Went b={b} />)}
      {one("receipt", <Receipt b={b} />, () => b.act.receipt(null))}
      {one("view", <View_ b={b} />)}
      {one("invoice", <Invoice b={b} />)}
      {one("pick", <PickTolls b={b} />)}
    </>
  );
}
function Body({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets(), kb = useAnimatedKeyboard();
  const room = useAnimatedStyle(() => ({ height: Math.max(insets.bottom, kb.height.value) }));
  return <><View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8, gap: 12 }}>{children}</View><AView style={room} /></>;
}

function Years({ b }: { b: Bills }) {
  const { rules } = useCars(), [y, setY] = useState(rules.mine ? rules.years + 1 : 0); // only what you chose yourself is filled in
  return <Body><Head t="How long should I renew for?" sub="It ends March 31. The DMV sets the prices." />{[1, 2, 3].map((n) => <Pick key={n} t={inYears(n)} end={`$${PRICE * n}`} on={y === n} onPress={() => setY(n)} />)}<Btn label="Renew" off={!y} onPress={() => b.act.years(y)} /></Body>;
}
function LinkOffer({ b }: { b: Bills }) {
  const why = [["You approve every payment", "On your phone, each time"], ["A card for one payment", "It only works for this amount"], ["I never see your real card", "Link keeps it"]];
  return (
    <Body>
      <Head t="Pay with Link" sub={`${money(b.bill.n)} to ${b.bill.id === "reg" ? "the " : ""}${b.bill.to}`} />
      <RowCard r={16} bg={C.soft}>{why.map(([t, sub], i) => <Note key={t} first={!i} t={t} sub={sub} end={<G n="check" size={20} />} />)}</RowCard>
      <Btn label="Connect Link" onPress={b.act.connect} />
      <Btn tone="line" label="Type my card on their page" onPress={b.act.own} />
      <Plain label="Pay later" onPress={b.act.later} />
    </Body>
  );
}
function PaySheet({ b }: { b: Bills }) {
  return (
    <Body>
      <Head t={`Pay ${b.bill.id === "reg" ? "the DMV" : b.bill.to}`} />
      <T s={32} m lh={36}>{money(b.bill.n)}</T>
      <RowCard r={16} bg={C.soft}><Row first t="For" v={b.bill.t} /><Row t="Paid to" v={b.bill.to} /><Row t="Card fee" v="You’ll see it on their page" /></RowCard>
      <View style={[u.row, { gap: 8 }]}><G n="lock" size={16} color={C.grey} /><View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey}>You type your card on their page. I never see it.</T></View></View>
      <Btn label="Open the payment page" onPress={b.act.page} />
      <Btn tone="line" label="Pay later" onPress={b.act.later} />
    </Body>
  );
}
const Went = ({ b }: { b: Bills }) => <Body><Head t="Did the payment go through?" sub="Their page closed before I saw a receipt." /><Btn label="Yes, it’s paid" onPress={() => b.act.went(0)} /><Btn tone="line" label="No" onPress={() => b.act.went(1)} /><Plain label="I’m not sure" onPress={() => b.act.went(2)} /></Body>;

function Field({ t, v, onText }: { t: string; v: string; onText?: (v: string) => void }) {
  return (
    <View style={{ borderRadius: 14, borderCurve: "continuous", borderWidth: 1, borderColor: onText ? C.edge : C.soft, backgroundColor: C.soft, paddingHorizontal: 16, paddingVertical: 10, gap: 2 }}>
      <T s={14} lh={18} c={C.grey}>{t}</T>
      {onText ? <TextInput value={v} onChangeText={onText} accessibilityLabel={t} placeholder="Type it here" placeholderTextColor={twin("#757575", "#9A9A9A")} autoCapitalize="characters" autoCorrect={false} returnKeyType="done" style={{ ...F.regular, fontSize: 16, color: C.ink, height: 22, padding: 0 }} /> : <T m lh={22}>{v}</T>}
    </View>
  );
}
function Receipt({ b }: { b: Bills }) {
  const [v, setV] = useState(""), ok = last4(v);
  const end = (n: string | null) => { Keyboard.dismiss(); b.act.receipt(n); };
  return (
    <Body>
      <Head t="Add the receipt" sub="I filled in what I saw on their page." />
      <Field t="Amount paid" v={money(b.bill.n)} />
      <Field t="Receipt number" v={v} onText={setV} />
      {b.bill.id === "reg" && <Field t="New end date" v={`March 31, ${2026 + (b.bill.years ?? 1)}`} />}
      <Btn tone="line" icon={<G n="camera" size={18} />} label="Take a photo instead" onPress={() => { Keyboard.dismiss(); setV("VA 5590 2207"); }} />
      <Btn label="Save" off={!ok} onPress={() => end(ok)} />
      <Plain label="Skip the receipt" onPress={() => end(null)} />
    </Body>
  );
}
const View_ = ({ b }: { b: Bills }) => <Body><Head t="Receipt" sub={b.bill.to} /><RowCard r={16} bg={C.soft}><Row first t="For" v={b.bill.t} /><Row t="Paid" v={money(b.bill.n)} /><Row t="Date" v="December 8, 2025" /><Row t="Receipt number" v={`Ends in ${b.slip}`} /></RowCard><Btn label="Done" onPress={() => b.setSheet(null)} /></Body>;

function Invoice({ b }: { b: Bills }) {
  const [f, setF] = useState<Found>(b.found), put = (p: Partial<Found>) => setF((o) => ({ ...o, ...p })), it = f.kind === "toll" ? "invoice" : "ticket";
  const text = (v: string) => v || null;
  const rows: Fact[] = [
    { k: "from", t: "From", v: f.from, start: f.from, read: text, save: (from) => put({ from }) },
    { k: "num", t: `${cap(it)} number`, v: f.num && `Ends in ${f.num}`, read: last4, save: (num) => put({ num }) },
    { k: "n", t: "Amount", v: money(f.n), start: f.n.toFixed(2), pad: "decimal-pad", read: (v) => (Number(v.replace(/[^\d.]/g, "")) > 0 ? v.replace(/[^\d.]/g, "") : null), save: (v) => put({ n: Number(v) }) },
    { k: "due", t: "Pay by", v: f.due, start: f.due, read: text, save: (due) => put({ due }) },
  ];
  return (
    <Body>
      <Head t="Did I read this right?" sub={`Check it against the ${it}.`} />
      <RowCard r={16} bg={C.soft}>{rows.map((x, i) => <FactRow key={x.k} f={x} first={!i} start={x.k === "num" && !b.found.num} white />)}</RowCard>
      <Btn label="Yes, pay it" off={!f.num} onPress={() => b.act.invoice("pay", f)} />
      <Btn tone="line" label={`Remind me on ${f.day}`} onPress={() => b.act.invoice("remind", f)} />
      <Plain label="It’s not mine" onPress={() => b.act.invoice("no", f)} />
    </Body>
  );
}
function PickTolls({ b }: { b: Bills }) {
  const [l, setL] = useState<number[]>([]), n = l.reduce((x, i) => x + PLATE[i][2], 0);
  return <Body><Head t="Which should I pay?" />{PLATE.map(([t, d, a], i) => <Pick key={t} t={t} sub={d} end={money(a)} on={l.includes(i)} onPress={() => setL((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i].sort()))} />)}<Btn label={l.length ? `Pay ${money(n)}` : "Pay"} off={!l.length} onPress={() => b.act.pick(l)} /></Body>;
}

// ── someone else's page, drawn as a sample. Card boxes can't be typed in: a tap fills all three with a sample card ──
export function PayPage({ mode, bill, onEnd }: { mode: PageMode; bill: Bill; onEnd: (r: "done" | "closed" | "kept") => void }) {
  const insets = useSafeAreaInsets(), { car } = useCars();
  const [card, setCard] = useState(false), [ok, setOk] = useState(false);
  const Box = ({ t, v, flex, first }: { t: string; v: string; flex?: boolean; first?: boolean }) => <Press label={t} scale={1} outer={flex ? { flex: 1 } : undefined} onPress={() => setCard(true)}><View style={{ gap: 6 }}><T s={14} lh={18} c={C.grey}>{t}</T><View style={[z.box, first && !card && { borderColor: C.ink, borderWidth: 1.5 }]}><T lh={22}>{card ? v : ""}</T></View></View></Press>;
  const Go = ({ t, off, on }: { t: string; off?: boolean; on: () => void }) => <Press label={t} scale={0.98} onPress={off ? undefined : on}><View style={{ height: 46, borderRadius: 6, backgroundColor: off ? twin("#5C5C5C", "#484848") : C.ink, alignItems: "center", justifyContent: "center" }}><T m lh={22} c={C.onInk}>{t}</T></View></Press>;
  const site = mode === "card" ? bill.site : mode === "link" ? "link.com" : mode === "youtube" ? "youtube.com" : "Official DMV site";
  const page = ok ? <View style={{ gap: 14, alignItems: "flex-start" }}><View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n="check" size={22} color={C.onInk} /></View><T s={20} m lh={24}>{mode === "link" ? "Approved" : "Payment received"}</T><T lh={22} c={C.grey}>{money(bill.n)} to {bill.to}</T></View>
    : mode === "card" ? <><T s={20} m lh={24}>Payment, {money(bill.n)}</T><Box first t="Card number" v="4242 4242 4242 4242" /><View style={{ flexDirection: "row", gap: 12 }}><Box flex t="Expires" v="12 / 34" /><Box flex t="Security code" v="•••" /></View><Go t={`Pay ${money(bill.n)}`} off={!card} on={() => setOk(true)} /></>
    : mode === "link" ? <><T s={20} m lh={24}>Approve {money(bill.n)}?</T><RowCard r={12} bg={C.soft}><Row first t="To" v={bill.to} /><Row t="For" v={bill.t} /><Row t="Card" v="Made for this payment only" /></RowCard><Go t="Approve" on={() => { setOk(true); setTimeout(() => onEnd("done"), 1100); }} /></>
    : mode === "youtube" ? <><View style={{ aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n="play" size={32} color={C.onInk} /></View><T s={20} m lh={24}>Set your tire pressure</T><T s={14} lh={18} c={C.grey}>3:05</T></>
    : <><T s={20} m lh={24}>Renew your registration</T>{["Title number", "Plate", "Insurance policy"].map((t) => <View key={t} style={{ gap: 6 }}><T s={14} lh={18} c={C.grey}>{t}</T><View style={z.box} /></View>)}</>;
  const p = mode === "card" ? { t: "Enter your card, then tap Pay.", sub: "I can’t see this part, and I don’t save it.", go: "I’ve paid", no: "Not now, keep my place" }
    : mode === "link" ? { t: "Only you can approve this.", sub: "Nothing is paid until you do.", go: null, no: "Not now" }
    : mode === "youtube" ? { t: "This one plays on their site.", sub: "I’ll be in the chat when you’re done.", go: "Back to our chat", no: null }
    : { t: "Paste what you copied.", sub: "I can’t fill this one in for you yet.", go: "I’ve renewed it", no: "Not now" };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top + 8 }}>
      <View style={[u.row, { gap: 6, paddingLeft: 16, paddingRight: 66 }]}>
        <Press label="Close their page" onPress={() => onEnd("closed")}><View style={[u.round, { width: 44, height: 44, borderRadius: 22 }]}><G n="close" size={20} /></View></Press>
        <View style={[u.row, { flex: 1, height: 44, borderRadius: 22, backgroundColor: C.surface, justifyContent: "center", gap: 8 }]}><G n="lock" size={14} color={C.grey} /><T s={14} m lh={18}>{site}</T></View>
      </View>
      <View style={{ flex: 1, margin: 16, borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, overflow: "hidden" }}>
        <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 24 }}><AView key={String(ok)} entering={FadeIn.duration(260)} style={{ gap: 14 }}>{page}</AView></ScrollView>
      </View>
      <View style={[z.panel, { paddingBottom: Math.max(16, insets.bottom + 2) }]}>
        <View style={u.between}><CarPic img={car?.img ?? null} hex={car?.hex} w={72} /><View style={{ height: 26, borderRadius: 13, justifyContent: "center", paddingHorizontal: 10, backgroundColor: C.lime }}><T s={12} m lh={16} c={C.onLime}>Your turn</T></View></View>
        <View style={{ gap: 8, marginTop: 12, marginBottom: 12 }}><T s={20} m lh={24}>{p.t}</T><T lh={22} c={C.grey}>{p.sub}</T></View>
        {p.go && <Btn label={p.go} onPress={() => onEnd("done")} />}
        {p.no && <><View style={{ height: 12 }} /><Plain label={p.no} onPress={() => onEnd("kept")} /></>}
      </View>
    </View>
  );
}
const z = styled(() => StyleSheet.create({
  box: { height: 46, borderRadius: 6, borderWidth: 1, borderColor: C.edge, justifyContent: "center", paddingHorizontal: 12, backgroundColor: C.surface },
  panel: { backgroundColor: C.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderCurve: "continuous", paddingHorizontal: 20, paddingTop: 20, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 24, shadowOffset: { width: 0, height: -6 } },
}));
