import { AView, View } from "./Box";
import * as V from "./Visit";
import { OftenPick, PlanPick, Planned } from "./Plan";
import { Image } from "expo-image";
import {
  Calendar, Car, Check, ChevronLeft, ChevronRight, CircleHelp, ExternalLink, FileText, Globe, IdCard, Landmark, List, Mail, MapPin, Pencil, Phone, Plug, Receipt,
  Search, Shield, Sparkle, Star, User, Wrench, X,
} from "./sheetIcons";
import { useState, type ReactNode } from "react";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { StyleSheet, Text, TextInput, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import {
  BUSY, CALENDARS, CLOSED, PARTS, QUICK, READING, SERVICE, STEPS, SYMPTOMS, TODAY, VISITS, VISIT_NOTES, WEEKDAYS,
  dayName, openAt, useAgentCtx, type Card as Kind,
} from "./Agent";
import { NoteCard } from "./NoteCard";
import { AskCard, ReadCard, SendCard } from "./Ask";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { num, useCars } from "./store";
import { C, F, styled, twin } from "./theme";
import { Swap } from "./ui";

/* The agent's cards in the chat (Figma 915:8293 "Chat modules"): a grey module with an icon and a title,
   white panels inside, and lime for the main action. */


export function Card({ id, kind }: { id: number; kind: Kind }) {
  const K = CARDS[kind];
  return <K id={id} />;
}

// ── building blocks ──

function Module({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.module, style]}>{children}</View>;
}
function Head({ icon, title, sub, big }: { icon: ReactNode; title: string; sub?: string; big?: boolean }) {
  return (
    <View style={[s.row, big && { gap: 12 }]}>
      <View style={[s.tile, big && s.tileBig]}>{icon}</View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.title, big && { fontSize: 16, lineHeight: 22 }]}>{title}</Text>
        {sub && <Text style={[s.sub, big && { fontSize: 13, lineHeight: 18 }]}>{sub}</Text>}
      </View>
    </View>
  );
}
function Btn({ label, onPress, tone = "white", icon, textStyle, off }: { off?: boolean; label: string; onPress?: () => void; tone?: "white" | "main" | "soft" | "ink"; icon?: ReactNode; textStyle?: StyleProp<TextStyle> }) {
  const bg = { main: C.ink, soft: C.soft, ink: C.ink, white: C.up }[tone];
  return (
    <Press onPress={off ? undefined : onPress} scale={off ? 1 : 0.97} outer={{ flex: 1 }} label={label}>
      <View style={[s.btn, { backgroundColor: off === undefined ? bg : C.soft }]}>
        {off === false && <Ink r={14} />}
        {icon}{off === undefined ? <Text style={[s.btnText, (tone === "ink" || tone === "main") && { color: C.onInk }, textStyle]}>{label}</Text> : <Swap k={label + off}><Text style={[s.btnText, { color: off ? twin("#9E9E9E", "#9A9A9A") : C.onInk }]}>{label}</Text></Swap>}
      </View>
    </Press>
  );
}
// the black behind what you picked: it fades in, and out when you pick something else
const Ink = ({ r }: { r: number }) => <AView entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} style={[StyleSheet.absoluteFill, { borderRadius: r, borderCurve: "continuous", backgroundColor: C.ink }]} />;
const Main = (p: { label: string; onPress?: () => void; off?: boolean }) => <View style={[s.row8, { flexGrow: 1 }]}><Btn tone="main" {...p} /></View>;
function Radio({ on, size = 20 }: { on: boolean; size?: number }) {
  const r = { width: size, height: size, borderRadius: size / 2 };
  return on
    ? <View style={[r, { backgroundColor: C.radioOn, alignItems: "center", justifyContent: "center" }]}><View style={{ width: size - 12, height: size - 12, borderRadius: size, backgroundColor: C.lime }} /></View>
    : <View style={[r, { borderWidth: 1.5, borderColor: C.radio, backgroundColor: C.hole }]} />;
}
function Box({ on, size = 24 }: { on: boolean; size?: number }) {
  return on
    ? <View style={[s.box, { width: size, height: size, backgroundColor: C.ink }]}><Check size={14} color={C.onInk} strokeWidth={2.5} /></View>
    : <View style={[s.box, { width: size, height: size, borderWidth: size < 24 ? 1 : 1.5, borderColor: size < 24 ? twin("#D1D1D1", "#9A9A9A") : twin("#D6D6D6", "#9A9A9A"), borderRadius: size < 24 ? 6 : 7 }]} />;
}
function Switch({ on }: { on: boolean }) {
  return (
    <View style={[s.switch, { backgroundColor: on ? C.swOn : C.swOff, alignItems: on ? "flex-end" : "flex-start" }]}>
      <View style={[s.knob, { backgroundColor: on ? C.swOnKnob : C.swOffKnob }]} />
    </View>
  );
}
// a line with a switch at the end
function SwitchRow({ t, on, onPress }: { t: string; on: boolean; onPress: () => void }) {
  return (
    <Press scale={0.98} label={t} onPress={onPress}>
      <View style={[s.panel, s.row8, { padding: 8, justifyContent: "space-between" }]}><Text style={[s.sub, { fontSize: 13 }]}>{t}</Text><Switch on={on} /></View>
    </Press>
  );
}
const I = (Icon: typeof Car, size = 16) => <Icon size={size} color={C.ink} strokeWidth={2} />;

