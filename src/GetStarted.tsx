import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Keyboard, Pressable, StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, SlideInDown, SlideOutDown, SlideOutLeft, clamp, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withRepeat, withTiming, ZoomIn, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path, SvgXml } from "react-native-svg";
import { MakeLogo } from "./AddCarKit";
import { MODELS } from "./AddCarList";
import { ALL, KIND, badge, modelsOf, menuYears, search as look, soldIn, trimFits, trimOf, trimsIn, yearsOf, type Hit } from "./carYears";
import { MilesSlider } from "./AddCarDetails";
import { G, type GlyphName } from "./Glyph";
import { Button } from "./MyCarCards";
import { Press } from "./Press";
import { num, useCars, type Car, type Plan } from "./store";
import { LOGO_ICON, LOGO_WORD } from "./svgs";
import { C, F } from "./theme";
import { AppleSheet } from "./Trial";
import { BG, CarPic, EASE, Odometer, Paint, SOFT, Slider, T, isPainted, u, useLift } from "./ui";

/* Get started, where the car asks as you go (Figma 1971:8067): you search or pick its brand, connect the brand's app
   or pick its model, year and trim (a pick only ticks it, the button moves on), it works out who it is, then you make an account. Typing a plate or VIN, the camera, email, sign in and shopping are from the earlier
   version (1737:7397). One car stays on screen the whole way: it moves and grows between steps instead of being swapped.
   The camera, look-ups, sign up and payment are all pretend. */

type Step = "start" | "brand" | "find" | "model" | "trim" | "type" | "looking" | "lost" | "isme" | "color" | "code" | "painting" | "miles" | "signup" | "email" | "six" | "live" | "shop" | "signin" | "apps" | "scan";
type Draft = { make: string; model: string; trim: string; year: string; color: string; hex: string; plate: string; state: string; vin: string; miles: number | null; app: boolean; finish: number };
const GREY = "#46484C";
const EMPTY: Draft = { make: "Porsche", model: "Taycan", trim: "4S", year: "2024", color: "Volcano Grey", hex: GREY, plate: "", state: "Virginia", vin: "", miles: null, app: false, finish: 0 };
const SWATCHES: [string, string, string?][] = [["Volcano Grey", GREY, "#5F6368"], ["Ice White", "#F1F1EE"], ["Jet Black", "#1F1F1F"], ["Frozen Blue", "#8FB3C9"], ["Carmine Red", "#A8262E"]];
const MORE = ["#1E7A55", "#7A8B3C", "#C8A46A", "#E07A2F", "#6D4BA3", "#E58FB0"];
const APPLE = `<svg viewBox="0 0 20 20"><path d="M10.127 5.74667C9.337 5.74667 8.1145 4.84833 6.827 4.88C5.127 4.9025 3.56867 5.86583 2.69284 7.39167C0.92867 10.4542 2.23784 14.9775 3.95867 17.4667C4.80284 18.6783 5.79867 20.0417 7.11867 19.9992C8.38534 19.945 8.86034 19.1767 10.3978 19.1767C11.9237 19.1767 12.3562 19.9992 13.6978 19.9667C15.062 19.945 15.9278 18.7333 16.7612 17.51C17.7245 16.1033 18.1245 14.7392 18.1462 14.6642C18.1137 14.6533 15.4945 13.6467 15.4628 10.6167C15.4412 8.08333 17.5295 6.87167 17.627 6.8175C16.4362 5.07583 14.6078 4.88083 13.9687 4.8375C12.302 4.7075 10.9062 5.74667 10.127 5.74667ZM12.942 3.19167C13.6445 2.34833 14.1087 1.16917 13.9795 0C12.9737 0.0433333 11.7612 0.670833 11.0362 1.515C10.3862 2.26167 9.8245 3.46333 9.97534 4.61C11.0903 4.69667 12.2378 4.03667 12.9412 3.1925" fill="white"/></svg>`;
const GOOGLE = `<svg viewBox="0 0 20 20"><path d="M18.8 10.208C18.8 9.55801 18.7417 8.93301 18.6333 8.33301H10V11.883H14.9333C14.7167 13.0247 14.0667 13.9913 13.0917 14.6413V16.9497H16.0667C17.8 15.3497 18.8 12.9997 18.8 10.208Z" fill="#4285F4"/><path d="M9.99974 19.1667C12.4747 19.1667 14.5497 18.35 16.0664 16.95L13.0914 14.6417C12.2747 15.1917 11.2331 15.525 9.99974 15.525C7.61641 15.525 5.59141 13.9167 4.86641 11.75H1.81641V14.1167C3.32474 17.1083 6.41641 19.1667 9.99974 19.1667Z" fill="#34A853"/><path d="M4.86634 11.7416C4.68301 11.1916 4.57467 10.6083 4.57467 9.99993C4.57467 9.3916 4.68301 8.80827 4.86634 8.25827V5.8916H1.81634C1.19134 7.12493 0.833008 8.5166 0.833008 9.99993C0.833008 11.4833 1.19134 12.8749 1.81634 14.1083L4.19134 12.2583L4.86634 11.7416Z" fill="#FBBC05"/><path d="M9.99974 4.48301C11.3497 4.48301 12.5497 4.94967 13.5081 5.84967L16.1331 3.22467C14.5414 1.74134 12.4747 0.833008 9.99974 0.833008C6.41641 0.833008 3.32474 2.89134 1.81641 5.89134L4.86641 8.25801C5.59141 6.09134 7.61641 4.48301 9.99974 4.48301Z" fill="#EA4335"/></svg>`;
const LENS = `<svg viewBox="0 0 113 113" fill="none"><path opacity="0.35" d="M42.5 73.75C59.7589 73.75 73.75 59.7589 73.75 42.5C73.75 25.2411 59.7589 11.25 42.5 11.25C25.2411 11.25 11.25 25.2411 11.25 42.5C11.25 59.7589 25.2411 73.75 42.5 73.75Z" fill="#E7F852"/><path d="M73.75 42.5C73.75 59.7589 59.7589 73.75 42.5 73.75C25.2411 73.75 11.25 59.7589 11.25 42.5C11.25 25.2411 25.2411 11.25 42.5 11.25C59.7589 11.25 73.75 25.2411 73.75 42.5Z" stroke-width="6.25" stroke="#1A1A1A"/><path d="M67 68L89.5 90.5" stroke-width="11.25" stroke-linecap="round" stroke="#1A1A1A"/><path opacity="0.85" d="M27.5 33.75C31.6667 27.0833 37.0833 23.3333 43.75 22.5" stroke-width="4.375" stroke-linecap="round" stroke="white"/></svg>`;

/* Where the car stands in each step: its width and centre, and the lime disc behind it (y from the top of a 874-tall
   screen, as in Figma), and where the words start under it */
const AT: Record<Step, { w?: number; y?: number; d?: number; dy?: number; text: number }> = {
  start: { text: 128 }, brand: { w: 296, y: 180, text: 300 }, find: { text: 138 }, model: { w: 296, y: 180, text: 300 }, trim: { w: 296, y: 180, text: 300 }, type: { text: 138 },
  looking: { w: 340, y: 211, d: 210, dy: 211, text: 338 }, lost: { text: 138 },
  isme: { w: 340, y: 211, d: 210, dy: 211, text: 338 }, color: { w: 340, y: 211, d: 210, dy: 211, text: 338 }, painting: { w: 340, y: 211, d: 210, dy: 211, text: 332 },
  code: { w: 340, y: 395, text: 138 }, miles: { w: 340, y: 215, text: 332 }, signup: { w: 240, y: 153, text: 228 }, email: { text: 138 }, six: { text: 138 },
  live: { w: 380, y: 274, d: 320, dy: 274, text: 479 }, shop: { text: 344 }, signin: { w: 340, y: 219, d: 210, dy: 219, text: 352 }, apps: { text: 138 }, scan: { text: 0 },
};
const MOVE = { duration: 520, easing: Easing.bezier(0.32, 0.72, 0, 1) };

/* With `add` it's also how you add another car (1804:7398): the same steps, but you already have an account, so the car
   goes straight into your list once you've checked it */
