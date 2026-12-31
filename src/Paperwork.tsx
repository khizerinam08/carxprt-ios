import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, ScrollView } from "react-native";
import { Easing, FadeIn, useAnimatedKeyboard, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View, TextInput } from "./Box";
import { OWNS, useAgentCtx } from "./Agent";
import { Plain } from "./Ask";
import { G } from "./Glyph";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { Toggle } from "./Profiles";
import { Chip, Note, Option, Pencil, PillTag, Row, RowCard, Said } from "./Rows";
import { REPEATS } from "./repeats";
import { num, useCars, type Papers, type Store } from "./store";
import { C, F, twin } from "./theme";
import { Btn, T, TopBar, useTop } from "./ui";

/* Everything the car fills in forms with, told once (Figma "Paperwork", 2126:11299 to 12181) */

// ── what it knows, in the order the page shows it. "" means it still has to ask ──
const last4 = (v: string) => { const x = v.replace(/[^a-z0-9]/gi, ""); return x.length >= 4 ? x.slice(-4) : null; };
const digits = (v: string) => { const n = v.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); return n.length === 10 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : null; };
export type Fact = { k: string; t: string; v: string; ask?: string; start?: string; pick?: string[]; pad?: "phone-pad" | "number-pad" | "decimal-pad"; read: (v: string) => string | null; save: (v: string) => void };
export function facts(s: Store): { you: Fact[]; me: Fact[] } {
  const { me, setMe, papers: p, setPapers, car, update } = s;
  const plate = car?.plate || p.plate?.split(" · ")[0] || "", end = (v?: string) => (v ? `Ends in ${v}` : ""), text = (v: string) => v || null;
  return {
    you: [
      { k: "name", t: "Name", v: me.name, start: me.name, read: text, save: (name) => setMe({ name }) },
      { k: "phone", t: "Phone", v: me.phone, start: me.phone, pad: "phone-pad", read: digits, save: (phone) => setMe({ phone }) },
      { k: "zip", t: "Home address", v: p.zip ?? "", start: p.zip, read: text, save: (zip) => setPapers({ zip, street: true }) },
      { k: "birth", t: "Birth date", v: p.birth ? "Saved, hidden" : "", ask: "MM/DD/YYYY", read: (v) => (/^\d{1,2}[/. -]\d{1,2}[/. -]\d{4}$/.test(v) ? "yes" : null), save: () => setPapers({ birth: true }) },
      { k: "license", t: "Driver’s license", v: end(p.license), read: last4, save: (license) => setPapers({ license }) },
    ],
    me: [
      { k: "plate", t: "Plate", v: plate && `${plate} · ${car?.state || "Virginia"}`, start: plate, read: (v) => v.toUpperCase() || null, save: (v) => { if (car) update(car.id, { plate: v }); setPapers({ plate: undefined }); } },
      { k: "title", t: "Title number", v: end(p.title), read: last4, save: (title) => setPapers({ title }) },
      { k: "policy", t: "Insurance policy", v: end(p.policy), read: last4, save: (policy) => setPapers({ policy }) },
      { k: "yearly", t: "Miles a year", v: p.yearly ? `About ${num(p.yearly)}` : "", start: p.yearly ? num(p.yearly) : "", pad: "number-pad", read: (v) => (Number(v.replace(/\D/g, "")) > 0 ? v.replace(/\D/g, "").slice(0, 6) : null), save: (v) => setPapers({ yearly: Number(v) }) },
      { k: "own", t: "Owned or leased", v: OWNED[p.own ?? ""] ?? "", pick: OWNS, read: text, save: (own) => setPapers({ own }) },
    ],
  };
}
const OWNED: Record<string, string> = { [OWNS[0]]: "You own me", [OWNS[1]]: "You lease me", [OWNS[2]]: "Still paying" };
export const missing = (s: Store) => { const f = facts(s); return [...f.you, ...f.me].filter((x) => !x.v).length; };
export const paperLine = (n: number) => (n ? `${["", "One answer", "Two answers", "Three answers"][n] ?? `${n} answers`} left` : "All filled in");
export const noPapers = (p: Papers) => !p.license && !p.policy && !p.title;

function Screen({ t, sub, said, children }: { t: string; sub?: string; said?: string; children: ReactNode }) {
  const top = useTop(), insets = useSafeAreaInsets(), { pop } = useCars();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: insets.bottom + 24, gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" automaticallyAdjustKeyboardInsets>
        <View style={{ gap: 4, marginBottom: 6 }}><T s={28} m lh={34}>{t}</T>{sub && <T lh={22} c={C.grey}>{sub}</T>}</View>
        {children}
      </ScrollView>
      <TopBar onBack={() => { Keyboard.dismiss(); pop(); }} />
      {said && <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 4, left: 72, right: 20, borderRadius: 26, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}><Said t={said} /></View>}
    </View>
  );
}
const Head = ({ t }: { t: string }) => <T m lh={22}>{t}</T>;