// ── 2 · Part results ──
function Parts() {
  return (
    <Module style={{ padding: 13, borderRadius: 26 }}>
      <View style={s.row}>
        <View style={s.tile}>{I(Search)}</View>
        <View style={{ flex: 1 }}>
          <Text style={[s.title, { fontSize: 13, lineHeight: 17 }]}>Best price found — $189</Text>
          <Text style={[s.sub, { fontSize: 12, lineHeight: 16 }]}>2 listings · checked against your trim</Text>
        </View>
      </View>
      <View style={[s.panel, { padding: 13, borderRadius: 15, gap: 10 }]}>
        <Text style={s.price}>$189</Text>
        <Text style={[s.label, { fontSize: 12.5, lineHeight: 17 }]}>Brembo Xtra front brake pad set</Text>
        <View style={[s.row6, { justifyContent: "space-between" }]}>
          <Text style={[s.sub, { fontSize: 12 }]}>eBay Motors</Text>
          <View style={[s.chip, { paddingHorizontal: 8, paddingVertical: 4 }]}><Text style={[s.chipText, { fontSize: 12 }]}>Aftermarket</Text></View>
        </View>
        <View style={s.row6}>
          <Press scale={0.97} outer={{ flex: 1 }} label="View listing">
            <View style={[s.btn, { backgroundColor: C.soft, paddingVertical: 10 }]}>{I(ExternalLink, 13)}<Text style={[s.btnText, { fontSize: 14 }]}>View listing</Text></View>
          </Press>
        </View>
      </View>
    </Module>
  );
}

// ── a job that got its own task (Figma 1690:19445), and one that needs a plan (1690:24845) ──
function TaskHead({ icon, t, sub, tag, lime }: { icon: GlyphName; t: string; sub: string; tag: string; lime?: boolean }) {
  return (
    <View style={[s.row, { gap: 10 }]}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n={icon} size={18} color={C.onInkLime} /></View>
      <View style={{ flex: 1, gap: 2 }}><Text style={[s.title, { fontSize: 16, lineHeight: 22 }]} numberOfLines={1} adjustsFontSizeToFit>{t}</Text><Text style={[s.sub, { fontSize: 14, lineHeight: 18 }]}>{sub}</Text></View>
      <View style={{ height: 26, borderRadius: 13, backgroundColor: lime ? C.lime : C.up, justifyContent: "center", paddingHorizontal: 10 }}><Text style={[s.title, { fontSize: 12, lineHeight: 16 }, lime && { color: C.onLime }]}>{tag}</Text></View>
    </View>
  );
}
function TaskCard() {
  const { push, car } = useCars();
  return (
    <Module>
      <TaskHead lime icon="service" t="Brake service" sub={`Brake noise · ${car?.name ?? "Your car"}`} tag="Task started" />
      <View style={[s.panel, s.row8, { height: 48, paddingVertical: 0, justifyContent: "space-between" }]}><View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: C.lime, borderWidth: 1.5, borderColor: C.radioOn }} /><Text style={s.body} numberOfLines={1}>Finding service centers…</Text><Text style={[s.sub, { fontSize: 14 }]}>In progress</Text></View>
      <View style={s.row8}><Btn label="Open task" icon={<G n="next" size={16} />} onPress={() => push({ k: "task", id: "brake" })} /></View>
    </Module>
  );
}
// how it books its own service (2043:11285): Change turns on the arrows, and a tap on a tile moves to its next choice
const CHOICES = [["Service at", "Nearest dealer", "Best rated nearby", "Lowest price"], ["Best times", "Weekday mornings", "Weekday afternoons", "Weekends"], ["Loaner car", "For long jobs", "Always", "Never"], ["If it’s canceled", "I’ll ask you", "I’ll rebook it"]];
function Choices({ id }: { id: number }) {
  const { act, answered } = useAgentCtx();
  const { car, setSetup } = useCars();
  const [at, setAt] = useState([0, 0, 0, 0]);
  const [edit, setEdit] = useState(false);
  const done = answered(id);
  return (
    <View style={{ borderRadius: 28, borderCurve: "continuous", backgroundColor: C.surface, padding: 14 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {CHOICES.map(([t, ...o], i) => {
          const v = o[at[i]].replace("Nearest dealer", car?.make ? `${car.make} dealer` : "Nearest dealer");
          return (
            <Press key={t} label={`${t}: ${v}`} outer={{ width: "47%", flexGrow: 1 }} scale={edit ? 0.97 : 1} onPress={() => { if (edit && !done) setAt((l) => l.map((x, j) => (j === i ? (x + 1) % o.length : x))); }}>
              <View style={{ height: 60, borderRadius: 18, borderCurve: "continuous", backgroundColor: twin("#EEEEEE", C.soft), paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 4 }}>
                <View style={{ flex: 1 }}><Text style={{ ...F.regular, fontSize: 14, lineHeight: 18, color: C.grey }}>{t}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ ...F.medium, fontSize: 14, lineHeight: 18, color: C.ink }}>{v}</Text></View>
                {edit && !done && <G n="next" size={14} />}
              </View>
            </Press>
          );
        })}
      </View>
      {!done && <View style={{ flexDirection: "row", gap: 8, marginTop: 16 }}>
        <Press label={edit ? "Done" : "Change"} scale={0.97} onPress={() => setEdit(!edit)}><View style={{ width: 110, height: 48, borderRadius: 18, borderCurve: "continuous", borderWidth: 1, borderColor: C.edge, alignItems: "center", justifyContent: "center" }}><Text style={{ ...F.medium, fontSize: 16, lineHeight: 22, color: C.ink }}>{edit ? "Done" : "Change"}</Text></View></Press>
        <Main label="Looks good" onPress={() => { setSetup(null); act(id, "choices.go"); }} />
      </View>}
      {edit && !done && <Text style={{ ...F.regular, fontSize: 14, lineHeight: 18, color: C.grey, marginTop: 12 }}>Tap a tile for the next choice.</Text>}
    </View>
  );
}
function Gate() {
  const { push, plan } = useCars(), fresh = plan === "none";
  return (
    <Module>
      <TaskHead icon="lock" t={fresh ? "Bookings need your free week" : "Bookings need a plan"} sub={fresh ? "7 days, nothing to pay today" : "Free trial ended 25 Dec"} tag={fresh ? "Not started" : "Plan needed"} />
      <View style={s.panel}><Text style={s.body}>{fresh ? "Start it" : "Pick a plan"} and I’ll find a shop near you and book the visit.</Text></View>
      <Main label={fresh ? "Start my free week" : "See plans"} onPress={() => push({ k: fresh ? "freeTrial" : "plans" })} />
    </Module>
  );
}