export function GetStarted({ add }: { add?: { rental?: boolean; onClose: () => void } }) {
  const store = useCars();
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const [trail, setTrail] = useState<Step[]>(["start"]);
  const step = trail[trail.length - 1];
  const [d, setD] = useState<Draft>(EMPTY);
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [mail, setMail] = useState("");
  const [menu, setMenu] = useState(false); // camera, photos or files
  const [ai, setAi] = useState<null | "scan" | "looking">(null); // may AI read it? asked once
  const aiYes = useRef(!!add); // it was asked when you got started
  const [rental, setRental] = useState(!!add?.rental);
  const [more, setMore] = useState(false); // every brand in the app list
  const [pay, setPay] = useState(false);
  const [edit, setEdit] = useState<null | "trim" | "plate" | "vin">(null);
  const [paint, setPaint] = useState(EMPTY.hex); // the colour being tried out
  const [oldHex, setOldHex] = useState(EMPTY.hex); // what's under it while it's being painted on
  const set = (p: Partial<Draft>) => setD((v) => ({ ...v, ...p }));
  const go = (s: Step) => { if (!["type", "find", "code", "email", "six"].includes(s)) Keyboard.dismiss(); setMenu(false); setTrail((t) => [...t, s]); };
  const swap = (s: Step) => { Keyboard.dismiss(); setTrail((t) => [...t.slice(0, -1), s]); }; // the step it replaces isn't one to go back to
  const back = () => { Keyboard.dismiss(); setTrail((t) => (t.length > 1 ? t.slice(0, -1) : t)); };
  const finish = (plan: Plan) => store.finish({ make: d.make, model: d.model, trim: d.trim, year: d.year, color: d.color, hex: d.hex, plate: d.plate, state: d.state, vin: d.vin.slice(-4), miles: d.miles, img: imgOf(d), full: d.app, dealer: "Not set yet", city: "I’ll ask when you first book" }, plan, name.trim() || "Sam");
  const pickPhoto = (to: "scan" | "looking") => { setMenu(false); Keyboard.dismiss(); if (aiYes.current) goScan(to); else setAi(to); };
  const read = () => set({ ...EMPTY, plate: "TYC 4821", vin: "WP0BB2Y14RSA44821", miles: 18000 }); // what the camera, a photo or a paper gives
  const goScan = (to: "scan" | "looking") => { setAi(null); if (to === "looking") read(); go(to); };
  const looked = () => swap(!known(d) && (d.plate || d.vin) ? "lost" : "isme");

  const keep = () => { store.add({ make: d.make, model: d.model, trim: d.trim, year: d.year, color: d.color, hex: d.hex, plate: d.plate, state: d.state, vin: d.vin.slice(-4), miles: d.miles, img: imgOf(d), full: d.app, rental }); add?.onClose(); };
  const low = H < 760; // a small phone
  const at = add && step === "start" ? { w: 326 / COVER, y: 230, text: 359 } : step === "signup" && !known(d) ? { w: 360, y: 262, d: 270, dy: 262, text: 430 } : low && ["looking", "isme"].includes(step) ? { w: 240, y: 158, d: 158, dy: 158, text: 252 } : AT[step], k = Math.min(1, H / 874), top = insets.top - 62; // the drawing starts under a 62-tall status bar
  const hero = step === "start" && !add; // the welcome screen
  const textAt = at.w || step === "shop" ? Math.max(insets.top + 66, at.text * k + (k === 1 ? top : 0)) : insets.top + 76;
  const pin = useSharedValue(0); // on the brand, model and trim pages: 0 is the big car, 1 is the small one in the header
  const live = useSharedValue<Step>(step); // only the page you're on moves the car; one still gliding as it leaves must not
  const travel = textAt + 92 - (insets.top + 106); // how far you scroll until the search field stops under it
  useEffect(() => { live.value = step; pin.value = withTiming(0, MOVE); }, [step]);
  const [trim, setTrim] = useState<string | null>(null); // which badge is ticked; "" is not sure
  const picking = trail.includes("model"); // in the menu already, so what's picked there still counts
  const brand = (make: string, year = "") => { setTrim(null); set({ ...EMPTY, make, model: "", trim: "", year: menuYears(make).includes(year) ? year : "" }); go("model"); };
  // picking only selects: the button under the list is what moves on. A year the new model wasn't sold in is cleared and asked again
  const model = (m: string, make = d.make, year = picking && make === d.make ? d.year : "") => { const y = yearsOf(m).includes(year) ? year : ""; if (m !== d.model || !trimFits(trim, y)) setTrim(null); set({ ...EMPTY, make, model: m, trim: "", year: y }); };
  const dated = (year: string) => { set({ year }); if (!trimFits(trim, year)) setTrim(null); };
  // a search result goes back to the menu with the car ticked, on the trim page when it has a trim
  const toMenu = (to: "model" | "trim") => { Keyboard.dismiss(); setMenu(false); setTrail((l) => [...(l.includes("model") ? l.slice(0, l.indexOf("model")) : l.filter((x) => x !== "find")), "model", ...(to === "trim" ? ["trim" as Step] : [])]); };
  const foundModel = (m: string, make: string, year?: string) => { model(m, make, year); toMenu("model"); };
  const foundCar = (h: Hit) => { model(h.model, h.make, h.year); setTrim(h.trim || null); toMenu(h.trim ? "trim" : "model"); };
  const from = trail[trail.length - 2]; // where the search was opened
  const search = () => { setQ(""); go("find"); };
  const connect = () => found({ model: (MODELS[d.make] ?? ["Car"])[0], plate: "TYC 4821", vin: "WP0BB2Y14RSA44821", miles: 18420, app: true, year: "2024", trim: d.make === "Porsche" ? "4S" : "" }); // the brand's app knows all of it
  const pinned = { textAt, travel, pin, live };
  const found = (p: Partial<Draft>) => { set({ ...EMPTY, make: d.make, year: d.year, trim: "", ...p, ...(p.trim === "Base" && { trim: "" }) }); setPaint(EMPTY.hex); go("looking"); };
  const card = <WhichCar onType={() => go("type")} onScan={() => setMenu(true)} onApps={() => go("apps")} />;
  const body = (() => {
    switch (step) {
      case "start": return add ? <AddStart rental={rental} card={card} /> : <Welcome low={low} />;
      case "brand": case "find": case "model": case "trim": return null; // they lay themselves out, below
      case "type": return <Type q={q} setQ={setQ} d={d} set={set} onScan={() => setMenu(true)} onApps={() => go("apps")} onFind={(p) => { set(p); go("looking"); }} onModel={foundModel} onPick={foundCar} />;
      case "lost": return <><Say a={`We can’t find that ${d.plate ? "plate" : "VIN"}.`} b="Check it for a typo?" /><List rows={[["Scan it instead", () => pickPhoto("scan"), true], ["Pick my brand", () => setTrail(["start", "brand"])], [`Fix the ${d.plate ? "plate" : "VIN"}`, back]]} /></>;
      case "looking": return <Looking d={d} onDone={looked} />;
      case "isme": return <IsMe low={low} d={d} set={(p) => { set(p); if (p.hex) setPaint(p.hex); }} onEdit={setEdit} onMiles={() => go("miles")} onColor={() => { if (paint === GREY) setPaint(MORE[0]); go("color"); }} />;
      case "color": return <Colour hex={paint} setHex={setPaint} finish={d.finish} setFinish={(finish) => set({ finish })} onCode={() => go("code")} />;
      case "code": return <Code hex={paint} setHex={setPaint} />;
      case "painting": return <><Say a="Hold still." b={`I’m painting myself ${nameOf(paint).hue}.`} grey="a" /><T lh={22} c={C.grey} style={{ marginTop: 8 }}>This takes a few seconds.</T></>;
      case "miles": return <Miles miles={d.miles ?? 18420} onChange={(miles) => set({ miles })} />;
      case "signup": { const rows = due(d.miles), one = rows.length === 1; return !known(d) ? <Say center a="I’m ready to go." b="Let’s get started." /> : <><Say center a={`${rows.length} task${one ? "" : "s"} coming up.`} b={`I’ll handle ${one ? "it" : "them"}.`} /><Coming low={low} rows={rows} /></>; }
      case "signin": return <Say center a="Welcome back." b="Sign in to see your car." />;
      case "email": return <><Say a="Who am I talking to?" b="I’ll email you a 6-digit code." /><View style={{ gap: 12, marginTop: 20 }}><Field label="First name" value={name} onChange={setName} autoFocus hint="Sam" /><Field label="Email" value={mail} onChange={setMail} hint="sam@example.com" mail /></View><View style={{ marginTop: 20 }}><Button h={48} tone={name.trim() && /.@.+\../.test(mail) ? "main" : "white"} label="Send code" onPress={() => { if (name.trim() && /.@.+\../.test(mail)) go("six"); }} /></View></>;
      case "six": return <Six onDone={() => go("live")} />;
      case "live": return <><T s={36} m lh={40} style={{ letterSpacing: -1.44 }}>{`Leave it with me, ${name.trim() || "Sam"}.`}</T><T lh={22} c={C.grey} style={{ marginTop: 4 }}>I handle my service, renewals and tires. You approve before anything is paid.</T></>;
      case "shop": return <Say a="Let’s find your next car." b="We’ll help with the price too." />;
      case "apps": return <Apps more={more} onPick={(make) => { set({ ...EMPTY, plate: "TYC 4821", vin: "WP0BB2Y14RSA44821", miles: 18420, app: true, ...(make === "Porsche" ? {} : { make, model: (MODELS[make] ?? ["Car"])[0], trim: "" }) }); go("looking"); }} />;
      case "scan": return null;
    }
  })();
  const accounts = (then: () => void) => (
    <View style={{ gap: 10 }}>
      <Press scale={0.98} label="Continue with Apple" onPress={then}><View style={[s.wide, { backgroundColor: C.ink }]}><SvgXml xml={APPLE} width={20} height={20} /><T m lh={22} c="#FFF">Continue with Apple</T></View></Press>
      <Press scale={0.98} label="Continue with Google" onPress={then}><View style={s.wide}><SvgXml xml={GOOGLE} width={20} height={20} /><T m lh={22}>Continue with Google</T></View></Press>
      <Button tone="white" h={48} label="Use my email" onPress={() => go("email")} />
      <T s={14} lh={18} c={C.grey} center numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 12 }}>By continuing, you agree to our Terms and Privacy.</T>
    </View>
  );
  useEffect(() => { if (menu && H < 760) Keyboard.dismiss(); }, [menu]); // no room for both on a small phone
  const kind = kindOf(q);
  const foot: Partial<Record<Step, ReactNode>> = {
    start: add ? <Button tone="white" h={48} label={rental ? "It’s my own car" : "It’s a rental car"} onPress={() => setRental(!rental)} /> : <><Button tone="main" label="Get started" onPress={() => go("brand")} /><View style={{ height: low ? 0 : 6 }} /><View style={u.between}><Press label="I’m shopping for a car" onPress={() => go("shop")}><View style={s.link}><T m lh={22}>I’m shopping for a car</T></View></Press><Press label="Sign in" onPress={() => go("signin")}><View style={s.link}><T m lh={22}>Sign in</T></View></Press></View></>,
    apps: more ? null : <Button tone="white" h={48} label="Show more apps" onPress={() => setMore(true)} />,
    type: kind === "plate" ? <><Button tone="white" h={48} icon="scan" label="Scan it instead" onPress={() => pickPhoto("scan")} /><Button tone="main" h={48} label="Find my car" onPress={() => { set({ ...EMPTY, plate: q.trim().toUpperCase(), state: d.state, miles: 18000, vin: "WP0BB2Y14RSA44821" }); go("looking"); }} /></> : null,
    isme: <><Button tone="main" h={48} label={add ? "Yes, add it" : "Yes, that’s me"} onPress={() => (add ? keep() : go("signup"))} /><Button tone="white" h={48} label="That’s not my car" onPress={() => { setQ(""); setTrail(add ? ["start", "type"] : ["start", "brand"]); }} /></>,
    color: <><Button tone="main" h={48} label="That’s my color" onPress={() => { setOldHex(d.hex); go("painting"); }} /><Button tone="white" h={48} label="Match it from a photo" onPress={() => { setOldHex(d.hex); setPaint("#8FB3C9"); go("painting"); }} /></>,
    code: <Button tone="main" h={48} label="Use this color" onPress={() => { Keyboard.dismiss(); setOldHex(d.hex); setTrail((t) => [...t.slice(0, -2), "color", "painting"]); }} />,
    miles: <Button tone="main" h={48} label="That’s right" onPress={() => { if (d.miles == null) set({ miles: 18420 }); back(); }} />,
    signup: accounts(() => go("live")), signin: accounts(store.back),
    live: <><T s={14} lh={18} c={C.grey} center style={{ marginBottom: 8 }}>Free for 7 days, then $100 a year. Cancel anytime.</T><Button tone="main" h={48} label="Start my free week" onPress={() => setPay(true)} /><Button tone="white" h={48} label="Not now" onPress={() => finish("none")} /></>,
    shop: <><View style={{ marginBottom: H < 760 ? 10 : 50, borderRadius: 24, backgroundColor: C.surface, padding: 16, gap: 18 }}><View style={{ gap: 4, paddingHorizontal: 4 }}><T s={18} m lh={24}>Already own one?</T><T s={14} lh={18} c={C.grey}>It’ll handle its own tasks while you shop.</T></View><Button h={48} label="Add my car" onPress={() => setTrail(["start"])} /></View><Button tone="main" h={48} label="Start looking" onPress={() => store.finish(null, "trial", "Sam")} /><Button tone="white" h={48} label="Not now" onPress={() => store.finish(null, "trial", "Sam")} /></>,
  };
  const lift = useLift(0);
  const painted = () => { set({ hex: paint, color: SWATCHES.find((c) => c[1] === paint)?.[0] ?? nameOf(paint).full }); setTrail((t) => t.slice(0, -2)); };

  return (
    <Animated.View exiting={FadeOut.duration(320)} style={[StyleSheet.absoluteFill, { backgroundColor: BG }]}>
      {hero && <Front bottom={Math.max(16, insets.bottom + 8) + (low ? 122 : 144)} low={low} />}
      {step !== "scan" && <StatusBar style="dark" />}
      {step === "shop" && <Animated.View entering={FadeIn.duration(260)} exiting={FadeOut.duration(140)} style={{ position: "absolute", left: 20, right: 20, top: insets.top + 68, height: 190 * k, borderRadius: 24, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" }}><SvgXml xml={LENS} width={113 * k} height={113 * k} /></Animated.View>}
      {step === "brand" && <Pinned key="brand" {...pinned} step="brand" a="Which car am I?" b="Search, or pick my brand." hint="Search all brands" onSearch={search} foot={<Button tone="white" h={48} icon="scan" label="Scan my plate instead" onPress={() => pickPhoto("scan")} />}><Brands onPick={brand} /></Pinned>}
      {step === "model" && <Pinned key="model" {...pinned} step="model" a={`Which ${short(d.make)} am I?`} b="Ask my app, or pick below." offer={<Offer make={d.make} onPress={connect} />} mark={d.make + d.year + d.model} show={d.model ? Math.floor(modelsOf(d.make).indexOf(d.model) / 2) : d.year ? 0 : undefined} under={<Years key={d.model} years={d.model ? yearsOf(d.model) : menuYears(d.make)} year={d.year} onPick={(y) => dated(y === d.year ? "" : y)} />} hint={`Search ${d.make} models`} onSearch={search} foot={d.model ? (d.year ? <Button tone="main" h={48} label={`Continue with ${d.year} ${d.model}`} onPress={() => (d.model === "Taycan" ? go("trim") : found({ model: d.model }))} /> : <NotYet label="Pick my year to continue" />) : d.year ? <NotYet label="Pick my model to continue" /> : null}><Models make={d.make} picked={d.model} onPick={(m) => { if (m !== d.model) return model(m); setTrim(null); set({ model: "", trim: "" }); }} onScan={() => pickPhoto("scan")} /></Pinned>}
      {step === "trim" && <Pinned key="trim" {...pinned} step="trim" a={`Which ${d.model} am I?`} b="It’s the badge on my back." app={<UseApp make={d.make} onPress={connect} />} hint={`Search ${d.year} ${d.model}s`} onSearch={search} show={trim ? Math.floor(trimsIn(d.year).findIndex(([a, b]) => trimOf(a, b) === trim) / 2) : undefined} under={<Years years={yearsOf(d.model)} year={d.year} onPick={dated} />} foot={trim !== null && <Animated.View entering={FadeInDown.duration(260)}><Button tone="main" h={48} label="Show my car" onPress={() => found({ model: d.model, trim })} /></Animated.View>}><Trims year={d.year} picked={trim} onPick={(v) => setTrim(v === trim ? null : v)} /></Pinned>}
      <Hero pin={pin} pinY={insets.top + 30} step={step} covered={(step === "start" && !!add) || ["brand", "find", "model", "year", "trim"].includes(step)} at={at} d={step === "signin" ? EMPTY : d} paint={step === "signin" ? GREY : step === "color" || step === "code" || step === "painting" ? paint : d.hex} under={oldHex} k={k} top={k === 1 ? top : 0} onPainted={painted} />
      {["brand", "model", "trim"].includes(step) && <SmallName key={step + "name"} pin={pin} label={step === "brand" ? "Which brand?" : step === "model" ? (!d.model ? "Which model?" : d.year ? `${d.year} ${d.model}` : "What year?") : `Which ${d.model}?`} />}
      {step === "find" && <Find q={q} setQ={setQ} make={from === "brand" ? undefined : d.make} model={from === "trim" ? d.model : undefined} year={d.year} onBrand={brand} onModel={foundModel} onPick={foundCar} />}
      {step !== "scan" && body && (
        <Animated.View key={step} entering={FadeIn.delay(step === "start" && trail.length === 1 ? 0 : 90).duration(280)} exiting={FadeOut.duration(110)} style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <ScrollView style={{ marginTop: textAt }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" alwaysBounceVertical={false} showsVerticalScrollIndicator={false}>{body}</ScrollView>
          {foot[step] && <Animated.View style={[{ paddingHorizontal: 20, paddingBottom: Math.max(16, insets.bottom + 8), paddingTop: 8, gap: 10 }, (step === "type" || step === "code") && lift]}>{foot[step]}</Animated.View>}
        </Animated.View>
      )}
      {step === "start" && !add && <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)} style={{ position: "absolute", top: insets.top + 8, left: 20, flexDirection: "row", gap: 7 }}><View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" }}><SvgXml xml={LOGO_ICON} width={21} height={21} /></View><SvgXml xml={LOGO_WORD} width={102} height={26} /></Animated.View>}
      {step === "scan" && <Scan onShot={() => { read(); swap("looking"); }} onType={() => { swap("type"); }} />}
      {(add || (step !== "start" && step !== "live")) && <Animated.View entering={FadeIn.duration(180)} style={{ position: "absolute", left: 16, top: insets.top + 8 }}><Press label="Back" onPress={add && trail.length === 1 ? add.onClose : back}><View style={s.back}><G n="back" size={20} /></View></Press></Animated.View>}

      {menu && (
        <View style={StyleSheet.absoluteFill}>
          <Pressable style={StyleSheet.absoluteFill} accessibilityLabel="Close" onPress={() => setMenu(false)} />
          <Animated.View entering={ZoomIn.duration(200).withInitialValues({ transform: [{ scale: 0.92 }] })} exiting={FadeOut.duration(120)} style={[s.menu, step === "start" ? { bottom: insets.bottom + 30 } : { top: insets.top + 228 }]}>
            <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
            {([["camera", "Camera", "scan"], ["photo", "Add Photos", "looking"], ["attach", "Add Files", "looking"]] as [GlyphName, string, "scan" | "looking"][]).map(([ic, t, to]) => <Press key={t} label={t} onPress={() => pickPhoto(to)}><View style={[u.row, { height: 64, gap: 16, paddingHorizontal: 8 }]}><View style={[s.disc, { backgroundColor: SOFT }]}><G n={ic} size={20} /></View><T lh={22}>{t}</T></View></Press>)}
          </Animated.View>
        </View>
      )}
      <Up open={!!ai} onClose={() => setAi(null)}>
        <Say a="Can AI read what you add?" b="It looks for your plate or VIN." />
        <T lh={22} c={C.grey} style={{ marginTop: 20 }}>Only used to find your car, and never to train AI. We’ll only ask this once.</T>
        <T s={14} m lh={18} c={C.grey} style={{ marginTop: 18, marginBottom: 36 }}>Read the privacy policy</T>
        <View style={{ gap: 10 }}><Button tone="main" h={48} label="Yes, read it" onPress={() => { aiYes.current = true; goScan(ai ?? "scan"); }} /><Button h={48} label="Type it instead" onPress={() => { setAi(null); if (step !== "type") go("type"); }} /></View>
      </Up>
      <Up open={!!edit} onClose={() => { Keyboard.dismiss(); setEdit(null); }}><EditOne key={edit} what={edit} d={d} onDone={(p) => { Keyboard.dismiss(); set(p); setEdit(null); }} /></Up>
      {pay && <AppleSheet trial onClose={() => setPay(false)} onPaid={() => finish("trial")} />}
    </Animated.View>
  );
}

// ── the car ──
const imgOf = (d: Draft): Car["img"] => (d.make === "Porsche" && d.model === "Taycan" ? "taycan" : d.make === "Toyota" && d.model === "Highlander" ? "highlander" : null);
// it only says it has tasks once its plate or VIN has been looked up, or its app is connected
const known = (d: Draft) => d.app || d.plate.replace(/\W/g, "").toUpperCase() === "TYC4821" || (!d.plate && d.vin.endsWith("4821")); // the look-up only knows this one
const COVER = 1.115; // the covered car is drawn a little bigger, so the cover hangs over the car under it
function Hero({ pin, pinY, step, at: a, covered, d, paint, under, k, top, onPainted }: { pin: SharedValue<number>; pinY: number; step: Step; at: (typeof AT)[Step]; covered: boolean; d: Draft; paint: string; under: string; k: number; top: number; onPainted: () => void }) {
  const { width: W } = useWindowDimensions();
  const B = 380 * Math.min(1, W / 402), bh = B * 0.5622; // drawn at its biggest, then scaled
  const w = useSharedValue((a.w ?? 200) / 380), y = useSharedValue(a.y ?? 160), dd = useSharedValue(0.4), dy = useSharedValue(203), dOp = useSharedValue(0), op = useSharedValue(a.w ? 1 : 0);
  const off = useSharedValue(0); // how much of the cover is off, left to right
  const sweep = useSharedValue(0); // how much of the new colour is on
  const line = useSharedValue(0);
  const img = imgOf(d);
  useEffect(() => {
    const n = a, show = !!n.w;
    op.value = withTiming(show ? 1 : 0, { duration: show ? 320 : 180 });
    if (n.w) { w.value = withTiming(n.w / 380, MOVE); y.value = withTiming(n.y!, MOVE); }
    if (n.d) { dy.value = withTiming(n.dy!, MOVE); dd.value = withTiming(n.d / 320, MOVE); }
    dOp.value = withTiming(n.d && show && img ? 1 : 0, { duration: 300 });
    if (step === "looking") { off.value = 0; line.value = withTiming(1, { duration: 200 }); off.value = withDelay(500, withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.cubic) }, (ok) => { if (ok) line.value = withTiming(0, { duration: 200 }); })); }
    else { line.value = 0; if (show) off.value = withTiming(covered ? 0 : 1, { duration: 520, easing: Easing.inOut(Easing.cubic) }); }
  }, [step, covered, a.y]);
  useEffect(() => {
    if (step !== "painting") { sweep.value = 0; return; }
    sweep.value = 0; sweep.value = withDelay(450, withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.cubic) }));
    const t = setTimeout(onPainted, 3300);
    return () => clearTimeout(t);
  }, [step]);
  const box = useAnimatedStyle(() => ({ opacity: op.value, transform: [{ translateY: interpolate(pin.value, [0, 1], [y.value * k + top, pinY]) - bh / 2 }, { scale: interpolate(pin.value, [0, 1], [w.value * k, 113 / 380]) }] }));
  const disc = useAnimatedStyle(() => ({ opacity: dOp.value, transform: [{ translateY: dy.value * k + top - 160 }, { scale: dd.value * k }] }));
  // the two pictures share one box; each is clipped at the line and keeps its place inside its clip
  const over = (B * (COVER - 1)) / 2; // how far the cover reaches past the car, each side
  const edge = useDerivedValue(() => off.value * (B + over * 2) - over); // where the line stands
  const carClip = useAnimatedStyle(() => ({ width: Math.max(0, edge.value) + (off.value === 1 ? over : 0) }));
  const covClip = useAnimatedStyle(() => ({ left: edge.value, width: Math.max(0, B + over - edge.value) }));
  const covIn = useAnimatedStyle(() => ({ left: -over - edge.value }));
  const bar = useAnimatedStyle(() => ({ opacity: line.value, transform: [{ translateX: edge.value - 2 }] }));
  // the disc comes out with the car, so it's cut at the same line
  const discClip = useAnimatedStyle(() => ({ width: off.value === 1 ? W : Math.max(0, W / 2 + (edge.value - B / 2) * w.value * k) }));
  const newClip = useAnimatedStyle(() => ({ width: sweep.value * B }));
  const brush = useAnimatedStyle(() => ({ opacity: sweep.value > 0.002 && sweep.value < 0.998 ? 1 : 0, transform: [{ translateX: sweep.value * B - 2 }] }));
  const painting = step === "painting", ch = B * (img === "highlander" ? 0.56 : 0.4425), inBox = { position: "absolute" as const, left: 0, top: (bh - ch) / 2 + (img === "taycan" ? 4 : 0), width: B };
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[{ position: "absolute", left: 0, top: 0, bottom: 0, overflow: "hidden" }, discClip]}><Animated.View style={[{ position: "absolute", left: W / 2 - 160, width: 320, height: 320, borderRadius: 160, backgroundColor: C.lime }, disc]} /></Animated.View>
      <Animated.View style={[{ position: "absolute", alignSelf: "center", width: B, height: bh }, box]}>
        <Animated.View style={[{ position: "absolute", top: -20, height: bh + 40, overflow: "hidden" }, covClip]}><Animated.View style={[{ position: "absolute", top: 20 - (bh * (COVER - 1)) / 2 + 3, width: B * COVER }, covIn]}><CarPic img="cover" w={B * COVER} /></Animated.View></Animated.View>
        <Animated.View style={[{ position: "absolute", left: 0, top: 0, height: bh, overflow: "hidden" }, carClip]}>
          <View style={inBox}><CarPic img={img} w={B} hex={painting ? under : paint} /></View>
        </Animated.View>
        {painting && (
          <Animated.View style={[{ position: "absolute", left: 0, top: 0, height: bh, overflow: "hidden" }, newClip]}>
            <View style={inBox}><CarPic img={img} w={B} />{isPainted(img, paint) && <Paint hex={paint} w={B} />}</View>
          </Animated.View>
        )}
        <Animated.View style={[{ position: "absolute", left: 0, top: -20, width: 4, height: bh + 40, borderRadius: 2, backgroundColor: C.lime }, bar]} />
        <Animated.View style={[{ position: "absolute", left: 0, top: -4, width: 4, height: bh + 8, borderRadius: 2, backgroundColor: C.ink }, brush]} />
      </Animated.View>
    </View>
  );
}

