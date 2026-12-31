import { AView, View, TextInput } from "./Box";
import { Building2, Car as CarIcon, Check, FileText, Globe, MapPin, Navigation, Pencil, Plug, Road, Search, Shuffle, SlidersHorizontal, Upload, User, Warehouse, type LucideIcon } from "./sheetIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { Chev, Grid, Head, LinkRow, MakeLogo, Page, TAYCAN, f, isTaycan, title, type Draft, type Step, type StepProps } from "./AddCarKit";
import { MAKES, MODELS } from "./AddCarList";
import { CityMap } from "./CityMap";
import { Press } from "./Press";
import { BRAKING, DRIVE, MONTHLY, num, type Car } from "./store";
import { LOGO_ICON } from "./svgs";
import { C, F, twin, styled } from "./theme";
import { Bottom, Btn, CarPic, EASE, H1, Odometer, Panel, Pill, Segments, Slider, T, Tick, u, useTop } from "./ui";

/* Add a car, continued: connecting the car's own app (Figma K1, K2, D1), the optional details (D3, D4, Z1, Z2)
   and the last screen (D2) */

export function Connect({ d, set, go }: StepProps) {
  const [q, setQ] = useState("");
  const [how, setHow] = useState(false);
  const list = q ? MAKES.filter((m) => m.toLowerCase().startsWith(q.trim().toLowerCase())) : ["Porsche", "Tesla", "Toyota", "Ford", "BMW"];
  const pick = (make: string) => {
    if (make !== d.make) set({ ...TAYCAN, make, model: MODELS[make][0], trim: make === "Porsche" ? "4S" : "", ...(make !== "Porsche" && { color: "Silver", hex: "#B9BCC0" }) });
    go("share");
  };
  return (
    <Page>
      <Head t="Connect your car" sub="I’ll bring in the details I can get, so you don’t have to type them." />
      <View style={[f.field, { backgroundColor: C.surface, marginTop: 18 }]}>
        <Search size={18} color={C.ink} strokeWidth={2} />
        <TextInput value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel="Search by make" placeholder="Search by make" placeholderTextColor={twin("#6E6E6E", "#9A9A9A")} style={f.input} />
      </View>
      <Panel style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
        {list.length ? list.map((m) => (
          <Press key={m} scale={0.98} label={`Connect ${m}`} onPress={() => pick(m)}>
            <View style={{ height: 64, flexDirection: "row", alignItems: "center", gap: 14 }}>
              <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><MakeLogo make={m} size={30} /></View>
              <View style={{ flex: 1 }}><T m>{m}</T></View><Chev />
            </View>
          </Press>
        )) : <T s={15} c={C.grey} center style={{ paddingVertical: 22 }}>I can’t connect to “{q}” yet. Use a plug-in reader.</T>}
      </Panel>
      <View style={{ marginTop: 18 }}><LinkRow Icon={Plug} t="Use a plug-in reader" sub="A small OBD device under the dash" onPress={() => go("share")} /></View>
      <Press label="Learn how to connect" scale={0.98} onPress={() => setHow(!how)} outer={{ marginTop: 18 }}>
        <T s={14} lh={20} c={C.grey} center>
          {how ? "Get your car maker’s app, sign in with the account your car is on, then come back and pick it here." : <>Don’t have an app yet? <T s={14} lh={20} m style={{ textDecorationLine: "underline" }}>Learn how to connect</T></>}
        </T>
      </Press>
    </Page>
  );
}