// ── 3 · Booking offer ──
function Offer({ id }: { id: number }) {
  const { act, b, places } = useAgentCtx();
  const d = places[b.dealer];
  return (
    <Module>
      <Head icon={I(Wrench)} title={`Want me to book a brake service at ${d.name}?`} />
      <View style={[s.panel, s.row8]}>{I(MapPin)}<Text style={s.body}>{d.name} · {d.mi} mi away</Text></View>
      <View style={s.row8}>
        <Btn label="Choose another" onPress={() => act(id, "offer.other")} />
        <Btn tone="main" label="Yes, book it" onPress={() => act(id, "offer.yes")} />
      </View>
    </Module>
  );
}

// ── 4 · Where should we book it? Your usual one, or (after "Choose a different one") the list and the map ──
function Where({ id }: { id: number }) {
  const { act, b, setB, listOpen, showList, places } = useAgentCtx();
  const store = useCars();
  const all = listOpen.has(id);
  const go = () => {
    const d = places[b.dealer];
    if (b.preferred && store.car) store.update(store.car.id, { dealer: d.name, city: `${d.city} · ${d.mi} mi away` });
    act(id, "where.go");
  };
  return (
    <Module>
      <Head icon={I(MapPin)} title="Where should we book it?" sub="Service center · Required" />
      {places.map((d, i) => (all || i === b.dealer) && (
        <Press key={d.name} scale={0.98} label={d.name} onPress={() => setB((v) => ({ ...v, dealer: i }))}>
          <View style={[s.dealer, b.dealer !== i && { borderColor: twin(C.ink, C.edge) }]}>
            <View style={[s.row8, { justifyContent: "space-between" }]}><Text style={s.h16}>{d.name}</Text><Radio on={b.dealer === i} size={24} /></View>
            <Text style={s.sub13}>{d.city}</Text>
            {d.rating ? (
              <View style={s.row5}>
                <Text style={[s.sub13, F.medium, { color: C.ink }]}>{d.rating}</Text><Star size={14} color={C.ink} fill={C.lime} strokeWidth={1.5} /><Text style={s.sub13}>{d.reviews} Google reviews · {d.mi} mi</Text>
              </View>
            ) : <Text style={s.sub13}>Added by you · {d.mi} mi</Text>}
          </View>
        </Press>
      ))}
      <Press scale={0.98} label={all ? "Find others" : "Choose a different one"} onPress={() => (all ? store.push({ k: "finder", for: "chat" }) : showList(id))}>
        <View style={[s.panel, s.row6, { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }]}><Text style={[s.title, { flex: 1 }]}>{all ? "Find others" : "Choose a different one"}</Text>{I(ChevronRight)}</View>
      </Press>
      <SwitchRow t="Save as my preferred service center" on={b.preferred} onPress={() => setB((v) => ({ ...v, preferred: !v.preferred }))} />
      <Main label="Continue" onPress={go} />
    </Module>
  );
}