// ── pieces ──
// what the car says: two lines, one of them quieter
function Say({ a, b, grey = "b", center }: { a: string; b?: string; grey?: "a" | "b"; center?: boolean }) {
  const narrow = useWindowDimensions().width < 390, s = center && narrow ? 26 : 28;
  return <T s={s} m lh={32} center={center} style={{ letterSpacing: -0.56 }}><T s={s} m lh={32} c={grey === "a" ? C.grey : C.ink} style={{ letterSpacing: -0.56 }}>{a}{b ? "\n" : ""}</T>{b && <T s={s} m lh={32} c={grey === "b" ? C.grey : C.ink} style={{ letterSpacing: -0.56 }}>{b}</T>}</T>;
}
const Logos = () => <>{["Porsche", "Tesla", "Toyota"].map((m) => <View key={m} style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: SOFT, alignItems: "center", justifyContent: "center", marginLeft: 4 }}><MakeLogo make={m} size={m === "Tesla" ? 21 : 26} /></View>)}</>;
const Snap = ({ onPress, r = 10 }: { onPress: () => void; r?: number }) => <Press label="Scan" onPress={onPress}><View style={{ width: 44, height: 44, borderRadius: r, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n="scan" size={22} color="#FFF" /></View></Press>;

// the first screen: big words, and the front half of a car that drives off when you start (1978:8066)
const Welcome = ({ low }: { low: boolean }) => <View style={{ marginLeft: -4 }}><T s={low ? 60 : 76} m lh={low ? 56 : 70} style={{ letterSpacing: low ? -3 : -3.8 }}>{"Your car\nbooks\nitself in."}</T><T lh={22} c={C.grey} style={{ marginTop: low ? 10 : 16, marginLeft: 4 }}>{"Service, insurance, registration.\nYou just approve."}</T></View>;
function Front({ bottom, low }: { bottom: number; low: boolean }) {
  const { width: W } = useWindowDimensions();
  const h = (low ? 168 : 238) * Math.max(1, W / 402), x = useSharedValue(W);
  useEffect(() => { x.value = withTiming(0, { duration: 900, easing: Easing.bezier(0.16, 1, 0.3, 1) }); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View exiting={FadeOut.duration(300)} pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: C.surface, overflow: "hidden" }]}>
      <Animated.View exiting={SlideOutLeft.duration(300)} style={{ position: "absolute", left: 30, bottom }}><Animated.View style={st}><Image source={require("../assets/img/car-side.webp")} style={{ width: h * 3.3243, height: h }} contentFit="contain" /></Animated.View></Animated.View>
    </Animated.View>
  );
}