export function Share({ d, set, swap }: StepProps) {
  const [busy, setBusy] = useState(false);
  const top = useTop();
  const t = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.linear }), -1); return () => clearTimeout(timer.current); }, []);
  const on = () => { if (busy) return; setBusy(true); timer.current = setTimeout(() => { set({ linked: true, milesOk: true, trimOk: true }); swap("imported"); }, 1500); };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ marginTop: top + 76, alignItems: "center", gap: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
          <View style={s.bigLogo}><MakeLogo make={d.make} size={72} /></View>
          <View style={{ flexDirection: "row", gap: 10 }}>{[0, 1, 2, 3, 4].map((i) => <FlowDot key={i} i={i} t={t} />)}</View>
          <View style={s.bigLogo}><View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><SvgXml xml={LOGO_ICON} width={42} height={42} /></View></View>
        </View>
        <T s={15} c={C.grey}>{d.make} to CarXprt</T>
      </View>
      <Bottom id="share" pad={22}>
        <View style={{ gap: 14 }}>
          <T s={28} m lh={34}>{d.make} will share</T>
          <View>
            {[["Model, year and color", "To set up your car"], ["Mileage", "To know when service is due"], ["Service history", `If ${d.make} has it`]].map(([a, b]) => (
              <View key={a} style={{ height: 60, flexDirection: "row", alignItems: "center", gap: 14 }}><Tick size={32} /><View style={{ flex: 1, gap: 2 }}><T m lh={20}>{a}</T><T s={13} lh={18} c={C.grey}>{b}</T></View></View>
            ))}
          </View>
          <Btn label={busy ? "Connecting…" : `Continue to ${d.make}`} onPress={on} />
          <T s={14} lh={18} c={C.grey} center>You can disconnect any time.</T>
        </View>
      </Bottom>
    </View>
  );
}
// the dots between the two logos light up left to right
function FlowDot({ i, t }: { i: number; t: SharedValue<number> }) {
  const a = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * Math.max(0, 1 - Math.abs(t.value * 8 - 1.5 - i) / 1.6) }));
  return <AView style={[{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.ink }, a]} />;
}

export function Imported({ d, set, go, onConfig, onDone }: StepProps & { onConfig: () => void; onDone: () => void }) {
  const [edit, setEdit] = useState(false);
  const row = (l: string, v: ReactNode, end: ReactNode) => (
    <View key={l} style={{ minHeight: 68, flexDirection: "row", alignItems: "center", gap: 10 }}><View style={{ flex: 1, gap: 2 }}><T s={13} lh={18} c={C.grey}>{l}</T>{v}</View>{end}</View>
  );
  const pen = <Pencil size={14} color={C.ink} strokeWidth={2} />;
  const known = isTaycan(d);
  return (
    <Page foot={<Btn label="Looks right" onPress={onDone} />}>
      <H1>Here’s what your {d.make} told us</H1>
      <View style={{ alignItems: "center", marginTop: 20 }}><CarPic img={known ? "taycan" : "cover"} w={known ? 250 : 200} /></View>
      <Panel style={{ marginTop: 20, paddingHorizontal: 18, paddingVertical: 6 }}>
        {row("Car", <T m lh={22}>{title(d)}</T>, <View style={[u.row, { gap: 10 }]}><Check size={16} color={C.ink} strokeWidth={2} /><T s={13} c={C.grey}>Imported</T></View>)}
        {row("Mileage", edit ? <TextInput autoFocus defaultValue={String(d.miles)} keyboardType="number-pad" accessibilityLabel="Mileage" onChangeText={(t) => set({ miles: Number(t.replace(/\D/g, "")) })} onBlur={() => setEdit(false)} style={{ ...F.medium, fontSize: 16, color: C.ink, padding: 0, height: 22 }} /> : <T m lh={22}>{num(d.miles)} mi</T>,
          edit ? <Pill label="Save" on h={32} onPress={() => setEdit(false)} /> : <Pill label="Edit" m h={32} icon={pen} onPress={() => setEdit(true)} />)}
        {row("Color", <View style={[u.row, { gap: 8 }]}><View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: d.hex }} /><T m lh={22}>{d.color}{d.colorOk ? "" : "?"}</T></View>, <Pill label="Edit" dashed={!d.colorOk} m h={35} icon={pen} onPress={() => go("color")} />)}
        {row("Service history", <T m lh={22} c={C.grey}>Not available</T>, <Pill label="Upload docs" m h={32} icon={<Upload size={14} color={C.ink} strokeWidth={2} />} onPress={() => go("upload")} />)}
      </Panel>
      <View style={{ marginTop: 14 }}><LinkRow Icon={SlidersHorizontal} t="Check and configure details" sub="ZIP code, where you bought it, how you drive" onPress={onConfig} /></View>
    </Page>
  );
}

