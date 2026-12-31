import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  Camera, Check, ChevronDown, FileText, Image as ImageIcon, Keyboard as KeyboardIcon, List, Pencil, Plug, Plus, ScanLine, X, Zap, type LucideIcon,
} from "./sheetIcons";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, StyleSheet, useWindowDimensions } from "react-native";
import { Easing, FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { AView, View, TextInput } from "./Box";
import { Chev, Head, LinkRow, MakeLogo, Page, TAYCAN, TrimGrid, isTaycan, trimOf, type Draft, type Step, type StepProps } from "./AddCarKit";
import { Colors, CoverStage, Makes, Mix, Models, SearchModels, Trim } from "./AddCarList";
import { Bought, Connect, Done, Drive, Imported, Miles, Share, Zip } from "./AddCarDetails";
import { Press } from "./Press";
import { num, useCars, type Route } from "./store";
import { C, F, twin, styled } from "./theme";
import { Bottom, Btn, CarPic, H1, Panel, Pill, T, Tick, TopBar, u, useTop } from "./ui";

/* Add a car (Figma 1102:8287): four ways in (a photo, a document, the car's own app, a list), then a few optional
   details, and the car is in. The camera, the document reading and the plate lookup are played with sample pictures.
   The list lives in AddCarList, the car's app and the details in AddCarDetails. */

const CAM: Step[] = ["camera", "confirm", "fix"];
const COVER: Step[] = ["make", "model", "trim", "color", "mix"];
const STATES = ["Virginia", "Maryland", "DC", "Florida"];

const FIRST: Record<Route, Step> = { photo: "camera", doc: "upload", connect: "connect", list: "make" };

export function AddCar({ route, link, onClose, onAnalyse, onSetup }: { route?: Route; link?: number; onClose: () => void; onAnalyse: () => void; onSetup: () => void }) {
  const cars = useCars();
  const mine = cars.cars.find((c) => c.id === link);
  const [hist, setHist] = useState<Step[]>([mine ? "share" : route ? FIRST[route] : "start"]);
  const step = hist[hist.length - 1];
  const [d, setD] = useState<Draft>(mine ? { ...TAYCAN, make: mine.make, model: mine.model } : TAYCAN);
  const set = (p: Partial<Draft>) => setD((v) => ({ ...v, ...p }));
  const [vin, setVin] = useState(false); // typing a VIN rather than a plate
  const cfg = useRef(false); // filling in details from the "Here's what your car told us" screen
  const go = (s: Step) => { Keyboard.dismiss(); setHist((h) => [...h, s]); };
  const swap = (s: Step) => {
    if (mine && s === "imported") { cars.update(mine.id, { full: true, miles: mine.miles ?? 18420 }); onClose(); return; }
    setHist((h) => [...h.slice(0, -1), s]);
  }; // a step you don't go back to, like a progress screen
  const back = () => { Keyboard.dismiss(); if (hist.length > 1) setHist((h) => h.slice(0, -1)); else onClose(); };
  const backTo = (s: Step) => { Keyboard.dismiss(); setHist((h) => { const i = h.lastIndexOf(s); return i < 0 ? [...h, s] : h.slice(0, i + 1); }); };
  const finish = () => {
    const known = isTaycan(d);
    cars.add({
      make: d.make, model: d.model, trim: trimOf(d), year: d.year, color: d.color, hex: d.hex, plate: d.plate || (known ? "TYC 4821" : ""), state: d.state, vin: known ? "4821" : "",
      miles: d.milesOk ? d.miles : null, img: known ? "taycan" : null, full: d.linked, drive: d.drive, monthly: d.monthly, braking: d.braking,
      dealer: d.dealer || "Riverside Porsche", city: "Alexandria, VA · 2.4 mi away",
    });
    Keyboard.dismiss(); setHist(["done"]);
  };
  const afterCar = () => go(d.milesOk ? "drive" : "miles");
  // the details after the car itself; from the imported screen they run ZIP, dealer, driving, then return there
  const next = () => {
    if (step === "miles") go("drive");
    else if (step === "drive") { if (cfg.current) { cfg.current = false; backTo("imported"); } else go("zip"); }
    else if (step === "zip") go("bought");
    else if (step === "bought") { if (cfg.current) go("drive"); else finish(); }
  };
  // a color picked on the way from another screen goes back to it
  const colorDone = () => {
    set({ colorOk: true });
    const before = [...hist].reverse().find((h) => h !== "color" && h !== "mix");
    if (before === "found" || before === "confirmDoc" || before === "imported") backTo(before); else afterCar();
  };
  const p: StepProps = { d, set, go, swap, back, next, vin, setVin };
  const cam = CAM.includes(step), cover = COVER.includes(step);
  const screen = () => {
    switch (step) {
      case "start": return <Start {...p} />;
      case "type": return <TypePlate {...p} />;
      case "looking": return <Looking {...p} />;
      case "noplate": return <NoPlate {...p} />;
      case "upload": return <UploadDoc {...p} />;
      case "reading": return <Reading {...p} />;
      case "found": return <Found {...p} onDone={() => { if (d.linked) backTo("imported"); else go("confirmDoc"); }} />;
      case "confirmDoc": return <ConfirmDoc {...p} onYes={afterCar} onNo={() => setHist(["start"])} />;
      case "search": return <SearchModels {...p} />;
      case "connect": return <Connect {...p} />;
      case "share": return <Share {...p} />;
      case "imported": return <Imported {...p} onConfig={() => { cfg.current = true; go("zip"); }} onDone={finish} />;
      case "miles": return <Miles {...p} />;
      case "drive": return <Drive {...p} />;
      case "zip": return <Zip {...p} />;
      case "bought": return <Bought {...p} />;
      default: return <Done d={d} onAnalyse={onAnalyse} onSetup={onSetup} />;
    }
  };
  const right = step === "camera" ? <Flash />
    : cover ? <Pill label="Scan instead" h={44} bg={C.surface} icon={<ScanLine size={16} color={C.ink} strokeWidth={2} />} onPress={() => go("camera")} />
    : step === "miles" || step === "drive" || step === "zip" || step === "bought" ? <Pill label="Skip" h={44} bg={C.surface} onPress={next} /> : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {cam && <CameraStage key="cam" step={step} onShutter={() => go("confirm")} />}
      {cover && <CoverStage key="cover" step={step} d={d} />}
      {cam && (
        <Bottom key="cam-sheet" id={step} pad={step === "confirm" ? 100 : 20}
          car={step === "confirm" ? <AView key="car" entering={FadeIn.duration(320)} style={s.sheetCar}><CarPic img="taycan" w={330} /></AView> : undefined}>
          {step === "camera" ? <NoCar {...p} /> : step === "confirm" ? <IsThisIt {...p} onYes={afterCar} onNo={() => backTo("camera")} /> : <Fix {...p} />}
        </Bottom>
      )}
      {cover && (
        <Bottom key="cover-sheet" id={step}>
          {step === "make" ? <Makes {...p} /> : step === "model" ? <Models {...p} /> : step === "trim" ? <Trim {...p} /> : step === "color" ? <Colors {...p} onDone={colorDone} /> : <Mix {...p} />}
        </Bottom>
      )}
      {!cam && !cover && <AView key={step} entering={stepIn} exiting={FadeOut.duration(140)} style={StyleSheet.absoluteFill}>{screen()}</AView>}
      {step !== "done" && <TopBar dark={cam} onBack={back} Icon={step === "camera" || step === "confirm" ? X : undefined} label={hist.length > 1 ? "Back" : "Close add a car"} right={right} />}
    </View>
  );
}
const stepIn = () => {
  "worklet";
  return { initialValues: { opacity: 0, transform: [{ translateX: 28 }] }, animations: { opacity: withTiming(1, { duration: 240 }), transform: [{ translateX: withTiming(0, { duration: 340, easing: Easing.out(Easing.cubic) }) }] } };
};