const an = (make: string) => `${/^[AEIO]/.test(make) ? "an" : "a"} ${make}`;
const CLEAR = "rgba(238,238,238,0)"; // BG, see-through

/* Every brand on one page (2056:11143). As you scroll, the covered car shrinks into the header and the search field stops
   under it (2056:11457). The car is the one Hero draws, on top of this page; `pin` tells it how far along it is */
/* The page behind the brand, model and trim steps: the list scrolls, the car shrinks into the header and the search field
   stops under it. `offer` is the big app option over the list (2067:11149); it goes as you scroll and
   comes back when you scroll up. `app` is the small button at the top right, only on the trim step. With an offer the button at the bottom only shows once it's gone, so it never reads as two things to do */
function Pinned({ textAt, travel: base, offer, app, mark, pin, live, step, a, b, hint, onSearch, under, foot, show, children }: { textAt: number; travel: number; offer?: ReactNode; app?: ReactNode; mark?: string; pin: SharedValue<number>; live: SharedValue<Step>; step: Step; a: string; b: string; hint: string; onSearch: () => void; under?: ReactNode; foot?: ReactNode; show?: number; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height: H } = useWindowDimensions();
  const extra = offer ? 134 : 0, travel = base + extra;
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { y.value = e.contentOffset.y; if (live.value === step) pin.value = clamp(y.value / travel, 0, 1); });
  const gone = travel * (step === "brand" ? 0.81 : 0.5);
  const head = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, gone], [1, 0], "clamp"), pointerEvents: y.value < gone * 0.6 ? "auto" : "none" }));
  const late = useAnimatedStyle(() => { const o = extra ? interpolate(y.value, [travel * 0.6, travel * 0.95], [0, 1], "clamp") : 1; return { opacity: o, pointerEvents: o > 0.5 ? "box-none" : "none" }; });
  const field = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.min(y.value, travel) }] }));
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [travel - 30, travel], [0, 1], "clamp") }));
  const more = under ? 52 : 0, cover = insets.top + 182 + more, end = Math.max(16, insets.bottom + 8);
  // `show` is the row with the tick. Picking a model shrinks the car, so its name and year show under it; coming back from a search also brings the tick into view
  const list = useRef<any>(null), opened = useRef(false);
  useEffect(() => {
    const first = !opened.current; opened.current = true;
    if (show === undefined || (step === "trim" && !first)) return;
    const hidden = textAt + 164 + extra + more + show * 80 + 70 - (H - end - 76), to = step === "model" || hidden > 0 ? Math.max(travel, first ? hidden : 0) : 0;
    const id = setTimeout(() => { if (y.value < to) list.current?.scrollTo({ y: to, animated: true }); }, first ? 380 : 60);
    return () => clearTimeout(id);
  }, [show, mark]);
  return (
    <Animated.View entering={FadeIn.delay(90).duration(280)} exiting={FadeOut.duration(110)} style={StyleSheet.absoluteFill}>
      <Animated.ScrollView ref={list} onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ minHeight: H + travel, paddingTop: textAt, paddingHorizontal: 20, paddingBottom: end + 72 }}>
        <Animated.View style={[{ height: 164 + extra + more }, head]}><Say a={a} b={b} />{offer && <View style={{ position: "absolute", left: 0, right: 0, top: 92 }}>{offer}</View>}</Animated.View>
        {children}
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: cover }, fade]}><LinearGradient colors={[BG, BG, CLEAR]} locations={[0, 0.88, 1]} style={StyleSheet.absoluteFill} /></Animated.View>
      <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: 20, right: 20, top: textAt + 92 + extra }, field]}>
        <Press label={hint} scale={0.99} onPress={onSearch}><View style={[u.row, { height: 52, borderRadius: 16, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 16, gap: 10 }]}><G n="search" size={20} /><T lh={22} c={C.grey}>{hint}</T></View></Press>
        {under}
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, height: end + 92, justifyContent: "flex-end", paddingHorizontal: 20, paddingBottom: end }, late]}>
        <LinearGradient pointerEvents="none" colors={[CLEAR, BG]} locations={[0, 0.45]} style={StyleSheet.absoluteFill} />
        {foot}
      </Animated.View>
      <Animated.View style={[{ position: "absolute", right: 16, top: insets.top + 8 }, late]}>{app && <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)}>{app}</Animated.View>}</Animated.View>
    </Animated.View>
  );
}
const short = (make: string) => make.replace("-Benz", ""); // the full name won’t fit a small phone
// a dark logo would vanish on the black button, so all but the Porsche crest sit on white
const OnBlack = ({ make, d }: { make: string; d: number }) => (make === "Porsche" ? <MakeLogo make="Porsche" size={d} /> : <View style={{ width: d, height: d, borderRadius: d / 2, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" }}><MakeLogo make={make} size={Math.round(d * 0.7)} /></View>);
function Offer({ make, onPress }: { make: string; onPress: () => void }) {
  const rule = <View style={{ flex: 1, height: 1, backgroundColor: "#D5D5D5" }} />;
  return (
    <>
      <Press scale={0.98} label={`Connect my ${make} app`} onPress={onPress}><View style={[u.row, { height: 68, borderRadius: 20, borderCurve: "continuous", backgroundColor: C.ink, paddingHorizontal: 16, gap: 12 }]}><OnBlack make={make} d={32} /><View style={{ flex: 1 }}><T s={short(make).length > 9 ? 16 : 18} m lh={24} c="#FFF">{`Connect my ${short(make)} app`}</T></View><G n="next" size={16} color="#FFF" /></View></Press>
      <View style={[u.row, { height: 18, marginTop: 24, gap: 12 }]}>{rule}<T s={14} lh={18} c={C.grey}>or pick from the list</T>{rule}</View>
    </>
  );
}
const UseApp = ({ make, onPress }: { make: string; onPress: () => void }) => <Press label={`Use my ${make} app`} onPress={onPress}><View style={[u.row, { height: 44, borderRadius: 22, backgroundColor: C.ink, paddingLeft: 12, paddingRight: 16, gap: 6 }]}><OnBlack make={make} d={20} /><T s={14} lh={18} c="#FFF">Use app</T></View></Press>;
const NotYet = ({ label }: { label: string }) => <View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: true }} style={[s.wide, { backgroundColor: "#D5D5D5" }]}><T m lh={22} c={C.grey}>{label}</T></View>;
function Brands({ onPick }: { onPick: (m: string) => void }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {ALL.map((m) => (
        <Press key={m} label={m} scale={0.97} outer={{ width: "48%", flexGrow: 1 }} onPress={() => onPick(m)}>
          <View style={{ height: 96, borderRadius: 20, borderCurve: "continuous", backgroundColor: C.surface, alignItems: "center" }}><View style={{ height: 60, paddingTop: 8, justifyContent: "center" }}><MakeLogo make={m} size={m === "Toyota" ? 56 : m === "Ford" ? 50 : 58} h={m === "Toyota" ? 56 : m === "Ford" ? 50 : 34} /></View><T m lh={22}>{m}</T></View>
        </Press>
      ))}
      {ALL.length % 2 === 1 && <View style={{ width: "48%", flexGrow: 1 }} />}
    </View>
  );
}
const Years = ({ years, year, onPick }: { years: string[]; year: string; onPick: (y: string) => void }) => {
  const row = useRef<any>(null);
  useEffect(() => { row.current?.scrollTo({ x: Math.max(0, years.indexOf(year) - 2) * 68, animated: false }); }, []); // start at the one you picked
  return (
  <ScrollView ref={row} horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20, marginTop: 16, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>
    {years.map((y) => <Press key={y} label={y} onPress={() => onPick(y)}><View style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, justifyContent: "center", backgroundColor: y === year ? C.ink : C.surface }}><T s={14} m={y === year} lh={18} c={y === year ? "#FFF" : C.ink}>{y}</T></View></Press>)}
  </ScrollView>
);
};
// a name and what kind it is, two to a row
function Tiles({ rows }: { rows: [string, string, boolean, () => void][] }) {
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {rows.map(([t, kind, on, press]) => (
        <Press key={t + kind} label={kind ? `${t}, ${kind}` : t} scale={0.97} outer={{ width: "48%", flexGrow: 1 }} onPress={press}>
          <View style={[u.between, { height: 70, borderRadius: 20, borderCurve: "continuous", paddingHorizontal: 16, backgroundColor: on ? C.lime : C.surface }]}><View style={{ gap: 3 }}><T m lh={22}>{t}</T>{!!kind && <T s={14} lh={18} c={on ? C.ink : C.grey}>{kind}</T>}</View>{on && <G n="check" size={18} />}</View>
        </Press>
      ))}
      {rows.length % 2 === 1 && <View style={{ width: "48%", flexGrow: 1 }} />}
    </View>
  );
}
const Models = ({ make, picked, onPick, onScan }: { make: string; picked: string; onPick: (m: string) => void; onScan: () => void }) => <Tiles rows={[...modelsOf(make).map((m): [string, string, boolean, () => void] => [m, KIND[m] ?? "Car", picked === m, () => onPick(m)]), ["Not sure", "Scan my plate", false, onScan]]} />;
const Trims = ({ year, picked, onPick }: { year: string; picked: string | null; onPick: (t: string) => void }) => <Tiles rows={[...trimsIn(year).map(([t, body]): [string, string, boolean, () => void] => [t, body, picked === trimOf(t, body), () => onPick(trimOf(t, body))]), ["Not sure", "Pick it later", picked === "", () => onPick("")]]} />;
// under the small car. Not real glass: it fades in, and glass can't
function SmallName({ pin, label }: { pin: SharedValue<number>; label: string }) {
  const insets = useSafeAreaInsets();
  const st = useAnimatedStyle(() => ({ opacity: interpolate(pin.value, [0.78, 1], [0, 1], "clamp") }));
  return <Animated.View pointerEvents="none" exiting={FadeOut.duration(110)} style={{ position: "absolute", top: insets.top + 58, alignSelf: "center" }}><Animated.View style={[s.name, st]}><T s={14} m lh={18}>{label}</T></Animated.View></Animated.View>;
}