// a line you can put right where it is: the pencil opens it, the tick keeps it
export function FactRow({ f, first, start, white, lit }: { f: Fact; first: boolean; start?: boolean; white?: boolean; lit?: number }) {
  // just saved: it lights up, then lets go
  const glow = useSharedValue(0);
  useEffect(() => { if (lit) glow.value = withSequence(withTiming(1, { duration: 200 }), withDelay(2000, withTiming(0, { duration: 700, easing: Easing.out(Easing.ease) }))); }, [lit]);
  const light = useAnimatedStyle(() => ({ opacity: glow.value }));
  const [v, setV] = useState<string | null>(start ? "" : null);
  const good = v !== null && !!f.read(v.trim());
  const save = () => { const x = v === null ? null : f.read(v.trim()); if (x) f.save(x); else if (v?.trim()) return; setV(null); Keyboard.dismiss(); };
  const empty = f.pick ? "I’ll ask when I need it" : "Not added yet";
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: C.div, paddingVertical: 12, gap: 12 }}>
      <AView pointerEvents="none" style={[{ position: "absolute", top: 4, bottom: 4, left: -10, right: -10, borderRadius: 16, borderCurve: "continuous", backgroundColor: C.lime }, light]} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T s={14} lh={18} c={C.grey}>{f.t}</T>
          {v === null || f.pick ? <T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{f.v || empty}</T>
            : <TextInput autoFocus value={v} onChangeText={setV} onSubmitEditing={save} submitBehavior="submit" accessibilityLabel={f.t} placeholder={f.ask ?? "Type it here"} placeholderTextColor={twin("#757575", "#9A9A9A")} selectionColor={C.ink} autoCorrect={false} keyboardType={f.pad ?? "default"} returnKeyType="done" style={{ ...F.medium, fontSize: 16, height: 22, padding: 0, color: C.ink }} />}
        </View>
        <Pencil white={white} label={v === null ? `Edit ${f.t.toLowerCase()}` : `Save ${f.t.toLowerCase()}`} icon={v === null ? "edit" : "check"} on={v !== null && (good || !!f.pick)} onPress={() => (v === null ? setV(f.start ?? "") : f.pick ? setV(null) : save())} />
      </View>
      {f.pick && v !== null && <AView entering={FadeIn.duration(180)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{f.pick.map((x) => <Chip key={x} t={x} on={OWNED[x] === f.v} onPress={() => { f.save(x); setV(null); }} />)}</AView>}
    </View>
  );
}

const USES: Record<string, string> = { name: "bookings and the DMV", phone: "bookings", plate: "bookings, the DMV and tolls", yearly: "bookings", zip: "the DMV", birth: "the DMV", license: "the DMV", title: "the DMV", policy: "the DMV", own: "the DMV" };
export function Paperwork({ open, onPhoto }: { open?: string; onPhoto: () => void }) {
  const s = useCars(), f = facts(s);
  const [now, setNow] = useState<{ k: string; t: string; n: number } | null>(null); // the one you just saved
  useEffect(() => { if (!now) return; const t = setTimeout(() => setNow(null), 3500); return () => clearTimeout(t); }, [now]);
  const told = (x: Fact): Fact => ({ ...x, save: (v) => { x.save(v); setNow((o) => ({ k: x.k, t: `${x.t} updated for ${USES[x.k]}`, n: (o?.n ?? 0) + 1 })); } });
  const line = (x: Fact, i: number) => <FactRow key={x.k} f={told(x)} first={!i} start={x.k === open} lit={now?.k === x.k ? now.n : undefined} />;
  return (
    <Screen t="Paperwork" sub="Tell me once. I’ll use it on every form." said={now?.t}>
      <Head t="About you" />
      <RowCard>{f.you.map(line)}</RowCard>
      <Head t="About me" />
      <RowCard>{f.me.map(line)}</RowCard>
      <Btn icon={<G n="camera" size={18} />} label="Add from a photo" onPress={onPhoto} />
      <RowCard>
        <Note first t="How I handle it" end={<G n="next" size={16} />} onPress={() => s.push({ k: "handle" })} />
        <Note t="Who gets what" end={<G n="next" size={16} />} onPress={() => s.push({ k: "shares" })} />
      </RowCard>
    </Screen>
  );
}