function Brackets({ w, h, sw = 3, r = 14, l = 26 }: { w: number; h: number; sw?: number; r?: number; l?: number }) {
  const a = sw / 2, W = w - a, H = h - a;
  return (
    <Svg width={w} height={h}>
      <Path d={`M${a} ${l}V${r}Q${a} ${a} ${r} ${a}H${l} M${w - l} ${a}H${w - r}Q${W} ${a} ${W} ${r}V${l} M${W} ${h - l}V${h - r}Q${W} ${H} ${w - r} ${H}H${w - l} M${l} ${H}H${r}Q${a} ${H} ${a} ${h - r}V${h - l}`}
        stroke={C.lime} strokeWidth={sw} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// ── Start ──
function Start({ go }: StepProps) {
  const { width } = useWindowDimensions();
  const w = width - 40;
  return (
    <Page>
      <Head t="Add your car" sub="Pick whatever’s easiest." />
      <View style={{ gap: 10, marginTop: 18 }}>
        <Press scale={0.985} label="Take a photo" onPress={() => go("camera")}>
          <View style={{ height: 272, borderRadius: 28, overflow: "hidden", backgroundColor: C.ink }}>
            <Image source={require("../assets/img/garage.jpg")} style={{ position: "absolute", left: 0, top: -215 * (w / 362), width: w, height: w * 2.171 }} contentFit="cover" />
            <LinearGradient colors={["rgba(26,26,26,0)", "rgba(26,26,26,0.88)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 140 }} />
            <View style={{ position: "absolute", left: 26, top: 24 }}><Brackets w={w - 52} h={162} /></View>
            <View style={{ position: "absolute", left: 20, bottom: 22, gap: 4 }}><T s={20} m c="#FFF">Take a photo</T><T s={14} c="#FFF">Car, plate or VIN</T></View>
            <View style={s.camBtn}><Camera size={24} color="#FFF" strokeWidth={2} /></View>
          </View>
        </Press>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Press scale={0.97} outer={{ flex: 1 }} label="Upload a doc" onPress={() => go("upload")}>
            <View style={s.way}>
              <View style={s.wayPic}>
                <View style={{ width: 92, height: 100, borderRadius: 10, backgroundColor: C.soft, paddingHorizontal: 10, paddingTop: 12 }}>
                  <Bar w={34} h={6} c={C.ink} /><Bar w={72} mt={8} /><Bar w={60} mt={6} />
                  <View style={{ height: 20, marginTop: 6, borderRadius: 5, backgroundColor: C.lime, justifyContent: "center", paddingHorizontal: 6 }}><T s={11} m lh={13} c={C.onLime}>VIN</T></View>
                  <Bar w={72} mt={8} /><Bar w={46} mt={6} />
                </View>
              </View>
              <T m>Upload a doc</T><T s={13} c={C.grey}>Title, receipt or image</T>
            </View>
          </Press>
          <Press scale={0.97} outer={{ flex: 1 }} label="Connect it" onPress={() => go("connect")}>
            <View style={s.way}>
              <View style={[s.wayPic, { flexDirection: "row" }]}>
                {["Porsche", "Tesla", "Toyota"].map((m, i) => <View key={m} style={[s.brand, i > 0 && { marginLeft: -12 }]}><MakeLogo make={m} size={i ? 26 : 32} /></View>)}
              </View>
              <T m>Connect it</T><T s={13} c={C.grey}>Car app or plug-in</T>
            </View>
          </Press>
        </View>
        <Press scale={0.98} label="Pick from a list" onPress={() => go("make")}>
          <View style={{ backgroundColor: C.surface, borderRadius: 28, paddingVertical: 18, overflow: "hidden", gap: 18 }}>
            <View style={[u.between, { paddingLeft: 16, paddingRight: 18 }]}><View style={{ gap: 4 }}><T m>Pick from a list</T><T s={13} c={C.grey}>Make, model and year</T></View><Chev size={20} /></View>
            <View style={{ flexDirection: "row", gap: 8, paddingLeft: 16 }}>
              {["Porsche", "Taycan", "2024", "4S", "Grey"].map((t, i) => <Pill key={t} label={t} on={i === 0} m h={40} />)}
            </View>
          </View>
        </Press>
      </View>
    </Page>
  );
}
const Bar = ({ w, h = 4, c = "#D6D6D6", mt = 0 }: { w: number; h?: number; c?: string; mt?: number }) => <View style={{ width: w, height: h, borderRadius: 2, backgroundColor: c, marginTop: mt }} />;

// ── Camera: it looks for the plate, then you take the picture ──
function CameraStage({ step, onShutter }: { step: Step; onShutter: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [found, setFound] = useState(false);
  useEffect(() => { const t = setTimeout(() => setFound(true), 1500); return () => clearTimeout(t); }, []);
  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const shoot = () => { flash.value = withSequence(withTiming(0.85, { duration: 60 }), withTiming(0, { duration: 240 })); setTimeout(onShutter, 160); };
  // the plate's place in the photo, wherever the photo lands on this screen
  const k = Math.max(W / 402, H / 874), ox = (W - 402 * k) / 2, oy = (H - 874 * k) / 2;
  return (
    <AView entering={FadeIn.duration(260)} exiting={FadeOut.duration(220)} style={StyleSheet.absoluteFill}>
      <StatusBar style="light" />
      <Image source={require("../assets/img/garage.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={["rgba(26,26,26,0.75)", "rgba(26,26,26,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 260 }} />
      {step === "camera" ? (
        <AView key="look" entering={FadeIn.duration(200)} exiting={FadeOut.duration(160)} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <View pointerEvents="none" style={{ position: "absolute", top: insets.top + 8, left: 64, right: 64, gap: 6 }}>
            <T s={28} m lh={34} c="#FFF" center numberOfLines={1} adjustsFontSizeToFit>Point at your car</T>
            <T s={15} lh={20} c="#FFF" center>The plate, the VIN or the whole car</T>
          </View>
          {found && (
            <AView entering={FadeIn.duration(240)} pointerEvents="none" style={StyleSheet.absoluteFill}>
              <View style={{ position: "absolute", left: 258 * k + ox, top: 388 * k + oy }}><Brackets w={92 * k} h={52 * k} l={16} r={10} /></View>
              <View style={[s.found, { left: 228 * k + ox, top: 450 * k + oy }]}><Check size={14} color={C.onLime} strokeWidth={2.25} /><T s={13} m lh={16} c={C.onLime}>Found your plate</T></View>
            </AView>
          )}
          <View style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom + 174, alignItems: "center" }}>
            <Press label="Take photo" onPress={shoot}><View style={s.shutter}><View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#FFF" }} /></View></Press>
          </View>
        </AView>
      ) : <AView key="dim" entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(26,26,26,0.45)" }]} />}
      <AView pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: "#FFF" }, flashStyle]} />
    </AView>
  );
}
function Flash() {
  const [on, setOn] = useState(false);
  return <Press label="Flash" onPress={() => setOn(!on)}><View style={[u.round, { width: 44, height: 44, borderRadius: 22, backgroundColor: on ? C.lime : "rgba(26,26,26,0.5)" }]}><Zap size={20} color={on ? C.onLime : "#FFF"} strokeWidth={2} /></View></Press>;
}
function NoCar({ go }: StepProps) {
  const ways: [LucideIcon, string, Step][] = [[ImageIcon, "Use a photo", "confirm"], [Plug, "Connect it", "connect"], [KeyboardIcon, "Type it in", "type"]];
  return (
    <View style={{ gap: 12 }}>
      <T s={14} lh={18} c={C.grey} center>No car in front of you?</T>
      <View style={{ flexDirection: "row", gap: 10 }}>
        {ways.map(([Icon, t, to]) => (
          <Press key={t} outer={{ flex: 1 }} label={t} onPress={() => go(to)}>
            <View style={{ height: 78, borderRadius: 16, backgroundColor: C.soft, alignItems: "center", justifyContent: "center", gap: 8 }}><Icon size={24} color={C.ink} strokeWidth={1.75} /><T s={14} m lh={18}>{t}</T></View>
          </Press>
        ))}
      </View>
    </View>
  );
}
const OkChip = ({ t }: { t: string }) => <Pill label={t} icon={<Check size={14} color={C.ink} strokeWidth={2.25} />} />;
const Pen = () => <Pencil size={13} color={C.ink} strokeWidth={2} />;
const NotMine = ({ onPress }: { onPress: () => void }) => (
  <Press label="Not my car" onPress={onPress} outer={{ alignSelf: "center" }}><View style={{ paddingVertical: 4, paddingHorizontal: 20 }}><T s={15} m lh={20}>Not my car</T></View></Press>
);
const Asked = ({ t }: { t: string }) => <View style={{ gap: 14 }}><T s={28} m lh={34} center>Is this your car?</T><T s={17} lh={22} c={C.grey} center>{t}</T></View>;

function IsThisIt({ d, go, onYes, onNo }: StepProps & { onYes: () => void; onNo: () => void }) {
  return (
    <View style={{ gap: 16 }}>
      <Asked t={[d.year, d.make, d.model, trimOf(d)].filter(Boolean).join(" ")} />
      <View style={s.chips}>
        <OkChip t={d.year} /><OkChip t={d.model} /><OkChip t={d.color} />
        {d.trimOk ? <OkChip t={trimOf(d) || "Trim later"} /> : <Pill dashed label={`${d.trim}? Check this`} end={<Pen />} onPress={() => go("fix")} />}
      </View>
      <Btn label="Yes, add it" onPress={onYes} />
      <NotMine onPress={onNo} />
    </View>
  );
}
function Fix(p: StepProps) {
  return (
    <View style={{ gap: 14 }}>
      <T s={24} m lh={30}>Which Taycan is it?</T>
      <T s={15} lh={20} c={C.grey}>It’s on the back of the car, or pick “Not sure”.</T>
      <TrimGrid {...p} best />
      <Btn label="Done" onPress={() => { p.set({ trimOk: true }); p.back(); }} />
    </View>
  );
}

// ── Typing a plate or a VIN ──
function TypePlate({ d, set, go, vin }: StepProps) {
  const [v, setV] = useState(vin ? "" : d.plate || "TYC 4821");
  const [pick, setPick] = useState(false);
  const { width } = useWindowDimensions();
  const ok = vin ? v.length >= 11 : v.trim().length >= 4;
  const find = () => { if (!ok) return; if (!vin) set({ plate: v.trim() }); go("looking"); };
  return (
    <Page>
      <T s={28} m lh={34} center style={{ marginTop: 4 }}>{vin ? "Type the VIN" : "Looks like a plate"}</T>
      <View style={[s.plate, { width: Math.min(width - 40, vin ? 362 : 300) }]}>
        <T s={14} m lh={18} c={C.grey}>{vin ? "VIN" : d.state.toUpperCase()}</T>
        <TextInput autoFocus value={v} onChangeText={(t) => setV(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} spellCheck={false} maxLength={vin ? 17 : 8} returnKeyType="search" onSubmitEditing={find}
          accessibilityLabel={vin ? "VIN" : "Plate"} placeholder={vin ? "WP0AC2Y15RSA04821" : "ABC 1234"} placeholderTextColor={twin("#C9C9C9", "#9A9A9A")} selectionColor={C.ink}
          style={{ ...F.medium, fontSize: vin ? 26 : 54, color: C.ink, textAlign: "center", width: "100%", height: 66, padding: 0 }} />
      </View>
      {vin ? <T s={14} lh={18} c={C.grey} center style={{ marginTop: 16 }}>17 letters and numbers. It’s on your insurance card.</T> : (
        <View style={{ alignItems: "center", gap: 12, marginTop: 16 }}>
          {pick ? (
            <View style={{ flexDirection: "row", gap: 6 }}>{STATES.map((t) => <Pill key={t} label={t} h={44} on={d.state === t} bg={C.surface} onPress={() => { set({ state: t }); setPick(false); }} />)}</View>
          ) : <Pill label={d.state} m h={44} bg={C.surface} end={<ChevronDown size={14} color={C.ink} strokeWidth={2} />} onPress={() => setPick(true)} />}
          <T s={14} lh={18} c={C.grey}>Wrong state? Tap to change it.</T>
        </View>
      )}
      <View style={{ marginTop: 36, opacity: ok ? 1 : 0.5 }}><Btn label="Find my car" onPress={find} /></View>
    </Page>
  );
}
// the sample lookup knows one plate, TYC 4821; anything else comes back empty
function Looking({ d, set, swap, vin }: StepProps) {
  const p = useSharedValue(0);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    p.value = withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.quad) });
    const t = setTimeout(() => { if (vin || d.plate.replace(/\s/g, "") === "TYC4821") { set({ trimOk: true }); swap("confirmDoc"); } else swap("noplate"); }, 2800);
    return () => clearTimeout(t);
  }, []);
  const bar = useAnimatedStyle(() => ({ width: 200 * p.value }));
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingBottom: 60 }}>
      <CarPic img="taycan" w={Math.min(370, width - 32)} style={{ opacity: 0.35 }} />
      <T s={24} m lh={30} style={{ marginTop: 56 }}>{vin ? "Looking up your VIN" : `Looking up ${d.plate}`}</T>
      <View style={{ width: 200, height: 6, borderRadius: 3, backgroundColor: "#D6D6D6", marginTop: 20, overflow: "hidden" }}><AView style={[{ height: 6, borderRadius: 3, backgroundColor: C.ink }, bar]} /></View>
      <T s={15} lh={20} c={C.grey} style={{ marginTop: 18 }}>This takes a few seconds.</T>
      <View style={{ position: "absolute", left: 20, right: 20, bottom: insets.bottom + 14 }}><Btn tone="white" label="Pick it from a list instead" onPress={() => swap("make")} /></View>
    </View>
  );
}
function NoPlate({ d, go, swap, setVin }: StepProps) {
  const top = useTop(), { width } = useWindowDimensions();
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.plate, { marginTop: top + 44, width: Math.min(width - 40, 300), borderStyle: "dashed" }]}><T s={14} m lh={18} c={C.grey}>{d.state.toUpperCase()}</T><T s={54} m lh={66} numberOfLines={1} adjustsFontSizeToFit>{d.plate}</T></View>
      <Bottom id="noplate" pad={22}>
        <View style={{ gap: 12 }}>
          <T s={28} m lh={34}>I can’t find that plate</T><T lh={22} c={C.grey}>Check the letters and the state, or try another way.</T>
          <Btn label="Fix the plate" onPress={() => { setVin(false); swap("type"); }} />
          <LinkRow Icon={KeyboardIcon} t="Type the VIN" sub="On your insurance card" bg={C.soft} onPress={() => { setVin(true); go("type"); }} />
          <LinkRow Icon={List} t="Pick it from a list" sub="Make, model, color" bg={C.soft} onPress={() => go("make")} />
        </View>
      </Bottom>
    </View>
  );
}