// ── 5 · Booking questions ──
function Questions({ id }: { id: number }) {
  const { act, b, setB } = useAgentCtx();
  const toggle = (i: number) => setB((v) => ({ ...v, symptoms: v.symptoms.includes(i) ? v.symptoms.filter((x) => x !== i) : [...v.symptoms, i] }));
  return (
    <Module style={s.module16}>
      <Head icon={I(List)} title="A few details for the booking" />
      <View style={[s.panel, { borderRadius: 16, padding: 16, paddingBottom: 6, gap: 0 }]}>
        <View style={{ gap: 2, paddingBottom: 8 }}>
          <Text style={s.h16}>What’s the car doing?</Text>
          <Text style={s.sub13}>Tick anything you’ve noticed. It helps the dealer quote the right job.</Text>
        </View>
        {SYMPTOMS.map((t, i) => (
          <Press key={t} scale={0.98} label={t} onPress={() => toggle(i)}>
            <View style={[s.tick, { borderTopWidth: i ? 1 : 0 }]}><Box on={b.symptoms.includes(i)} /><Text style={s.body15}>{t}</Text></View>
          </Press>
        ))}
        <View style={[s.tick, { borderTopWidth: 1 }]}>
          <Box on={b.other.trim().length > 0} />
          <TextInput style={s.other} value={b.other} onChangeText={(t) => setB((v) => ({ ...v, other: t }))} placeholder="Something else? Describe it" placeholderTextColor={C.grey} returnKeyType="done" />
        </View>
      </View>
      <View style={[s.panel, s.row, { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12, gap: 12 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.sub}>From your booking profile</Text>
          <Text style={s.title}>{b.mileage} mi · {VISITS[b.visit]}</Text>
        </View>
        {/* the visit type is the part people change most, so Edit steps through it */}
        <Press label="Edit" onPress={() => setB((v) => ({ ...v, visit: (v.visit + 1) % VISITS.length }))}>
          <View style={s.edit}><Text style={s.title}>Edit</Text></View>
        </Press>
      </View>
      <Main label="Continue" onPress={() => act(id, "questions.go")} />
    </Module>
  );
}

// an answered step, folded to its summary
function Answered({ title, text, saved }: { title: string; text: string; saved?: boolean }) {
  return (
    <View style={[s.module, { paddingHorizontal: 24, gap: 8 }]}>
      <View style={s.row8}>
        {I(Check)}
        <Text style={[s.label, { flex: 1 }]}>{title}</Text>
        <View style={[s.chip, { backgroundColor: saved ? C.lime : C.up, paddingVertical: 4 }]}>
          <Text style={[s.chipText, !saved && { color: C.grey }, saved && { color: C.onLime }]}>{saved ? "Saved to profile" : "Answered"}</Text>
        </View>
      </View>
      <Text style={s.sub}>{text}</Text>
    </View>
  );
}
function Answers() {
  const { b } = useAgentCtx();
  return <Answered saved title="Your answers" text={`${SERVICE.short} · ${b.mileage || "–"} mi · ${VISITS[b.visit]}`} />;
}
function DaysDone() {
  const { b } = useAgentCtx();
  return <Answered title="Your days" text={b.days.map(dayName).join(" · ") || "Any day"} />;
}
function TimesDone() {
  const { b } = useAgentCtx();
  return <Answered title="Your times" text={b.days.map((d) => `${WEEKDAYS[(d - 1) % 7]} Dec ${d}, ${PARTS[b.times[d] ?? 0].name}`).join(" · ")} />;
}

// ── 6 · Pick days: a month, up to two days (a third replaces the oldest) ──
function Days({ id }: { id: number }) {
  const { act, b, setB, places } = useAgentCtx();
  const [days, setDays] = useState<number[]>([]); // nothing is picked for you
  const pick = (d: number) => { const l = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].slice(-2); setDays(l); setB((v) => ({ ...v, days: l })); };
  const weeks = [0, 1, 2, 3, 4].map((w) => [0, 1, 2, 3, 4, 5, 6].map((i) => w * 7 + i + 1));
  return (
    <Module>
      <Head icon={I(Calendar)} title="Which days work for you?" sub={`Pick up to 2 days · ${places[b.dealer].name}’s open times`} />
      <View style={[s.panel, { gap: 10 }]}>
        <View style={[s.row8, { justifyContent: "space-between" }]}>{I(ChevronLeft, 14)}<Text style={s.chipText}>December</Text>{I(ChevronRight, 14)}</View>
        <View style={{ gap: 4 }}>
          <View style={s.week}>{["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <Text key={i} style={[s.dow]}>{d}</Text>)}</View>
          {weeks.map((w, wi) => (
            <View key={wi} style={s.week}>
              {w.map((d) => {
                if (d > 31) return <View key={d} style={s.date} />;
                const on = days.includes(d), closed = CLOSED.has(d);
                const cell = (
                  <View style={[s.date, d === TODAY && !on && { borderWidth: 1, borderColor: C.edge }]}>
                    {on && <Ink r={10} />}
                    <Text style={[s.dateText, closed && { color: C.faint }, on && { color: C.onInk }]}>{d}</Text>
                  </View>
                );
                return closed ? <View key={d} style={{ flex: 1 }}>{cell}</View>
                  : <Press key={d} outer={{ flex: 1 }} scale={0.9} label={`December ${d}`} onPress={() => pick(d)}>{cell}</Press>;
              })}
            </View>
          ))}
        </View>
        {days.length > 0 && (
          <AView entering={FadeIn.duration(180)} style={[s.row, { gap: 12 }]}>
            {days.map((d) => (
              <AView key={d} entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)} layout={LinearTransition.duration(220)}><Press label={`Remove ${dayName(d)}`} onPress={() => pick(d)}>
                <View style={[s.chip, s.row5, { paddingHorizontal: 16, paddingVertical: 12 }]}>{I(X, 14)}<Text style={s.chipText}>{dayName(d)}</Text></View>
              </Press></AView>
            ))}
          </AView>
        )}
      </View>
      <Main label="Next: pick times" off={!days.length} onPress={() => act(id, "days.go")} />
    </Module>
  );
}

// three parts of a day; full ones are greyed and can't be picked
function DaySlots({ day, pick, onPick, tone, busy }: { day: number; pick: number | undefined; onPick: (p: number) => void; tone: "ink" | "main"; busy?: number }) {
  return (
    <View style={{ gap: 12 }}>
      <Text style={[s.label, { fontSize: 13, lineHeight: 17 }]}>{dayName(day)}</Text>
      <View style={[s.segment, tone === "main" && day === 9 && { padding: 6 }]}>
        {PARTS.map((p, i) => {
          const open = openAt(day, i), isBusy = busy === i, on = pick === i && open > 0 && !isBusy;
          const off = open === 0 || isBusy;
          const ink = on;
          const textColor = ink ? C.onInk : isBusy ? twin("#ABABAB", "#9A9A9A") : open === 0 ? C.faint : C.ink;
          return (
            <Press key={p.name} outer={{ flex: 1 }} scale={0.97} label={`${dayName(day)} ${p.name}`} onPress={() => !off && onPick(i)}>
              <View style={s.seg}>
                {on && <Ink r={10} />}
                <Text style={[s.label, { fontSize: 13, lineHeight: 17, color: textColor }]}>{p.name}</Text>
                <Text style={[s.small, { color: ink ? C.onInk : on ? C.ink : isBusy ? twin("#ABABAB", "#9A9A9A") : open === 0 ? C.faint : C.grey }]}>
                  {isBusy ? `Busy · ${BUSY.what}` : open === 0 ? "Full" : `${p.hours} · ${open} open`}
                </Text>
              </View>
            </Press>
          );
        })}
      </View>
    </View>
  );
}

// ── 6a · Pick a time on each day ──
function Times({ id }: { id: number }) {
  const { act, b, setB, places } = useAgentCtx();
  const [picked, setPicked] = useState<Record<number, number>>({}), ready = b.days.every((d) => picked[d] !== undefined);
  return (
    <Module>
      <Head icon={I(Calendar)} title="What time on each day?" sub={`Open times at ${places[b.dealer].name}`} />
      <View style={[s.panel, { padding: 16, gap: 16 }]}>
        {b.days.map((d) => <DaySlots key={d} day={d} tone="ink" pick={picked[d]} onPick={(p) => { setPicked((v) => ({ ...v, [d]: p })); setB((v) => ({ ...v, times: { ...v.times, [d]: p } })); }} />)}
      </View>
      <SwitchRow t="Always show me open times" on={b.alwaysOpen} onPress={() => setB((v) => ({ ...v, alwaysOpen: !v.alwaysOpen }))} />
      <Main label={ready ? "Continue" : "Pick a time"} off={!ready} onPress={() => act(id, "times.go")} />
    </Module>
  );
}

// ── 6b · Share your details ──
function Details({ id }: { id: number }) {
  const { act, b, places } = useAgentCtx();
  const { car, me } = useCars();
  const rows: [typeof Car, string][] = [[User, me.name], ...(me.phone ? [[Phone, me.phone] as [typeof Car, string]] : []), [Mail, me.email], [Car, car?.vin ? `VIN ending ${car.vin}` : `${car?.year ?? ""} ${car?.make ?? ""} ${car?.model ?? ""}`.trim()]];
  return (
    <Module>
      <Head icon={I(Shield)} title="Share your details?" sub={`${places[b.dealer].name} needs these to book`} />
      <View style={[s.panel, { gap: 16, padding: 16 }]}>
        {rows.map(([Icon, t]) => <View key={t} style={s.row8}>{I(Icon, 14)}<Text style={s.body}>{t}</Text></View>)}
      </View>
      <View style={s.row8}>
        <Btn label="Just this once" onPress={() => act(id, "details.allow")} />
        <Btn tone="main" label="Allow always" onPress={() => act(id, "details.allow")} />
      </View>
    </Module>
  );
}

// ── 7 · Booking · working ──
function Working() {
  const { b, places } = useAgentCtx();
  return (
    <Module>
      <Head icon={I(Globe)} title={places[b.dealer].name} sub={`Brake service · ${b.days.map((d) => `Dec ${d}`).join(" or ").replace(/ or Dec /, " or ")}`} />
      <View style={[s.panel, { gap: 16 }]}>
        {STEPS.map((t, i) => {
          const done = i < b.step, now = i === b.step;
          return (
            <View key={t} style={[s.row, { gap: 10 }]}>
              {done ? <View style={[s.dot, { backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }]}><Check size={13} color={C.onInk} strokeWidth={2.5} /></View>
                : <View style={[s.dot, { borderWidth: 1.5, borderColor: now ? C.radioOn : C.radio, backgroundColor: now ? C.lime : C.hole }]} />}
              <Text style={[s.body, now && F.medium, !done && !now && { color: C.grey }]}>{t}</Text>
              <Text style={s.sub}>{done ? "Done" : now ? "In progress" : "Not finished"}</Text>
            </View>
          );
        })}
      </View>
      <View style={s.row8}><Btn label="Open live view" icon={I(ExternalLink)} /></View>
    </Module>
  );
}

// ── 8 · Booking · needs you (8a / 8b: with your calendar connected, busy times drop out) ──
function Needs({ id }: { id: number }) {
  const { act, b, setB, calendar, setCalSheet, places } = useAgentCtx();
  return (
    <Module style={s.module16}>
      <Head icon={I(Globe)} title={places[b.dealer].name} sub="Brake service" />
      <Text style={[s.body, { flex: 0 }]}>Your times filled up while I was booking. The closest open ones:</Text>
      <View style={[s.panel, { padding: 16, gap: 16 }]}>
        {b.days.map((d) => (
          <DaySlots key={d} day={d} tone="main" busy={calendar != null && d === BUSY.day ? BUSY.part : undefined}
            pick={b.slot?.day === d ? b.slot.part : undefined} onPick={(part) => setB((v) => ({ ...v, slot: { day: d, part } }))} />
        ))}
      </View>
      <Press scale={0.98} label="Choose another date" onPress={() => act(id, "needs.date")}>
        <View style={[s.panel, s.row, { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14 }]}>
          {I(Calendar, 18)}<Text style={[s.title, { flex: 1 }]}>Choose another date</Text>{I(ChevronRight)}
        </View>
      </Press>
      {calendar == null ? (
        <View style={[s.panel, { borderRadius: 16, padding: 16, gap: 12 }]}>
          <View style={[s.row, { gap: 12 }]}>
            <View style={[s.tile, { width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft }]}>{I(Calendar, 18)}</View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.h16}>Book when you’re free</Text>
              <Text style={s.sub13}>Connect your calendar to avoid conflicts and automatically book appointments.</Text>
            </View>
          </View>
          <View style={s.row8}><Btn tone="ink" label="Connect calendar" onPress={() => setCalSheet(true)} /></View>
        </View>
      ) : (
        <View style={[s.panel, s.row, { borderRadius: 16, padding: 16, gap: 12 }]}>
          <Image source={CALENDARS[calendar].logo} style={{ width: 24, height: 24 }} contentFit="contain" />
          <Text style={[s.h16, { flex: 1 }]}>{CALENDARS[calendar].name} connected</Text>
        </View>
      )}
      <SwitchRow t="Always select the next available time" on={b.alwaysNext} onPress={() => setB((v) => ({ ...v, alwaysNext: !v.alwaysNext }))} />
      <Main label="Continue" onPress={() => b.slot && act(id, "needs.go")} />
    </Module>
  );
}