// ── how it handles each kind of form (2126:11582) ──
const CARDS = ["Ask me for a photo", "I’ll add it myself"], YEARS = ["1 year", "2 years", "3 years"];
export function Handle() {
  const s = useCars(), { rules, setRules, repeats, setRepeats, car } = s, insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<"card" | "years" | null>(null), [was, setWas] = useState<"card" | "years">("card");
  useEffect(() => { if (sheet) setWas(sheet); }, [sheet]);
  const mine = (id: string) => repeats.find((r) => r.id === id && r.car === car?.id);
  // these two are the same scheduled tasks you see under Tasks
  const flip = (id: string, on: boolean) => setRepeats((l) => { const rest = l.filter((r) => !(r.id === id && r.car === car?.id)); return on ? [...rest, { ...REPEATS.find((r) => r.id === id)!, ...mine(id), book: true, car: car?.id ?? 1 }] : rest; });
  const Flip = ({ first, t, sub, on, go }: { first?: boolean; t: string; sub: string; on: boolean; go: () => void }) => <Note first={first} t={t} sub={sub} end={<Toggle on={on} />} onPress={go} />;
  const start = !!mine("registration")?.book, look = !!mine("tolls");
  const list = was === "card" ? CARDS : YEARS, at = was === "card" ? rules.card : rules.years;
  return (
    <View style={{ flex: 1 }}>
      <Screen t="How I handle it">
        <Head t="Insurance" />
        <RowCard><Flip first t="Remind me before it renews" sub="30 days before" on={rules.ins} go={() => setRules({ ins: !rules.ins })} /><Note t="My new card" sub={CARDS[rules.card]} end={<Pencil label="Change my new card" onPress={() => setSheet("card")} />} /></RowCard>
        <Head t="Registration" />
        <RowCard><Flip first t="Start the renewal" sub="A month before it ends" on={start} go={() => flip("registration", !start)} /><Note t="Renew for" sub={YEARS[rules.years]} end={<Pencil label="Change how long I renew for" onPress={() => setSheet("years")} />} /></RowCard>
        <Head t="Tolls" />
        <RowCard><Flip first t="Look for tolls every week" sub="By your plate" on={look} go={() => flip("tolls", !look)} /><Flip t="Remind me when one’s due" sub="3 days before" on={rules.due} go={() => setRules({ due: !rules.due })} /></RowCard>
        <Head t="Paying" />
        <RowCard><Note first t="Ask me every time" sub="Nothing is paid without your OK" end={<G n="check" size={20} />} /></RowCard>
      </Screen>
      <Sheet open={!!sheet} onClose={() => setSheet(null)}>
        <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 8, gap: 12 }}>
          <T s={24} m lh={28} style={{ marginBottom: 4 }}>{was === "card" ? "When my new card comes" : "Renew for how long?"}</T>
          {list.map((t, i) => <Option key={t} t={t} on={at === i} onPress={() => { setRules(was === "card" ? { card: i } : { years: i, mine: true }); setTimeout(() => setSheet(null), 180); }} />)}
        </View>
      </Sheet>
    </View>
  );
}

// ── who it shares answers with (2126:11722) ──
const WHO: [keyof Store["shares"], string, string][] = [["centers", "Service centers", "Name, phone, car and plate"], ["dmv", "The DMV", "Name, plate, title and policy"], ["tolls", "Toll companies", "Plate and invoice number"]];
const LAST: [string, string, string][] = [["Virginia DMV", "6 answers", "Today"], ["E-ZPass Virginia", "Plate and invoice", "Dec 2"], ["Riverside Porsche", "Name, phone, car and plate", "Nov 28"], ["Riverside Porsche", "Name, phone, car and plate", "Sep 18"]];
export function Shares() {
  const { shares, setShares, owner, car } = useCars();
  const [all, setAll] = useState(false), l = owner.back && car?.full ? LAST : [];
  return (
    <Screen t="Who gets what" sub="Each one only gets what its form asks for.">
      <RowCard>{WHO.map(([k, t, sub], i) => <Note key={k} first={!i} t={t} sub={sub} onPress={() => setShares({ [k]: !shares[k] })} end={<PillTag t={shares[k] ? "Always OK" : "Ask me"} lime={shares[k]} />} />)}</RowCard>
      <Head t="Last shared" />
      <RowCard>{l.length ? l.slice(0, all ? 9 : 2).map(([t, sub, d], i) => <Note key={d} first={!i} t={t} sub={sub} end={<T m lh={22}>{d}</T>} />) : <Note first t="Nothing yet" sub="It shows up here when I send a form" />}</RowCard>
      {l.length > 2 && !all && <Btn tone="line" label="See everything I’ve shared" onPress={() => setAll(true)} />}
    </Screen>
  );
}