// type a brand or a model, with the year if you like (2057:11143)
// opened from the model or trim page it only looks there, and shows everything before you type
function Find({ q, setQ, make: only, model: one, year: was, onBrand, onModel, onPick }: { q: string; setQ: (q: string) => void; make?: string; model?: string; year: string; onBrand: (m: string, year?: string) => void; onModel: (m: string, make: string, year?: string) => void; onPick: (p: Hit) => void }) {
  const insets = useSafeAreaInsets();
  const input = useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 120); return () => clearTimeout(t); }, []);
  const { typed, words, brands, cars, models, off } = look(q, only, one, one && was);
  const pic = (model: string) => <CarPic key="c" img={model === "Taycan" ? "taycan" : model === "Highlander" ? "highlander" : "cover"} w={model === "Taycan" ? 92 : 76} />;
  const eg = models[0] && (yearsOf(models[0].model).includes("2024") ? "2024" : yearsOf(models[0].model)[0]);
  const rows: [string, string, ReactNode, () => void][] = [
    ...brands.map((m): [string, string, ReactNode, () => void] => [m, "Pick my model next", <MakeLogo key="l" make={m} size={52} h={32} />, () => onBrand(m, typed)]),
    ...models.map(({ make, model }): [string, string, ReactNode, () => void] => [model, soldIn(model), pic(model), () => onModel(model, make, off ? "" : undefined)]),
    ...cars.map(({ make, model, trim, year }): [string, string, ReactNode, () => void] => [`${model} ${trim === "Base" ? "" : badge(trim)}`.trim(), `${year} ${/Turismo/.test(trim) ? trim.slice(badge(trim).length + 1) : make}`, pic(model), () => onPick({ make, model, trim, year })]),
  ];
  return (
    <Animated.View entering={FadeIn.delay(90).duration(240)} exiting={FadeOut.duration(110)} style={StyleSheet.absoluteFill}>
      <View style={{ position: "absolute", top: insets.top + 8, left: 72, right: 16, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: C.ink, backgroundColor: C.surface, paddingHorizontal: 16.5 }}>
        <TextInput ref={input} value={q} onChangeText={setQ} autoCorrect={false} accessibilityLabel={one ? `Search ${one}s` : only ? `Search ${only} models` : "Search brands and models"} placeholder={one ? "4S, or Turbo" : only ? `${modelsOf(only)[0]}, or ${modelsOf(only)[1]}` : "Porsche, or 2024 Taycan"} placeholderTextColor={C.grey} selectionColor={C.ink} returnKeyType="search" clearButtonMode="while-editing" style={{ ...F.medium, flex: 1, fontSize: 16, padding: 0, color: C.ink }} />
      </View>
      <ScrollView style={{ marginTop: insets.top + 60 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 24 }} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}>
        {rows.length ? (<>
          <View style={{ borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 14, paddingVertical: 6 }}>
            {rows.map(([t, sub, pic, on], i) => <Press key={t + sub} label={`${t}, ${sub}`} scale={0.98} onPress={on}><View style={[u.row, { height: 70 + (i ? 1 : 0), gap: 14, borderTopWidth: i ? 1 : 0, borderColor: "#E6E6E6" }]}><View style={{ width: 92, height: 52, alignItems: "center", justifyContent: "center" }}>{pic}</View><View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View><G n="next" size={16} /></View></Press>)}
          </View>
{models.length > 0 && <T s={14} lh={18} c={C.grey} center style={{ marginTop: 16 }}>{off ? `I wasn’t sold in ${typed}. Pick me, then my year.` : `Know my year? Type it too, like ${eg} ${models[0].model}.`}</T>}
        </>) : <T lh={22} c={C.grey} center style={{ marginTop: 40 }}>{words.length ? "I don’t know that one yet. Check the spelling?" : "Now add my brand or model."}</T>}
      </ScrollView>
    </Animated.View>
  );
}