// ── 9 · Booking · booked ──
const LOGOS = [require("../assets/img/gcal.png"), require("../assets/img/outlook.png"), require("../assets/img/icloud.png")];
function Booked() {
  const { b, setB, places } = useAgentCtx();
  const slot = b.slot ?? { day: 9, part: 2 };
  return (
    <Module style={s.module16}>
      <Head icon={I(Globe)} title={places[b.dealer].name} sub="Brake service" />
      <Text style={s.h16}>Booked for {dayName(slot.day)} at {PARTS[slot.part].at}</Text>
      <View style={[s.panel, { padding: 16, gap: 12 }]}>
        <Text style={[s.label, { lineHeight: 18 }]}>{SERVICE.booked}</Text>
        <Text style={s.sub}>{SERVICE.desc}</Text>
        <Text style={s.sub}><Text style={{ ...F.medium, color: C.ink }}>Dealer notes</Text>: {VISIT_NOTES[b.visit]} Grinding from the front brakes.</Text>
        <View style={[s.row6, { paddingTop: 6 }]}><Text style={s.sub}>Confirmation number</Text><Text style={[s.chipText, { lineHeight: 16 }]}>RP-48213</Text></View>
      </View>
      <Press scale={0.98} label={b.added ? "Added to calendar" : "Add to calendar"} onPress={() => setB((v) => ({ ...v, added: true }))}>
        <View style={[s.panel, s.row, { paddingHorizontal: 16, paddingVertical: 14, justifyContent: "center" }]}>
          {b.added && I(Check)}
          <Text style={s.h16}>{b.added ? "Added to calendar" : "Add to calendar"}</Text>
          {!b.added && (
            <View style={s.row}>
              {LOGOS.map((l, i) => <View key={i} style={[s.logo, i > 0 && { marginLeft: -8 }]}><Image source={l} style={{ width: 16, height: 16 }} contentFit="contain" /></View>)}
            </View>
          )}
        </View>
      </Press>
    </Module>
  );
}