// ── one thing missing (2126:11844): a form needs it, and the rest is there ──
export function TitleSheet({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (last: string) => void }) {
  const s = useCars(), insets = useSafeAreaInsets(), kb = useAnimatedKeyboard();
  const [v, setV] = useState(""), [typing, setTyping] = useState(false); // the keyboard needs the room
  useEffect(() => { if (open) setV(""); }, [open]);
  const room = useAnimatedStyle(() => ({ height: Math.max(insets.bottom, kb.height.value) }));
  const f = facts(s), have = [f.you[0], f.me[2], f.me[0]].filter((x) => x.v), ok = last4(v);
  const save = () => { if (ok) { Keyboard.dismiss(); onSave(ok); } };
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8, gap: 12 }}>
        <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>I need one more thing</T><T lh={22} c={C.grey}>I already have the rest.</T></View>
        {!typing && <RowCard r={16} bg={C.soft}>{have.map((x, i) => <Row key={x.k} first={!i} t={x.t} v={x.v} end={<G n="check" size={20} />} />)}</RowCard>}
        <View style={{ borderRadius: 14, borderCurve: "continuous", borderWidth: 1, borderColor: C.edge, backgroundColor: C.soft, paddingHorizontal: 18, paddingVertical: 10, gap: 2 }}>
          <T s={14} lh={18} c={C.grey}>Title number</T>
          <TextInput value={v} onChangeText={setV} onSubmitEditing={save} onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} accessibilityLabel="Title number" placeholder="Type it here" placeholderTextColor={twin("#757575", "#9A9A9A")} autoCapitalize="characters" autoCorrect={false} returnKeyType="done" style={{ ...F.regular, fontSize: 16, color: C.ink, height: 24, padding: 0 }} />
        </View>
        <Btn tone="line" icon={<G n="camera" size={18} />} label="Scan it instead" onPress={() => setV("90 214 4821")} />
        <Btn label="Save and carry on" off={!ok} onPress={save} />
      </View>
      <AView style={room} />
    </Sheet>
  );
}

// ── two cards say different things (2126:12076), and deleting an answer (2126:12181) ──
export const HOMES2: [string, string][] = [["214 Duke Street", "Registration card, today"], ["1120 Prince Street", "Insurance card, Dec 2"]];
export function PaperSheets() {
  const { script: a } = useAgentCtx(), insets = useSafeAreaInsets();
  const [pick, setPick] = useState(-1), what = useRef(a.del); if (a.del) what.current = a.del;
  useEffect(() => { if (a.homes) setPick(-1); }, [a.homes]);
  const pad = { paddingHorizontal: 20, paddingTop: 22, paddingBottom: insets.bottom + 8, gap: 12 };
  return (
    <>
      <Sheet open={a.homes} onClose={() => a.pickHome(null)}>
        <View style={pad}>
          <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>Which address is right?</T><T lh={22} c={C.grey}>Your two cards don’t match.</T></View>
          {HOMES2.map(([t, sub], i) => <Option key={t} t={t} sub={sub} on={pick === i} onPress={() => setPick(i)} />)}
          <Btn label="Use this one" off={pick < 0} onPress={() => a.pickHome(HOMES2[pick][0])} />
          <Plain label="Neither, I’ll type it" onPress={() => a.pickHome("type")} />
        </View>
      </Sheet>
      <Sheet open={!!a.del} onClose={() => a.drop(false)}>
        <View style={pad}>
          <View style={{ gap: 4, paddingBottom: 4 }}><T s={24} m lh={28}>Delete your {what.current?.t}?</T><T lh={22} c={C.grey}>I’ll ask again when a form needs it.</T></View>
          <Btn label="Delete it" onPress={() => a.drop(true)} />
          <Btn tone="line" label="Keep it" onPress={() => a.drop(false)} />
        </View>
      </Sheet>
    </>
  );
}

// ── the card on My car > Preferences (2126:11183) ──
export function PaperCard({ onSetup }: { onSetup: () => void }) {
  const s = useCars(), n = missing(s), none = noPapers(s.papers);
  return (
    <Press label="Paperwork" scale={0.98} onPress={() => (none ? onSetup() : s.push({ k: "paperwork" }))}>
      <View style={{ backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous", padding: 20 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><T s={18} m lh={24}>Paperwork</T><G n="next" size={18} /></View>
        <T s={14} lh={18} c={C.grey} style={{ marginTop: 6 }}>DMV, tolls and bookings</T>
        <View style={{ height: 6, borderRadius: 3, backgroundColor: C.edge, marginTop: 12, marginBottom: 12 }}><View style={{ width: `${(10 - n) * 10}%`, height: 6, borderRadius: 3, backgroundColor: C.ink }} /></View>
        <T m lh={22}>{none ? "Set it up in about a minute" : paperLine(n)}</T>
      </View>
    </Press>
  );
}