function AddStart({ rental, card }: { rental: boolean; card: ReactNode }) {
  return (
    <>
      <T s={36} m lh={40} center style={{ letterSpacing: -0.7 }}>{rental ? "Which car are\nyou renting?" : "Which car are\nwe adding?"}</T>
      <T lh={22} c={C.grey} center style={{ marginTop: 12, marginBottom: 29 }}>{"You can switch between your\ncars anytime."}</T>
      {card}
    </>
  );
}
function WhichCar({ onType, onScan, onApps }: { onType: () => void; onScan: () => void; onApps: () => void }) {
  return (
    <View style={{ height: 172, borderRadius: 24, backgroundColor: C.surface, padding: 16, paddingBottom: 0 }}>
      <Press label="Plate, VIN or model" scale={0.98} onPress={onType}><View style={[u.between, { height: 60, borderRadius: 14, backgroundColor: SOFT, paddingLeft: 16, paddingRight: 8 }]}><T lh={22} c={C.grey}>Plate, VIN or model</T><Snap onPress={onScan} /></View></Press>
      <Press label="Use my brand’s app" scale={0.98} onPress={onApps}><View style={[u.row, { height: 96, marginVertical: -8 }]}><T m lh={22} style={{ flex: 1 }}>Use my brand’s app</T><Logos /><View style={{ marginLeft: 12 }}><G n="next" size={16} /></View></View></Press>
    </View>
  );
}

// what it would take off your hands, before you sign up (1737:7724)
type Row3 = [GlyphName, string, string][];
function due(miles: number | null): Row3 {
  const next = (Math.floor((miles ?? 18000) / 10000) + 1) * 10000;
  return [["rotate", "Tire rotation", miles == null ? "Tell me my miles" : "Due in about 1,200 mi"], ["service", `${num(next)}-mile service`, miles == null ? "Tell me my miles" : `Due in about ${num(next - miles)} mi`], ["document", "Registration renewal", "Tell me when it expires"]];
}
function Coming({ rows, low }: { rows: Row3; low: boolean }) {
  return (
    <View style={{ marginTop: low ? 20 : 28, borderRadius: 24, backgroundColor: C.surface, paddingHorizontal: 20, paddingVertical: low ? 4 : 8 }}>
      {rows.map(([icon, t, sub], i) => <View key={icon} style={[u.row, { height: (low ? 46 : 68) + (i ? 1 : 0), gap: 12, borderTopWidth: i ? 1 : 0, borderColor: "#E8E8E8" }]}><View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: SOFT, alignItems: "center", justifyContent: "center" }}><G n={icon} size={18} /></View><View style={{ flex: 1, gap: low ? 0 : 4 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{sub}</T></View></View>)}
    </View>
  );
}

// what you're typing: a plate, a VIN or a model
function kindOf(q: string): "" | "plate" | "vin" | "model" {
  const t = q.trim(), bare = t.replace(/[\s-]/g, "");
  if (bare.length < 2) return "";
  if (!/\s/.test(t) && bare.length > 8 && /\d/.test(t)) return "vin";
  const f = look(t);
  if (/^(19|20)\d\d\b/.test(t) || (bare.length > 2 && f.words.length && f.cars.length + f.models.length)) return "model";
  return /\d/.test(t) && /[a-z]/i.test(t) && bare.length >= 4 ? "plate" : "";
}
const STATES = ["Virginia", "Maryland", "DC", "Florida"];
function Type({ q, setQ, d, set, onScan, onApps, onFind, onModel, onPick }: { q: string; setQ: (q: string) => void; d: Draft; set: (p: Partial<Draft>) => void; onScan: () => void; onApps: () => void; onFind: (p: Partial<Draft>) => void; onModel: (m: string, make: string, year?: string) => void; onPick: (p: Hit) => void }) {
  const kind = kindOf(q), plate = kind === "plate", vin = q.trim().toUpperCase(), full = vin.length >= 17, hits = look(q);
  const input = useRef<any>(null);
  const [pick, setPick] = useState(false);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 420); return () => clearTimeout(t); }, []);
  const [a, b, grey] = kind === "plate" ? ["Looks like a plate.", undefined, "b"] : kind === "model" ? ["That’s a model.", "Which one is yours?", "a"]
    : kind === "vin" ? (!full ? ["That’s a VIN.", `${17 - vin.length} more to go.`, "b"] : vin.endsWith("4821") ? ["That’s a VIN.", "Is this your car?", "a"] : ["We can’t find that VIN.", "Check it for a typo?", "b"]) : ["Which car is yours?", "Plate, VIN or model.", "b"];
  return (
    <>
      <Say a={a!} b={b} grey={grey as "a"} />
      {/* one field all along, so the keyboard never drops; a plate just makes it bigger */}
      <View style={[{ marginTop: 20, borderWidth: 1.5, borderColor: C.ink, backgroundColor: C.surface }, plate ? { borderWidth: 3, borderRadius: 24, height: 168, alignItems: "center", justifyContent: "center", gap: 12 } : { borderRadius: 16, height: 64, flexDirection: "row", alignItems: "center", paddingLeft: 14, paddingRight: 8 }]}>
        <View style={plate ? null : { width: 0, height: 0, overflow: "hidden" }}><Press label="State" onPress={() => { const i = STATES.indexOf(d.state); set({ state: STATES[(i + 1) % STATES.length] }); setPick(true); }}><View style={[u.row, { height: 44, borderRadius: 14, backgroundColor: SOFT, paddingHorizontal: 18, gap: 8 }]}><T m lh={22}>{d.state}</T><G n="open" size={16} /></View></Press></View>
        <View style={plate ? { alignSelf: "stretch" } : { flex: 1 }}>
          {!plate && kind !== "" && <T s={14} lh={18} c={C.grey}>{kind === "vin" ? "VIN" : "Model"}</T>}
          <TextInput ref={input} value={q} onChangeText={setQ} accessibilityLabel="Plate, VIN or model" autoCorrect={false} autoCapitalize={kind === "model" ? "none" : "characters"} placeholder="TYC 4821 or 2024 Taycan" placeholderTextColor={C.grey} returnKeyType="done"
            style={plate ? { ...F.medium, fontSize: 36, height: 48, color: C.ink, textAlign: "center", padding: 0 } : { ...(kind ? F.medium : F.regular), fontSize: 16, height: kind ? 26 : 44, color: C.ink, padding: 0 }} />
        </View>
        {!plate && <Snap r={12} onPress={onScan} />}
      </View>
      {kind === "" && <><T s={14} lh={18} c={C.grey} style={{ marginTop: 11, marginBottom: 18 }}>Or tap the scan button to scan your car, plate or a paper.</T><Press label="Use my brand’s app" scale={0.98} onPress={onApps}><View style={[u.row, { height: 64, borderRadius: 14, backgroundColor: C.surface, paddingHorizontal: 16 }]}><T m lh={22} style={{ flex: 1 }}>Use my brand’s app</T><Logos /><View style={{ marginLeft: 12 }}><G n="next" size={16} /></View></View></Press></>}
      {plate && <T s={14} lh={18} c={C.grey} center style={{ marginTop: 15 }}>{pick ? "Tap the state again for the next one." : "Wrong state or plate number? Tap to change it."}</T>}
      {kind === "model" && (hits.cars.length ? <List rows={hits.cars.slice(0, 4).map((h, i) => [[h.year, h.make, h.model, h.trim === "Base" ? "" : h.trim].filter(Boolean).join(" "), () => onPick(h), i === 0])} />
        : hits.models.length ? <List rows={hits.models.slice(0, 4).map((h, i) => [`${h.make} ${h.model}`, () => onModel(h.model, h.make, ""), i === 0, soldIn(h.model)])} />
        : <T lh={22} c={C.grey} style={{ marginTop: 16 }}>{hits.words.length ? "We don’t know that one yet. Try the make, like Porsche or Toyota." : "Now add the brand or model, like Taycan."}</T>)}
      {kind === "vin" && full && (vin.endsWith("4821") ? <List rows={[["2024 Porsche Taycan 4S", () => onFind({ ...EMPTY, vin, miles: 18000 }), true, "VIN ends in 4821"]]} /> : <List rows={[["Scan it instead", onScan, true], ["Type my model", () => setQ("")]]} />)}
    </>
  );
}
function List({ rows }: { rows: [string, () => void, boolean?, string?][] }) {
  return (
    <Animated.View entering={FadeInDown.duration(240).withInitialValues({ transform: [{ translateY: 10 }] })} style={{ marginTop: 16, borderRadius: 24, backgroundColor: C.surface, padding: 6 }}>
      {rows.map(([t, on, first, sub]) => <Press key={t} scale={0.98} label={t} onPress={on}><View style={[u.between, { height: 62, borderRadius: 18, paddingHorizontal: 16, backgroundColor: first ? SOFT : C.surface }]}><View><T m lh={22}>{t}</T>{sub && <T s={14} lh={18} c={C.grey}>{sub}</T>}</View><G n="next" size={16} /></View></Press>)}
    </Animated.View>
  );
}