// ── 10 · Registration renewal ──
function Registration() {
  const { car } = useCars(), a = useAgentCtx();
  return (
    <Module>
      <Head icon={I(Landmark)} title="Virginia registration renewal" sub={`${car ? [car.model, car.trim].filter(Boolean).join(" ") : "Your car"} · expires Mar 31`} />
      <View style={[s.panel, { gap: 4 }]}>
        <Text style={s.sub}>Current step</Text>
        <Text style={[s.label, { lineHeight: 18 }]}>Ready to pay. 1 year is $45.</Text>
      </View>
      <View style={s.row8}><Btn tone="main" label="Open the payment page" icon={<ExternalLink size={16} color={C.onInk} strokeWidth={2} />} onPress={a.script.bills.askYears} /></View>
    </Module>
  );
}

// a list of labelled values in one white panel, split by thin lines
function Fields({ rows }: { rows: { label: string; value: ReactNode; end: ReactNode }[] }) {
  return (
    <View style={[s.panel, { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 4, gap: 0 }]}>
      {rows.map((r, i) => (
        <View key={r.label} style={[s.field, { borderTopWidth: i ? 1 : 0 }]}>
          <View style={{ flex: 1, gap: 2 }}><Text style={s.sub}>{r.label}</Text>{r.value}</View>
          {r.end}
        </View>
      ))}
    </View>
  );
}
const Ok = () => <View style={s.ok}><Check size={16} color={C.onInkLime} strokeWidth={2.25} /></View>;
const Val = ({ t }: { t: string }) => <Text style={s.title}>{t}</Text>;

// ── 11 · Check your details ──
function CheckCard({ id }: { id: number }) {
  const { act, b, setB } = useAgentCtx();
  return (
    <Module style={s.module16}>
      <Head big icon={I(IdCard)} title="Check your details" sub="Last confirmed Sep 2" />
      <Fields rows={[
        { label: "Mileage", value: <Val t="18,420 mi" />, end: <Ok /> },
        { label: "Insurance", value: <Val t={b.insured ? "GEICO · renews Nov 30, 2026" : "GEICO · expired Nov 30"} />,
          end: b.insured ? <Ok /> : <Press label="Update" onPress={() => setB((v) => ({ ...v, insured: true }))}><View style={s.update}><Text style={[s.title, { color: C.onInk }]}>Update</Text></View></Press> },
        { label: "Registration", value: <Val t="Virginia · renews Mar 31" />, end: <Ok /> },
        { label: "Home address", value: <Val t="Alexandria, VA 22314" />, end: <Ok /> },
      ]} />
      <Main label="All correct, book it" onPress={() => act(id, "check.go")} />
    </Module>
  );
}

// ── 12 · Receipt added ──
function ReceiptCard({ id }: { id: number }) {
  const { act } = useAgentCtx();
  const pen = <Press label="Edit"><View style={s.pen}><Pencil size={16} color={C.ink} strokeWidth={2} /></View></Press>;
  return (
    <Module style={s.module16}>
      <Head big icon={I(Receipt)} title="Riverside Porsche" sub="Service receipt · Dec 10" />
      <Fields rows={[
        { label: "Work done", value: <Val t="Front brake pads and rotors" />, end: pen },
        { label: "Mileage · hard to read, please check", value: <View style={s.mark}><Text style={[s.title, { color: C.onLime }]}>18,436 mi</Text></View>, end: pen },
        { label: "Total paid", value: <Val t="$640.18" />, end: pen },
        { label: "Files under", value: <Val t="Brakes · Service history" />, end: pen },
      ]} />
      <Main label="Save to service history" onPress={() => act(id, "receipt.go")} />
    </Module>
  );
}