// ── Documents ──
const DOC: [string, string][] = [["VIN", "WP0AC2Y15RSA04821"], ["PLATE", "TYC 4821"], ["VEHICLE", "2024 Porsche Taycan"], ["MILEAGE", "18,42?"]];
// the sample registration, drawn at any size; `marks` highlights what was read from it
function RegDoc({ k, marks }: { k: number; marks?: boolean }) {
  return (
    <View style={{ width: 116 * k, height: 152 * k, borderRadius: 7.7 * k, backgroundColor: "#FFF", borderWidth: 1, borderColor: "#DCDCDC" }}>
      <T s={6.2 * k} m lh={7.5 * k} c="#1A1A1A" style={{ position: "absolute", left: 9 * k, top: 8 * k }}>VIRGINIA</T>
      <T s={5.4 * k} lh={6.5 * k} c="#5C5C5C" style={{ position: "absolute", left: 9 * k, top: 17 * k }}>Vehicle registration</T>
      {DOC.map(([l, v], i) => (
        <View key={l} style={[{ position: "absolute", left: 6 * k, top: (28.5 + i * 21) * k, width: 103.5 * k, height: 19.5 * k, borderRadius: 3.9 * k, justifyContent: "center", paddingHorizontal: 3 * k },
          marks && (i === 3 ? { borderWidth: 1.5, borderStyle: "dashed", borderColor: "#1A1A1A", paddingHorizontal: 3 * k - 1.5 } : { backgroundColor: C.lime })]}>
          <T s={4.3 * k} lh={5.4 * k} c="#5C5C5C">{l}</T><T s={6.2 * k} m lh={8 * k} c="#1A1A1A" numberOfLines={1}>{v}</T>
        </View>
      ))}
    </View>
  );
}
function UploadDoc({ go }: StepProps) {
  const rows: [LucideIcon, string][] = [[ImageIcon, "Choose from photos"], [FileText, "Choose a file"], [ScanLine, "Scan a document"]];
  return (
    <Page>
      <H1>Upload something with your car on it</H1>
      <View style={{ height: 296, borderRadius: 24, backgroundColor: C.surface, marginTop: 20, alignItems: "center", overflow: "hidden" }}>
        <View style={{ width: 362, height: 202 }}>
          <View style={{ position: "absolute", left: 88, top: 34, width: 96, height: 128, borderRadius: 8, backgroundColor: C.soft, borderWidth: 1, borderColor: "#DCDCDC", transform: [{ rotate: "-10deg" }], padding: 10 }}>
            <T s={7} m lh={9}>INSURANCE</T>{[70, 48, 70, 48].map((w, i) => <Bar key={i} w={w} h={5} c="#DCDCDC" mt={i ? 9 : 11} />)}
          </View>
          <View style={{ position: "absolute", left: 204, top: 60, width: 104, height: 104, borderRadius: 10, backgroundColor: "#DCDCDC", transform: [{ rotate: "9deg" }], alignItems: "center", justifyContent: "center" }}><CarPic img="taycan" w={94} /></View>
          <View style={{ position: "absolute", left: 122, top: 26, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } }}><RegDoc k={1} /></View>
        </View>
        <T s={18} m center>A photo, a scan or a PDF</T>
        <T s={14} lh={18} c={C.grey} center style={{ marginTop: 6, paddingHorizontal: 24 }}>Registration, insurance card, bill of sale, window sticker or a service invoice</T>
      </View>
      <Panel style={{ marginTop: 16 }}>
        {rows.map(([Icon, t], i) => (
          <Press key={t} scale={0.98} label={t} onPress={() => go("reading")}>
            <View style={{ height: 64, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 18 }}><Icon size={22} color={C.ink} strokeWidth={2} /><View style={{ flex: 1 }}><T m>{t}</T></View><Chev /></View>
            {i > 0 && <View style={[u.hair, { position: "absolute", left: 18, right: 18, top: 0 }]} />}
          </Press>
        ))}
      </Panel>
      <T s={14} c={C.grey} center style={{ marginTop: 18 }}>JPG, PNG or PDF</T>
    </Page>
  );
}
function Reading({ swap }: StepProps) {
  const [more, setMore] = useState(false);
  const [cut, setCut] = useState(false);
  const p = useSharedValue(0.15), y = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.quad) });
    y.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }), -1, true);
    const t = setTimeout(() => swap("found"), 3700);
    return () => clearTimeout(t);
  }, []);
  const bar = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  const beam = useAnimatedStyle(() => ({ transform: [{ translateY: y.value * 230 }] }));
  const file = (Icon: LucideIcon, t: string, done: boolean, line: boolean) => (
    <View key={t} style={{ height: 68, flexDirection: "row", alignItems: "center", gap: 14, paddingLeft: 16, paddingRight: 18 }}>
      {line && <View style={[u.hair, { position: "absolute", left: 16, right: 16, top: 0 }]} />}
      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><Icon size={20} color={C.ink} strokeWidth={2} /></View>
      <View style={{ flex: 1, gap: done ? 2 : 10 }}>
        <T m>{t}</T>
        {done ? <T s={13} c={C.grey}>1 page · done</T> : <View style={{ height: 5, borderRadius: 3, backgroundColor: twin("#E1E1E1", "#484848"), overflow: "hidden", marginRight: 12 }}><AView style={[{ height: 5, borderRadius: 3, backgroundColor: C.ink }, bar]} /></View>}
      </View>
      {done ? <Tick /> : <Press label={`Remove ${t}`} onPress={() => (t.startsWith("Bill") ? setMore(false) : setCut(true))}><View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" }}><X size={12} color={C.ink} strokeWidth={2} /></View></Press>}
    </View>
  );
  return (
    <Page>
      <Head t="Reading your files" sub="You can add more while I read." />
      <View style={{ height: 270, borderRadius: 24, backgroundColor: twin("#E1E1E1", "#484848"), marginTop: 20, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
        <RegDoc k={1.552} />
        <AView style={[{ position: "absolute", left: 0, right: 0, top: -50 }, beam]}>
          <LinearGradient colors={["rgba(231,248,82,0)", "rgba(231,248,82,0.75)"]} style={{ height: 70 }} /><View style={{ height: 3, backgroundColor: C.lime }} />
        </AView>
      </View>
      <Panel style={{ marginTop: 16 }}>{file(FileText, "Registration.pdf", true, false)}{!cut && file(FileText, "Insurance card.jpg", false, true)}{more && file(FileText, "Bill of sale.pdf", false, true)}</Panel>
      {!more && <View style={{ marginTop: 16 }}><Btn tone="white" label="Add another file" onPress={() => setMore(true)} /></View>}
      <T s={14} c={C.grey} center style={{ marginTop: 20 }}>This takes a few seconds.</T>
    </Page>
  );
}
function Found({ d, set, go, onDone }: StepProps & { onDone: () => void }) {
  const [edit, setEdit] = useState(false);
  const [text, setText] = useState(num(d.miles));
  const save = () => { set({ miles: Number(text.replace(/\D/g, "")) || 18420, milesOk: true }); setEdit(false); };
  const row = (l: string, v: ReactNode, sub: string, end: ReactNode, o: { grey?: boolean; line?: boolean } = {}) => (
    <View key={l} style={{ height: 85, flexDirection: "row", alignItems: "center", paddingHorizontal: 18 }}>
      {o.line && <View style={[u.hair, { position: "absolute", left: 18, right: 18, top: 0 }]} />}
      <View style={{ flex: 1, gap: 2 }}><T s={13} c={C.grey}>{l}</T>{typeof v === "string" ? <T m lh={22} c={o.grey ? C.grey : C.ink}>{v}</T> : v}<T s={13} c={C.grey}>{sub}</T></View>{end}
    </View>
  );
  const field = <TextInput autoFocus value={text} onChangeText={(t) => setText(num(Number(t.replace(/\D/g, ""))))} keyboardType="number-pad" onBlur={save} accessibilityLabel="Mileage" style={{ ...F.medium, fontSize: 16, color: C.ink, padding: 0, height: 22 }} />;
  return (
    <Page foot={<Btn label="Looks right" onPress={() => { if (!d.milesOk) save(); onDone(); }} />}>
      <H1>Check what I found</H1>
      <View style={{ height: 196, borderRadius: 24, backgroundColor: twin("#E1E1E1", "#484848"), marginTop: 16, alignItems: "center", overflow: "hidden" }}><View style={{ position: "absolute", top: -48 }}><RegDoc k={2.155} marks /></View></View>
      <Panel style={{ marginTop: 16 }}>
        {row("VIN", "WP0AC2Y15RSA04821", "Matches a 2024 Taycan 4S", <Tick />)}
        {row("Plate", "TYC 4821 · Virginia", "Same car as the VIN", <Tick />, { line: true })}
        {row("Mileage", edit ? field : d.milesOk ? `${num(d.miles)} mi` : "18,42? mi", d.milesOk ? "You checked this one" : "The last digit is blurry",
          edit ? <Pill label="Save" on h={37} onPress={save} /> : d.milesOk ? <Tick /> : <Pill dashed label="Fix it" h={37} end={<Pen />} onPress={() => setEdit(true)} />, { line: true })}
        {row("Color", d.colorOk ? d.color : "Not in your files", d.colorOk ? "You picked this" : "Pick it next",
          d.colorOk ? <Tick /> : <Press label="Add color" onPress={() => go("color")}><View style={[u.pill, { height: 37, borderWidth: 1.5, borderColor: C.ink, backgroundColor: C.surface }]}><T s={14} m>Add</T><Plus size={13} color={C.ink} strokeWidth={2} /></View></Press>, { line: true, grey: !d.colorOk })}
      </Panel>
    </Page>
  );
}
function ConfirmDoc({ d, go, onYes, onNo }: StepProps & { onYes: () => void; onNo: () => void }) {
  const { width } = useWindowDimensions(), top = useTop();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ alignItems: "center", marginTop: top + 90 }}><CarPic img="taycan" w={Math.min(380, width - 22)} /></View>
      <Bottom id="confirmDoc" pad={22}>
        <View style={{ gap: 16 }}>
          <Asked t="2024 Porsche Taycan 4S" />
          <View style={s.chips}><OkChip t="2024" /><OkChip t="Taycan" /><OkChip t="4S" />{d.colorOk ? <OkChip t={d.color} /> : <Pill dashed label="Pick the color" end={<Pen />} onPress={() => go("color")} />}</View>
          <Btn label="Add & Configure" onPress={onYes} />
          <NotMine onPress={onNo} />
        </View>
      </Bottom>
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  camBtn: { position: "absolute", right: 16, bottom: 16, width: 52, height: 52, borderRadius: 26, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  way: { height: 186, borderRadius: 28, backgroundColor: C.surface, paddingHorizontal: 16, paddingTop: 20, gap: 2 },
  wayPic: { height: 100, marginBottom: 12, alignItems: "center", justifyContent: "center" },
  brand: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.soft, borderWidth: 3, borderColor: "#FFF", alignItems: "center", justifyContent: "center" },
  shutter: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: "#FFF", alignItems: "center", justifyContent: "center" },
  found: { position: "absolute", height: 28, borderRadius: 14, backgroundColor: C.lime, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12 },
  sheetCar: { position: "absolute", left: 0, right: 0, top: -64, alignItems: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  plate: { alignSelf: "center", height: 142, marginTop: 26, borderRadius: 20, borderWidth: 3, borderColor: C.ink, backgroundColor: C.surface, alignItems: "center", justifyContent: "center", paddingHorizontal: 12 },
}));