function Looking({ d, onDone }: { d: Draft; onDone: () => void }) {
  const [n, setN] = useState(0);
  const end = useRef(onDone); end.current = onDone;
  useEffect(() => { const ok = known(d) || !(d.plate || d.vin), t = (ok ? [900, 1900, 3100] : []).map((ms, i) => setTimeout(() => setN(i + 1), ms)); const e = setTimeout(() => end.current(), ok ? 3700 : 1800); return () => { t.forEach(clearTimeout); clearTimeout(e); }; }, []);
  const bare = !d.app && !d.plate && !d.vin, id = d.plate ? `Found my plate, ${d.plate}` : `Read my VIN, ends in ${d.vin.slice(-4)}`;
  const rows = bare ? [`I’m ${an(d.make)}`, `Found my model, ${[d.model, badge(d.trim)].filter(Boolean).join(" ")}`, "Taking my cover off"] : [d.app ? `I’m ${an(d.make)}` : id, "Matched my model and color", "Checking what I need"];
  return (
    <>
      <Say a="Finding out who I am." b={bare ? "Then you check it’s me." : "Then what I need."} />
      <View style={{ marginTop: 20, borderRadius: 24, backgroundColor: C.surface, padding: 20, paddingVertical: 24, gap: 12 }}>
        {rows.map((t, i) => <View key={t} style={[u.row, { gap: 16 }]}><View style={[s.disc, { backgroundColor: i < n ? C.ink : SOFT }]}>{i < n ? <Animated.View entering={ZoomIn.duration(220)}><G n="check" size={20} color={C.lime} /></Animated.View> : i === n ? <Spin /> : null}</View><T m lh={22} c={i < n ? C.ink : C.grey}>{i < n ? t : t.replace(/^Found/, "Finding").replace(/^Read /, "Reading ")}</T></View>)}
      </View>
    </>
  );
}
function Spin() {
  const r = useSharedValue(0);
  useEffect(() => { r.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return <Animated.View style={st}><Svg width={22} height={22}><Circle cx={11} cy={11} r={9.5} stroke={C.ink} strokeWidth={2.4} fill="none" strokeDasharray="42 60" strokeLinecap="round" /></Svg></Animated.View>;
}

// ── is this me? ──
function IsMe({ d, low, set, onEdit, onMiles, onColor }: { d: Draft; low: boolean; set: (p: Partial<Draft>) => void; onEdit: (w: "trim" | "plate" | "vin") => void; onMiles: () => void; onColor: () => void }) {
  const own = !SWATCHES.some((c) => c[1] === d.hex);
  const cells: [string, string, () => void][] = [["Trim", badge(d.trim), () => onEdit("trim")], ["Miles", d.miles == null ? "" : d.app ? num(d.miles) : `About ${num(d.miles)}`, onMiles], ["Plate", d.plate, () => onEdit("plate")], ["VIN", d.vin && `Ends in ${d.vin.slice(-4)}`, () => onEdit("vin")]];
  return (
    <>
      <Say a={`I’m a ${[d.year, d.model, d.trim].filter(Boolean).join(" ")}.`} b="Is that right?" grey="a" />
      <View style={{ marginTop: low ? 14 : 20, borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, padding: low ? 16 : 20 }}>
        <View style={u.between}><T m lh={22}>My color</T><T s={14} lh={18} c={C.grey}>{d.color}</T></View>
        <View style={[u.between, { marginTop: low ? 10 : 14, marginBottom: low ? 14 : 24 }]}>
          {SWATCHES.map(([n, hex, show]) => <Press key={n} label={n} onPress={() => set({ hex, color: n })}><Dot hex={show ?? hex} on={d.hex === hex} /></Press>)}
          <Press label="Another color" onPress={onColor}>{own ? <Dot hex={d.hex} on /> : <Wheel />}</Press>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {cells.map(([t, v, on]) => <Press key={t} label={`${t}: ${v || "Add"}`} outer={{ width: "48%", flexGrow: 1 }} scale={0.97} onPress={on}><View style={[u.between, { height: low ? 56 : 64, borderRadius: 16, backgroundColor: SOFT, paddingLeft: 14, paddingRight: 14 }]}><View style={{ gap: 1, flex: 1 }}><T s={14} lh={18} c={C.grey}>{t}</T><T m lh={22} numberOfLines={1}>{v || "Add"}</T></View><G n={v ? "next" : "add"} size={16} /></View></Press>)}
        </View>
      </View>
    </>
  );
}
const Dot = ({ hex, on }: { hex: string; on?: boolean }) => <View style={{ width: 42, height: 42, borderRadius: 21, borderWidth: on ? 3 : 0, borderColor: C.ink, padding: on ? 2 : 0 }}><View style={{ flex: 1, borderRadius: 21, backgroundColor: hex, borderWidth: 1, borderColor: "rgba(0,0,0,0.1)" }} /></View>;
function Wheel() {
  return (
    <View style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center" }}>
      <Svg width={42} height={42} style={StyleSheet.absoluteFill}>{Array.from({ length: 24 }, (_, i) => { const p = (v: number) => { const r = ((v * 15 - 90) * Math.PI) / 180; return `${21 + 18.5 * Math.cos(r)} ${21 + 18.5 * Math.sin(r)}`; }; return <Path key={i} d={`M${p(i)} A18.5 18.5 0 0 1 ${p(i + 1.1)}`} stroke={hsl(i / 24, 0.85, 0.55)} strokeWidth={5} fill="none" />; })}</Svg>
      <G n="add" size={16} />
    </View>
  );
}
function EditOne({ what, d, onDone }: { what: "trim" | "plate" | "vin" | null; d: Draft; onDone: (p: Partial<Draft>) => void }) {
  const [v, setV] = useState(what === "plate" ? d.plate : what === "vin" ? d.vin : "");
  if (what === "trim") return <><Say a="Which trim am I?" b="It’s on the back of the car." /><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 24 }}>{(d.model === "Taycan" ? ["Taycan", "4S", "GTS", "Turbo", "Turbo S", "Not sure"] : ["Base", "Sport", "Limited", "Not sure"]).map((t) => { const val = /Taycan|Base|Not sure/.test(t) ? "" : t, on = t !== "Not sure" && val === d.trim; return <Press key={t} label={t} outer={{ width: "31%", flexGrow: 1 }} onPress={() => onDone({ trim: val })}><View style={{ height: 56, borderRadius: 14, backgroundColor: on ? C.ink : SOFT, alignItems: "center", justifyContent: "center" }}><T m lh={22} c={on ? "#FFF" : C.ink}>{t}</T></View></Press>; })}</View></>;
  const plate = what === "plate";
  return <><Say a={plate ? "What’s my plate?" : "What’s my VIN?"} b={plate ? "Letters and numbers." : "It’s by the windshield."} /><View style={{ marginVertical: 24 }}><Field soft label={plate ? "Plate" : "VIN"} value={v} onChange={(t) => setV(t.toUpperCase())} autoFocus hint={plate ? "TYC 4821" : "17 characters"} /></View><Button tone="main" h={48} label="Save" onPress={() => onDone(plate ? { plate: v.trim() } : { vin: v.trim() })} /></>;
}

// ── colour ──
function hsl(h: number, sat: number, l: number) {
  const f = (n: number) => { const k = (n + h * 12) % 12, a = sat * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}
function toHsl(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn, l = (mx + mn) / 2;
  const h = !c ? 0 : mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return { h: h / 6, s: !c ? 0 : c / (1 - Math.abs(2 * l - 1)), l };
}
export function nameOf(hex: string) {
  const { h, s: sat, l } = toHsl(hex);
  const hue = sat < 0.12 ? (l > 0.85 ? "white" : l < 0.16 ? "black" : "grey") : ([[0.04, "red"], [0.11, "orange"], [0.18, l < 0.6 && sat < 0.6 ? "gold" : "yellow"], [0.45, "green"], [0.52, "teal"], [0.7, "blue"], [0.82, "purple"], [0.95, "pink"], [1.1, "red"]] as [number, string][]).find(([to]) => h < to)![1];
  const full = hue === "white" || hue === "black" ? hue : `${l < 0.34 ? "Deep " : l > 0.68 ? "Light " : ""}${hue}`;
  return { hue, full: full[0].toUpperCase() + full.slice(1) };
}
const HUES = Array.from({ length: 13 }, (_, i) => hsl(i / 12, 0.75, 0.55)) as unknown as [string, string, ...string[]];
const toL = (v: number) => 0.92 - v * 0.8; // the shade bar runs light to dark
function Colour({ hex, setHex, finish, setFinish, onCode }: { hex: string; setHex: (h: string) => void; finish: number; setFinish: (i: number) => void; onCode: () => void }) {
  const [c, setC] = useState(() => toHsl(hex)); // held apart from the hex, so the hue survives white and black
  const move = (p: Partial<typeof c>) => { const n = { ...c, ...p }; if (n.s < 0.15) n.s = 0.6; setC(n); setHex(hsl(n.h, n.s, n.l)); };
  return (
    <>
      <Say a="What color am I?" b="Paint or wrap, any color." />
      <View style={{ marginTop: 20, borderRadius: 24, backgroundColor: C.surface, padding: 20, paddingTop: 10, gap: 14 }}>
        <View style={u.between}><T m lh={22}>{nameOf(hex).full}</T><Press label="Type the color code" onPress={onCode}><View style={[u.row, { height: 40, borderRadius: 10, backgroundColor: SOFT, paddingHorizontal: 12, gap: 6, marginRight: -8 }]}><T lh={22}>{hex}</T><G n="edit" size={14} /></View></Press></View>
        <View style={[u.between, { marginTop: -8 }]}>{MORE.map((h) => <Press key={h} label={nameOf(h).full} onPress={() => { setC(toHsl(h)); setHex(h); }}><Dot hex={h} on={hex === h} /></Press>)}</View>
        <Slider h={32} v={c.h} onChange={(h) => move({ h })} thumb={hsl(c.h, 0.6, 0.5)} track={<LinearGradient colors={HUES} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 24, borderRadius: 12 }} />} />
        <Slider h={32} v={Math.min(1, Math.max(0, (0.92 - c.l) / 0.8))} onChange={(v) => move({ l: toL(v) })} thumb={hex} track={<LinearGradient colors={[hsl(c.h, 0.6, 0.92), hsl(c.h, 0.6, 0.5), hsl(c.h, 0.6, 0.12)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 24, borderRadius: 12 }} />} />
        <View style={{ flexDirection: "row", gap: 8 }}>{["Gloss", "Satin", "Matte"].map((t, i) => <Press key={t} label={t} outer={{ flex: 1 }} onPress={() => setFinish(i)}><View style={{ height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: finish === i ? C.ink : SOFT }}><T m lh={22} c={finish === i ? "#FFF" : C.ink}>{t}</T></View></Press>)}</View>
      </View>
    </>
  );
}
function Code({ hex, setHex }: { hex: string; setHex: (h: string) => void }) {
  const [v, setV] = useState(hex);
  const type = (t: string) => { const c = "#" + t.replace(/[^0-9a-f]/gi, "").slice(0, 6).toUpperCase(); setV(c); if (c.length === 7) setHex(c); };
  return <><Say a="Got the exact color?" b="Type its code." grey="a" /><View style={{ marginTop: 20 }}><Field on label="Color code" value={v} onChange={type} autoFocus hint="#1E7A55" end={<View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: hex, borderWidth: 1, borderColor: "rgba(0,0,0,0.1)" }} />} /></View></>;
}