// ── "Analyse my car" (Figma 1129:8287 to 1129:8921) ──
const PAD = { paddingTop: 14, paddingHorizontal: 12, paddingBottom: 12, gap: 12 };
function Analysing() {
  const { read } = useAgentCtx();
  const { car } = useCars();
  return (
    <Module style={PAD}>
      <Head icon={I(Sparkle, 18)} title={`Analysing your ${car?.name ?? "car"}`} sub="Everything you’ve added so far" />
      <View style={[s.panel, { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6, gap: 0 }]}>
        {READING.map((t, i) => {
          const done = i < read, now = i === read;
          return (
            <View key={t} style={[s.row, { height: 40 }]}>
              <View style={[s.dot, done ? { backgroundColor: C.ink, alignItems: "center", justifyContent: "center" } : { borderWidth: 1.5, borderColor: now ? C.radioOn : C.radio, backgroundColor: now ? C.lime : C.hole }]}>{done && <Check size={13} color={C.onInkLime} strokeWidth={2.5} />}</View>
              <Text style={[s.body, now && F.medium, !done && !now && { color: C.grey }]}>{t}</Text><Text style={s.sub}>{done ? "Done" : now ? "In progress" : "Not finished"}</Text>
            </View>
          );
        })}
      </View>
    </Module>
  );
}
// a labelled line in an analysis card
const Row = ({ t, sub, end, i, pic }: { t: string; sub: string; end: ReactNode; i: number; pic?: ReactNode }) => (
  <View style={[s.field, { gap: 14, minHeight: 58, paddingVertical: 9, borderTopWidth: i ? 1 : 0 }]}>{pic}<View style={{ flex: 1, gap: 1 }}><Text style={s.title}>{t}</Text><Text style={s.sub13}>{sub}</Text></View>{end}</View>
);
const Tag = ({ t, bg, ink = C.ink, onPress }: { t: string; bg: string; ink?: string; onPress?: () => void }) => {
  const v = <View style={[s.tag, { backgroundColor: bg }]}><Text style={[s.label, { fontSize: 13, lineHeight: 17, color: ink }]}>{t}</Text></View>;
  return onPress ? <Press label={t} onPress={onPress}>{v}</Press> : v;
};
function Findings({ id }: { id: number }) {
  const { act, b, setB } = useAgentCtx();
  const { car, push } = useCars();
  return (
    <Module style={PAD}>
      <Head icon={I(FileText, 18)} title={`Your ${car?.name ?? "car"} report`} sub="From your photo, details and mileage" />
      <View style={[s.panel, s.list]}>
        <Row i={0} t="Brake pads" sub="Due in about 2 days" end={<Tag t="Book now" bg={C.lime} ink={C.onLime} onPress={() => act(id, "find.book")} />} />
        <Row i={1} t="Insurance card" sub={b.insured ? "Renews Nov 30, 2026" : "Expired Nov 30"} end={b.insured ? <Ok /> : <Tag t="Update" bg={C.ink} ink={C.onInk} onPress={() => setB((v) => ({ ...v, insured: true }))} />} />
        <Row i={2} t="20k service" sub="In 1,580 miles" end={<Tag t="Coming up" bg={C.soft} />} />
        <Row i={3} t="Recalls" sub="None open" end={<Ok />} />
      </View>
      <View style={s.row8}><Btn label="See the full report" onPress={() => push({ k: "report" })} /></View>
    </Module>
  );
}
function Quick({ id }: { id: number }) {
  const { act, quick, setQuick, answered } = useAgentCtx();
  const { q, a } = QUICK[quick.at];
  const pick = (n: number) => !answered(id) && setQuick((v) => ({ ...v, picks: v.picks.map((x, i) => (i === v.at ? n : x)) }));
  return (
    <Module style={PAD}>
      <Head icon={I(CircleHelp, 18)} title={q} sub={`Question ${quick.at + 1} of 2`} />
      <View style={[s.panel, s.list]}>
        {a.map((t, i) => {
          const on = quick.picks[quick.at] === i;
          return (
            <Press key={t} scale={0.98} label={t} onPress={() => pick(i)}>
              <View style={[s.field, { height: 51, paddingVertical: 0, borderTopWidth: i ? 1 : 0 }]}><View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 8 : 1.5, borderColor: on ? C.ink : C.radio, backgroundColor: C.hole }} /><Text style={[s.body15, on && F.medium]}>{t}</Text></View>
            </Press>
          );
        })}
      </View>
      <Main label="Next" onPress={() => (quick.at === 0 ? setQuick((v) => ({ ...v, at: 1 })) : act(id, "quick.go"))} />
    </Module>
  );
}
function Yours({ id }: { id: number }) {
  const { act, b, setB } = useAgentCtx();
  const { car } = useCars();
  return (
    <Module style={PAD}>
      <Head icon={I(IdCard, 18)} title="Check your details" sub="From your setup" />
      <Fields rows={[
        { label: "Mileage", value: <Val t={car?.miles == null ? "Not added" : `${num(car.miles)} mi`} />, end: <Ok /> },
        { label: "ZIP code", value: <Val t="22314 · Alexandria, VA" />, end: <Ok /> },
        { label: "Bought from", value: <Val t="Riverside Porsche" />, end: <Ok /> },
        { label: "Insurance", value: <Val t={b.insured ? "GEICO · renews Nov 30, 2026" : "GEICO · expired"} />, end: b.insured ? <Ok /> : <Press label="Update insurance" onPress={() => setB((v) => ({ ...v, insured: true }))}><View style={s.update}><Text style={[s.title, { color: C.onInk }]}>Update</Text></View></Press> },
      ]} />
      <Main label="Looks right" onPress={() => act(id, "yours.go")} />
    </Module>
  );
}
const GAPS: [string, string, number, number][] = [
  ["Carfax", "Service history", require("../assets/img/carfax.png"), 46], ["Calendar", "Free times", require("../assets/img/gcal.png"), 34], ["Virginia DMV", "Registration", require("../assets/img/vadmv.jpg"), 38],
];
function Gaps({ id }: { id: number }) {
  const { act, links, setLinks } = useAgentCtx();
  const all = GAPS.every(([n]) => links.includes(n));
  return (
    <Module style={PAD}>
      <Head icon={I(Plug, 18)} title="Fill the gaps" sub="Connect what you use" />
      <View style={[s.panel, s.list]}>
        {GAPS.map(([n, sub, logo, size], i) => (
          <Row key={n} i={i} t={n} sub={sub} pic={<View style={s.logoTile}><Image source={logo} style={{ width: size, height: size }} contentFit="contain" /></View>}
            end={links.includes(n) ? <Ok /> : <Press label={`Connect ${n}`} onPress={() => setLinks((l) => [...l, n])}><View style={s.update}><Text style={[s.title, { color: C.onInk }]}>Connect</Text></View></Press>} />
        ))}
      </View>
      <View style={s.row8}><Btn tone={all ? "main" : "white"} label={links.length > 1 ? "Continue" : "Not now"} onPress={() => act(id, "gaps.go")} /></View>
    </Module>
  );
}
function Confirm({ id }: { id: number }) {
  const { act, b, places } = useAgentCtx();
  const d = places[b.dealer];
  const rows: [typeof Car, string, string][] = [[Wrench, "Brake pads and rotor check", "About 2 hours"], [MapPin, d.name, d.city], [Car, "Loaner car", "From your booking profile"]];
  return (
    <Module style={PAD}>
      <Head icon={I(Calendar, 18)} title="Wed, Dec 10 · 9:30 AM" sub={`${d.name} · ${d.mi} mi away`} />
      <View style={[s.panel, s.list]}>
        {rows.map(([Icon, t, sub], i) => <Row key={t} i={i} t={t} sub={sub} pic={I(Icon, 18)} end={null} />)}
        <View style={[s.field, { justifyContent: "space-between", borderTopWidth: 1 }]}><Text style={s.sub13}>Estimated total</Text><Text style={{ ...F.medium, fontSize: 20, lineHeight: 26, color: C.ink }}>$640</Text></View>
      </View>
      <View style={s.row8}><Btn label="Change" onPress={() => act(id, "confirm.change")} /><Btn tone="main" label="Confirm" onPress={() => act(id, "confirm.go")} /></View>
    </Module>
  );
}