// ── A few details, all optional ──
const RANGES: [string, number][] = [["Under 10k", 5000], ["10k to 30k", 20000], ["30k to 60k", 45000], ["Over 60k", 75000]];
// the slider gives low mileage more room: 18,420 sits about a quarter of the way along, as drawn
const MAX = 120000, CURVE = 0.72;
const toPos = (m: number) => Math.pow(Math.min(m, MAX) / MAX, CURVE);
const toMiles = (p: number) => Math.round((Math.pow(p, 1 / CURVE) * MAX) / 10) * 10;

const Choice = ({ t, on, h, onPress }: { t: string; on: boolean; h: number; onPress: () => void }) => (
  <Press scale={0.97} label={t} onPress={onPress}><View style={{ height: h, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.ink : C.surface }}><T m c={on ? C.onInk : C.ink}>{t}</T></View></Press>
);
export function MilesSlider({ miles, onChange }: { miles: number; onChange: (m: number) => void }) {
  return (
    <Slider v={toPos(miles)} onChange={(v) => onChange(toMiles(v))} thumb="#FFFFFF"
      track={<View style={{ height: 6, borderRadius: 3, backgroundColor: twin("#4A4A4A", "#484848"), overflow: "hidden" }}><View style={{ height: 6, width: `${toPos(miles) * 100}%`, backgroundColor: C.lime }} /></View>} />
  );
}
export function Miles({ d, set, go, next }: StepProps) {
  const range = d.miles < 10000 ? 0 : d.miles < 30000 ? 1 : d.miles < 60000 ? 2 : 3;
  const link = (t: string, to: Step) => <T s={14} lh={20} m onPress={() => go(to)} style={{ textDecorationLine: "underline" }}>{t}</T>;
  return (
    <Page foot={(
      <View style={{ gap: 18 }}>
        <T s={14} lh={20} c={C.grey}>All optional. Skip this, then {link("connect an app", "connect")} or {link("upload a doc", "upload")} and I’ll fill it in.</T>
        <Btn label="Next" onPress={() => { set({ milesOk: true }); next(); }} />
      </View>
    )}>
      <H1>How many miles on it?</H1>
      <View style={{ borderRadius: 24, backgroundColor: C.ink, marginTop: 28, paddingTop: 28, paddingBottom: 24, gap: 20 }}>
        <View style={{ alignItems: "center" }}><Odometer miles={d.miles} big /></View>
        <View style={{ paddingHorizontal: 24 }}><MilesSlider miles={d.miles} onChange={(miles) => set({ miles })} /></View>
      </View>
      <T s={18} m style={{ marginTop: 36 }}>Not sure? A rough range is fine.</T>
      <View style={{ marginTop: 16 }}><Grid n={2}>{RANGES.map(([t, mid], i) => <Choice key={t} t={t} h={64} on={i === range} onPress={() => set({ miles: mid })} />)}</Grid></View>
    </Page>
  );
}
type Driving = Pick<Car, "drive" | "monthly" | "braking">;
const DRIVE_ICONS = [Building2, Road, Shuffle];
export function Drive({ d, set, next }: StepProps) {
  return (
    <Page foot={<Btn label="Save" onPress={next} />}>
      <Head t="How do you drive?" sub="It helps me work out when service is due." />
      <T s={18} m style={{ marginTop: 34 }}>Where do you mostly drive?</T>
      <View style={{ marginTop: 14 }}><DriveTiles at={d.drive} onPick={(drive) => set({ drive })} /></View>
      <T s={18} m style={{ marginTop: 38 }}>Miles a month</T>
      <View style={{ marginTop: 14 }}><MonthlyGrid at={d.monthly} onPick={(monthly) => set({ monthly })} /></View>
      <T s={18} m style={{ marginTop: 38 }}>Braking behavior</T>
      <View style={{ marginTop: 14 }}><Segments items={BRAKING} at={d.braking} onPick={(braking) => set({ braking })} /></View>
    </Page>
  );
}
// also used by the Driving profile's editors, where they sit on white
export function DriveTiles({ at, onPick, bg = C.surface }: { at: Driving["drive"]; onPick: (i: number) => void; bg?: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10 }}>
      {DRIVE.map((t, i) => {
        const Icon = DRIVE_ICONS[i];
        return (
          <Press key={t} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => onPick(i)}>
            <View style={{ height: 84, borderRadius: 20, alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: at === i ? C.ink : bg }}><Icon size={30} color={at === i ? C.onInk : C.ink} strokeWidth={1.6} /><T s={15} m lh={20} c={at === i ? C.onInk : C.ink}>{t}</T></View>
          </Press>
        );
      })}
    </View>
  );
}
export function MonthlyGrid({ at, onPick, bg = C.surface }: { at: number; onPick: (i: number) => void; bg?: string }) {
  return (
    <Grid n={2}>
      {MONTHLY.map((t, i) => (
        <Press key={t} scale={0.97} label={t} onPress={() => onPick(i)}><View style={{ height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: at === i ? C.ink : bg }}><T m c={at === i ? C.onInk : C.ink}>{t}</T></View></Press>
      ))}
    </Grid>
  );
}