function Miles({ miles, onChange }: { miles: number; onChange: (m: number) => void }) {
  const [typing, setTyping] = useState(false);
  return (
    <>
      <Say a="What’s on my odometer?" b="A rough number is fine." />
      <View style={{ marginTop: 20, borderRadius: 24, backgroundColor: C.ink, padding: 18, paddingHorizontal: 22, gap: 12 }}>
        <Pressable accessibilityLabel="Type the miles" onPress={() => setTyping(true)} style={{ alignItems: "center" }}><Odometer miles={miles} big /></Pressable>
        <MilesSlider miles={miles} onChange={onChange} />
        <T s={14} lh={18} c="#C8C8C8" center>Slide to adjust, or tap to edit</T>
        {typing && <TextInput autoFocus keyboardType="number-pad" value={String(Math.round(miles))} onChangeText={(t) => onChange(Math.min(999999, Number(t.replace(/\D/g, "")) || 0))} onBlur={() => setTyping(false)} accessibilityLabel="Miles" style={{ position: "absolute", opacity: 0, height: 1, width: 1 }} />}
      </View>
    </>
  );
}

// ── sign up ──
function Field({ label, value, onChange, hint, autoFocus, mail, end, soft, on }: { label: string; value: string; onChange: (v: string) => void; hint: string; autoFocus?: boolean; mail?: boolean; end?: ReactNode; soft?: boolean; on?: boolean }) {
  const [focus, setFocus] = useState(false);
  const input = useRef<any>(null);
  useEffect(() => { if (!autoFocus) return; const t = setTimeout(() => input.current?.focus(), 420); return () => clearTimeout(t); }, []);
  return (
    <Pressable onPress={() => input.current?.focus()} style={[u.row, { height: 64, borderRadius: 16, backgroundColor: soft ? SOFT : C.surface, borderWidth: 2, borderColor: focus || on ? C.ink : soft ? SOFT : C.surface, paddingLeft: 14, paddingRight: 10 }]}>
      <View style={{ flex: 1 }}><T s={14} lh={18} c={C.grey}>{label}</T><TextInput ref={input} value={value} onChangeText={onChange} accessibilityLabel={label} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} placeholder={hint} placeholderTextColor="#B0B0B0" autoCorrect={false} autoCapitalize={mail ? "none" : label === "First name" ? "words" : "characters"} keyboardType={mail ? "email-address" : "default"} style={{ ...F.medium, fontSize: 16, height: 26, padding: 0, color: C.ink }} /></View>{end}
    </Pressable>
  );
}
function Six({ onDone }: { onDone: () => void }) {
  const [v, setV] = useState("");
  const [again, setAgain] = useState(false);
  const input = useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 420); return () => clearTimeout(t); }, []);
  const type = (t: string) => { const c = t.replace(/\D/g, "").slice(0, 6); setV(c); if (c.length === 6) setTimeout(onDone, 350); };
  return (
    <>
      <Say a="Enter the code." b="It’s in your email." />
      <Pressable accessibilityLabel="Code" onPress={() => input.current?.focus()} style={[u.row, { gap: 8, marginTop: 20, marginBottom: 20 }]}>
        {[0, 1, 2, 3, 4, 5].map((i) => <View key={i} style={{ flex: 1, height: 68, borderRadius: 14, backgroundColor: C.surface, borderWidth: 2, borderColor: i === v.length ? C.ink : C.surface, alignItems: "center", justifyContent: "center" }}><T s={28} m lh={32}>{v[i] ?? ""}</T></View>)}
        <TextInput ref={input} value={v} onChangeText={type} keyboardType="number-pad" textContentType="oneTimeCode" accessibilityLabel="6-digit code" style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
      </Pressable>
      <Button tone="white" h={48} label="Send a new code" onPress={() => { setV(""); setAgain(true); }} />
      <T s={14} lh={18} c={C.grey} center style={{ marginTop: 14 }}>{again ? "Sent again. Any 6 digits work here." : "This is a prototype, so any 6 digits work."}</T>
    </>
  );
}

function Apps({ more, onPick }: { more: boolean; onPick: (make: string) => void }) {
  const list = ["Porsche", "Tesla", "Toyota", "Ford", "BMW", ...(more ? Object.keys(MODELS).filter((m) => !["Porsche", "Tesla", "Toyota", "Ford", "BMW"].includes(m)) : [])];
  return (
    <>
      <Say a="Which app is it?" b="You sign in on their page." />
      <View style={{ marginTop: 20, borderRadius: 24, backgroundColor: C.surface, paddingHorizontal: 16, paddingVertical: 6 }}>{list.map((m) => <Press key={m} label={m} scale={0.98} onPress={() => onPick(m)}><View style={[u.row, { height: 64, gap: 14 }]}><View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: SOFT, alignItems: "center", justifyContent: "center" }}><MakeLogo make={m} size={m === "Tesla" ? 26 : 32} /></View><T m lh={22} style={{ flex: 1 }}>{m}</T><G n="next" size={16} /></View></Press>)}</View>
    </>
  );
}

// ── the camera (1737:8771), played with a photo ──
function Scan({ onShot, onType }: { onShot: () => void; onType: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [got, setGot] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGot(true), 1400); return () => clearTimeout(t); }, []);
  const k = Math.max(W / 402, H / 874), ox = (W - 402 * k) / 2, oy = (H - 874 * k) / 2; // where the plate lands in the photo
  const sheet = 48 + 24 + Math.max(20, insets.bottom + 8);
  return (
    <Animated.View entering={FadeIn.duration(240)} exiting={FadeOut.duration(220)} style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }]}>
      <StatusBar style="light" />
      <Image source={require("../assets/img/scan-me.jpg")} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={["rgba(0,0,0,0.82)", "rgba(0,0,0,0.62)", "rgba(0,0,0,0)"]} locations={[0, 0.6, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 320 }} />
      <T s={28} m lh={32} c="#FFF" style={{ position: "absolute", left: 20, top: insets.top + 76, letterSpacing: -0.56 }}>{"Show us your plate,\nVIN or a paper."}</T>
      {got && <Animated.View entering={FadeIn.duration(220)} style={StyleSheet.absoluteFill} pointerEvents="none"><View style={{ position: "absolute", left: 276 * k + ox, top: 398 * k + oy, width: 60 * k, height: 38 * k, borderRadius: 8, borderWidth: 3, borderColor: C.lime }} /><View style={[u.row, { position: "absolute", right: 20, top: 448 * k + oy, height: 38, borderRadius: 12, backgroundColor: C.lime, gap: 6, paddingHorizontal: 12 }]}><G n="check" size={14} /><T m lh={22}>Got your plate</T></View></Animated.View>}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: sheet + 38, alignItems: "center" }}><Press label="Take photo" onPress={onShot}><View style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: "#FFF", alignItems: "center", justifyContent: "center" }}><View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "#FFF" }} /></View></Press></View>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: sheet, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: C.surface, padding: 20, paddingTop: 24 }}><Button h={48} label="Type it instead" onPress={onType} /></View>
    </Animated.View>
  );
}

// a white sheet from the bottom, lifted by the keyboard
function Up({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const lift = useLift(insets.bottom);
  if (!open) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(200)} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(26,26,26,0.35)" }]}><Pressable style={{ flex: 1 }} accessibilityLabel="Close" onPress={onClose} /></Animated.View>
      <Animated.View style={[{ position: "absolute", left: 0, right: 0, bottom: 0 }, lift]}><Animated.View entering={SlideInDown.duration(360).easing(EASE)} exiting={SlideOutDown.duration(200)} style={{ borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: C.surface, padding: 20, paddingTop: 34, paddingBottom: Math.max(20, insets.bottom + 8) }}>{children}</Animated.View></Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  pill: { height: 36, borderRadius: 18, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12 },
  name: { height: 31, borderRadius: 13, paddingHorizontal: 9, justifyContent: "center", backgroundColor: "rgba(255,255,255,0.72)", shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  disc: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  link: { height: 44, justifyContent: "center", paddingHorizontal: 0 },
  wide: { height: 48, borderRadius: 14, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  menu: { position: "absolute", right: 20, width: 250, borderRadius: 32, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.72)", borderWidth: 1, borderColor: "#FFF", padding: 11 },
});