const CARDS: Record<Kind, (p: { id: number }) => ReactNode> = { ask: AskCard, readCard: ReadCard, sendCheck: SendCard, task: TaskCard, gate: Gate, choices: Choices,
  parts: Parts, offer: Offer, where: Where, questions: Questions, answers: Answers, days: Days, daysDone: DaysDone,
  times: Times, timesDone: TimesDone, details: Details, working: Working, needs: Needs, booked: Booked,
  registration: Registration, check: CheckCard, receipt: ReceiptCard,
  slots: V.Slots, placeAsk: V.PlaceAsk, full: V.Full, late: V.Late, visited: V.Visited, offerAuto: V.OfferAuto,
  count: V.Count, newPlace: V.NewPlace, busy: V.Busy, nothing: V.Nothing, soon: V.Soon, plans: PlanPick, often: OftenPick, planned: Planned, note: NoteCard,
  analyse: Analysing, findings: Findings, quick: Quick, yours: Yours, gaps: Gaps, confirm: Confirm,
};

const s = styled(() => StyleSheet.create({
  module: { alignSelf: "stretch", backgroundColor: C.bubble, borderRadius: 24, padding: 12, gap: 10, overflow: "hidden" },
  module16: { padding: 16, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  row8: { flexDirection: "row", alignItems: "center", gap: 8 },
  row6: { flexDirection: "row", alignItems: "center", gap: 6 },
  row5: { flexDirection: "row", alignItems: "center", gap: 5 },
  tile: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileBig: { width: 36, height: 36, backgroundColor: C.up },
  title: { ...F.medium, fontSize: 15, lineHeight: 20, color: C.ink, letterSpacing: -0.075 },
  h16: { ...F.medium, fontSize: 16, lineHeight: 22, color: C.ink },
  sub: { ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey },
  sub13: { ...F.regular, fontSize: 13, lineHeight: 18, color: C.grey },
  small: { ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey },
  label: { ...F.medium, fontSize: 14, lineHeight: 19, color: C.ink },
  body: { ...F.regular, flex: 1, fontSize: 14, lineHeight: 18, color: C.ink },
  body15: { ...F.regular, flex: 1, fontSize: 15, lineHeight: 20, color: C.ink },
  price: { ...F.medium, fontSize: 23, lineHeight: 27, color: C.ink, letterSpacing: -0.46 },
  panel: { backgroundColor: C.up, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  btnText: { ...F.medium, fontSize: 16, lineHeight: 20, color: C.ink },
  chip: { backgroundColor: C.soft, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  chipText: { ...F.medium, fontSize: 12, lineHeight: 16, color: C.ink },
  dealer: { backgroundColor: C.up, borderRadius: 16, borderWidth: 1, borderColor: C.ink, paddingHorizontal: 16, paddingVertical: 14, gap: 4 },
  list: { borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6, gap: 0 },
  tag: { height: 32, borderRadius: 16, justifyContent: "center", paddingHorizontal: 12 },
  logoTile: { width: 52, height: 52, backgroundColor: twin("transparent", C.up), borderRadius: 14, borderWidth: 1, borderColor: C.tray, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  tick: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderColor: C.div },
  box: { borderRadius: 7, alignItems: "center", justifyContent: "center" },
  other: { ...F.regular, flex: 1, height: 40, borderRadius: 10, backgroundColor: C.soft, paddingHorizontal: 12, fontSize: 15, color: C.ink },
  edit: { height: 40, borderRadius: 12, backgroundColor: C.soft, paddingHorizontal: 16, justifyContent: "center" },
  week: { flexDirection: "row", gap: 4 },
  dow: { ...F.regular, flex: 1, textAlign: "center", fontSize: 12, lineHeight: 16, color: C.grey },
  date: { flex: 1, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  dateText: { ...F.medium, fontSize: 14, lineHeight: 18, color: C.ink },
  segment: { flexDirection: "row", gap: 2, padding: 2, borderRadius: 12, backgroundColor: C.soft },
  seg: { alignItems: "center", paddingVertical: 6, borderRadius: 10 },
  dot: { width: 22, height: 22, borderRadius: 11 },
  switch: { width: 32, height: 20, borderRadius: 10, padding: 2, justifyContent: "center" },
  knob: { width: 16, height: 16, borderRadius: 8 },
  logo: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.soft, borderWidth: 2, borderColor: C.up, alignItems: "center", justifyContent: "center" },
  field: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderColor: C.div },
  ok: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  update: { height: 40, borderRadius: 12, backgroundColor: C.ink, paddingHorizontal: 16, justifyContent: "center" },
  pen: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  mark: { alignSelf: "flex-start", backgroundColor: C.lime, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
}));