export function Zip({ d, set, next }: StepProps) {
  const ok = d.zip.length === 5;
  return (
    <Page>
      <Head t="What’s your ZIP code?" sub="So I can find service centers close to you." />
      <View style={{ flexDirection: "row", gap: 8, marginTop: 18 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, height: 68, borderRadius: 14, backgroundColor: C.surface, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: i === d.zip.length ? C.ink : C.surface }}>
            <T s={32} m>{d.zip[i] ?? ""}</T>
          </View>
        ))}
        {/* the real field sits unseen over the boxes, so the number keyboard types into them */}
        <TextInput autoFocus value={d.zip} onChangeText={(t) => set({ zip: t.replace(/\D/g, "").slice(0, 5) })} keyboardType="number-pad" textContentType="postalCode" maxLength={5} accessibilityLabel="ZIP code" caretHidden
          style={[StyleSheet.absoluteFill, { opacity: 0.02 }]} />
      </View>
      <View style={{ height: 196, borderRadius: 24, overflow: "hidden", marginTop: 16, backgroundColor: twin("#EAEAE8", "#333333") }}>
        <View style={{ position: "absolute", left: -230, top: -380 }}><CityMap /></View>
        {ok && (
          <AView entering={FadeIn.duration(220)} pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
            <View style={s.place}><MapPin size={16} color={C.onInkLime} strokeWidth={2} /><T s={15} m c={C.onInk}>{d.zip === "22314" ? "Alexandria, VA" : `ZIP ${d.zip}`}</T></View>
          </AView>
        )}
        <View style={{ position: "absolute", right: 12, bottom: 12 }}>
          <Press label="Use my location" onPress={() => set({ zip: "22314" })}><View style={[u.round, { width: 44, height: 44, borderRadius: 22 }]}><Navigation size={18} color={C.ink} strokeWidth={2} /></View></Press>
        </View>
      </View>
      <View style={{ marginTop: 14, opacity: ok ? 1 : 0.5 }}><Btn label="Continue" onPress={() => ok && next()} /></View>
    </Page>
  );
}
export function Bought({ d, set, next }: StepProps) {
  const [bill, setBill] = useState(false);
  const opts: [LucideIcon, string, string][] = [[Warehouse, `${d.make} dealer`, "New or certified"], [CarIcon, "Used car dealer", "Any other lot"], [User, "Private seller", "From a person"], [Globe, "Online", "Delivered to you"]];
  return (
    <Page foot={<Btn label="Continue" onPress={next} />}>
      <Head t="Where did you buy it?" sub="It helps me find your warranty and past service." />
      <View style={{ marginTop: 26 }}>
        <Grid n={2}>
          {opts.map(([Icon, t, sub], i) => (
            <Press key={i} scale={0.97} label={t} onPress={() => set({ from: i })}>
              <View style={{ height: 122, borderRadius: 20, padding: 16, backgroundColor: d.from === i ? C.ink : C.surface }}>
                <Icon size={26} color={d.from === i ? C.onInk : C.ink} strokeWidth={1.75} /><T m c={d.from === i ? C.onInk : C.ink} style={{ marginTop: 20 }}>{t}</T><T s={13} c={d.from === i ? C.onInk : C.grey} style={{ marginTop: 4 }}>{sub}</T>
              </View>
            </Press>
          ))}
        </Grid>
      </View>
      {d.from < 2 && (
        <AView entering={FadeIn.duration(200)}>
          <T s={18} m style={{ marginTop: 28 }}>Which dealer?</T>
          <View style={[f.field, { backgroundColor: C.surface, marginTop: 12 }]}><Search size={18} color={C.ink} strokeWidth={2} /><TextInput value={d.dealer} onChangeText={(t) => set({ dealer: t })} accessibilityLabel="Dealer" placeholder="Search dealers" placeholderTextColor={twin("#6E6E6E", "#9A9A9A")} style={f.input} /></View>
        </AView>
      )}
      <View style={{ marginTop: 20 }}>
        <LinkRow Icon={bill ? FileText : Upload} t={bill ? "Bill of sale added" : "Have the bill of sale?"} sub={bill ? "Bought at Riverside Porsche" : "Upload it and I’ll fill this in"} end={bill ? <Tick /> : undefined}
          onPress={() => { setBill(true); set({ dealer: "Riverside Porsche", from: 0 }); }} />
      </View>
    </Page>
  );
}

// ── It's in ──
export function Done({ d, onAnalyse, onSetup }: { d: Draft; onAnalyse: () => void; onSetup: () => void }) {
  const { width } = useWindowDimensions(), insets = useSafeAreaInsets();
  const disc = useSharedValue(0), car = useSharedValue(0);
  useEffect(() => { disc.value = withTiming(1, { duration: 520, easing: EASE }); car.value = withDelay(140, withTiming(1, { duration: 720, easing: EASE })); }, []);
  const discStyle = useAnimatedStyle(() => ({ opacity: disc.value, transform: [{ scale: 0.6 + 0.4 * disc.value }] }));
  const carStyle = useAnimatedStyle(() => ({ opacity: car.value, transform: [{ translateX: (1 - car.value) * 130 }] }));
  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: insets.top + 30, paddingBottom: insets.bottom + 14 }}>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 330, height: 330, alignItems: "center", justifyContent: "center" }}>
          <AView style={[{ position: "absolute", width: 330, height: 330, borderRadius: 165, backgroundColor: C.lime }, discStyle]} />
          <AView style={carStyle}><CarPic img={isTaycan(d) ? "taycan" : "cover"} w={Math.min(380, width - 22)} /></AView>
        </View>
        <T s={32} m lh={38} center style={{ marginTop: 40 }}>Your {d.model} is in</T>
        <T lh={22} c={C.grey} center style={{ marginTop: 10, paddingHorizontal: 12 }}>It’s live and ready to talk. Ask it anything, get told when service is due, and book visits from the chat.</T>
      </View>
      <View style={{ gap: 10, marginTop: 20 }}><Btn label="Analyse my car" onPress={onAnalyse} /><Btn tone="white" label="Complete setup" onPress={onSetup} /></View>
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  bigLogo: { width: 112, height: 112, borderRadius: 30, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  place: { height: 36, borderRadius: 18, backgroundColor: C.ink, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
}));
