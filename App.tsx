import * as Haptics from "expo-haptics";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, TextInput } from "react-native";
import { GestureDetector, GestureHandlerRootView, usePanGesture } from "react-native-gesture-handler";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { Buyer } from "./src/Buyer";
import { Shell } from "./src/Shell";
import { GetStarted } from "./src/GetStarted";
import { useDark } from "./src/look";
import { Menu, type Place } from "./src/Menu";
import { StatesSheet } from "./src/States";
import { CarsProvider, useCars } from "./src/store";
import { C, CHAT, HOME, MORE, SPRING, paint, styled } from "./src/theme";

/* The drawer (Figma 879:8394 → 889:18767): the menu sits underneath; Home slides right to reveal it and its
   corners round off like a card. Drag anywhere sideways or tap ☰ to open; drag back, or tap Home's edge, to close.
   The release follows the finger's speed, then springs into place. */

export default function App() {
  // Settings › Appearance, or the iPhone's own look. Painting first means everything under here is drawn in it, with its state kept
  const dark = useDark();
  if (dark === null) return null; // the launch screen stays up until the kept choice is read, so the wrong colours never show
  paint(dark);
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={dark ? "light" : "dark"} />
        <CarsProvider><Drawer /></CarsProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const softTap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);

function Drawer() {
  const cars = useCars();
  const { width } = useWindowDimensions();
  const OPEN = Math.round(width * 0.823); // 331 of 402 in Figma
  const p = useSharedValue(0); // 0 closed → 1 open
  const start = useSharedValue(0);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [states, setStates] = useState(false); // prototype only: jump to the states you can't reach by tapping
  const [ask, setAsk] = useState<{ n: number; to: string }>({ n: 0, to: "live" }); // the menu asks Shell to open Live mode or My car
  const [events, setEvents] = useState(false); // the Events page is over the pages
  const [buyer, setBuyer] = useState(false), [voice, setVoice] = useState(false); // buying a car instead of looking after one
  const buying = useSharedValue(false);
  const toMode = (to: boolean) => { hadKeyboard.current = false; buying.value = to; setBuyer(to); setVoice(false); };
  useEffect(() => { toMode(false); }, [cars.owner.n, cars.introRun, cars.born]); // someone signed in, or out
  const ev = useSharedValue(0); // 1 it covers them → 0 it has slid away
  // the pages sit side by side; x is where we are along them (Home, Chat, Tasks, More), fractional mid-swipe
  const x = useSharedValue(0);
  const startX = useSharedValue(0);
  const mode = useSharedValue(0); // what this drag moves: 0 not decided yet, 1 the menu, 2 the pages, -1 nothing
  const locked = useSharedValue(false); // a sheet is up, so side drags do nothing
  // `now` swaps the page at once, for when something else is covering it
  const toTab = (i: number, now?: boolean) => {
    x.value = now || events ? i : withSpring(i, SPRING);
    setTab(i);
    if (events) { setEvents(false); ev.value = withSpring(0, SPRING); }
  };
  // Get started is back up, so what comes after it begins on Home
  useEffect(() => { if (!cars.introRun) return; const t = setTimeout(() => toTab(HOME, true), 700); return () => clearTimeout(t); }, [cars.introRun]);
  const place = (to: Place) => {
    hadKeyboard.current = false;
    if (to === "home") toTab(HOME);
    else if (to === "ask") toTab(CHAT);
    else if (to === "events") { setEvents(true); ev.value = 1; }
    else if (to === "connectors") cars.push({ k: "connectors" });
    else {
      // the car isn't drawn on Events or More, so My car opens out of Home there
      if (to === "car" && cars.car && (events || tab === MORE)) { toTab(HOME, true); ev.value = 0; }
      setAsk((a) => ({ n: a.n + 1, to }));
    }
    go(0);
  };

  /* The keyboard is iOS's own window, above the app, so it can't slide with Home. It goes down as the menu
     starts opening and, if it was up, comes back in the same composer once Home has settled closed. */
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const hadKeyboard = useRef(false);
  const swapOut = () => { if (inputRef.current?.isFocused()) { hadKeyboard.current = true; inputRef.current.blur(); } };
  const swapIn = () => { if (hadKeyboard.current) { hadKeyboard.current = false; inputRef.current?.focus(); } };

  const settleTo = (to: number) => {
    "worklet";
    p.value = withSpring(to, SPRING, (done) => { if (done && to === 0) scheduleOnRN(swapIn); });
    scheduleOnRN(setOpen, to === 1);
  };

  // from a button (JS thread)
  const go = (to: 0 | 1) => {
    if (to === 1) swapOut();
    setOpen(to === 1);
    p.value = withSpring(to, SPRING, (done) => { "worklet"; if (done && to === 0) scheduleOnRN(swapIn); });
  };

  /* One sideways drag does two jobs. With the menu open, or dragging right from Home, it moves the menu.
     Otherwise it moves the pages: drag left for the next one, right for the one before, and it follows the finger. */
  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-14, 14],
    onBegin: () => { "worklet"; start.value = p.value; startX.value = x.value; mode.value = locked.value ? -1 : 0; },
    onUpdate: (e) => {
      "worklet";
      if (mode.value === -1) return;
      if (mode.value === 0) {
        const onHome = Math.round(startX.value) === 0;
        const one = ev.value > 0.5 || buying.value; // a page of its own, with nothing beside it
        mode.value = start.value > 0.05 || ((onHome || one) && e.translationX > 0) ? 1 : one ? -1 : 2;
        if (mode.value === -1) return;
        // a drag that starts opening the menu puts the keyboard away straight away
        if (mode.value === 1 && start.value < 0.05) scheduleOnRN(swapOut);
      }
      if (mode.value === 1) {
        const v = start.value + e.translationX / OPEN;
        // a little rubber band past either end
        p.value = v < 0 ? v * 0.15 : v > 1 ? 1 + (v - 1) * 0.15 : v;
      } else {
        const v = startX.value - e.translationX / width;
        x.value = v < 0 ? v * 0.15 : v > MORE ? MORE + (v - MORE) * 0.15 : v;
      }
    },
    onDeactivate: (e) => {
      "worklet";
      if (mode.value === 1) {
        const fling = e.velocityX / OPEN;
        const to = fling > 0.8 ? 1 : fling < -0.8 ? 0 : p.value > 0.5 ? 1 : 0;
        settleTo(to);
        scheduleOnRN(softTap);
      } else if (mode.value === 2) {
        const from = Math.round(startX.value);
        const fling = -e.velocityX / width;
        const to = Math.min(MORE, Math.max(0, fling > 0.5 ? from + 1 : fling < -0.5 ? from - 1 : Math.round(x.value)));
        x.value = withSpring(to, SPRING);
        scheduleOnRN(setTab, to);
        if (to !== from) scheduleOnRN(softTap);
      }
    },
  });

  const home = useAnimatedStyle(() => ({
    borderRadius: interpolate(p.value, [0, 1], [0, 44], Extrapolation.CLAMP),
    borderWidth: interpolate(p.value, [0, 0.15], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateX: p.value * OPEN }],
  }));
  // the menu drifts in a little slower than Home moves (parallax) and fades up from 60%
  const menu = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 1], [0.6, 1], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(p.value, [0, 1], [-48, 0], Extrapolation.CLAMP) }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={s.root}>
        <Animated.View style={[StyleSheet.absoluteFill, menu]}>
          <Menu open={open} width={OPEN} onClose={() => go(0)} onPlace={place} buyer={buyer} onSwitch={() => { toMode(!buyer); go(0); }} onVoice={() => { setVoice(true); go(0); }}
            onChat={() => { toMode(false); toTab(CHAT); go(0); }} onAccount={() => { hadKeyboard.current = false; go(0); cars.push({ k: "settings" }); }} onStates={() => { hadKeyboard.current = false; setStates(true); go(0); }} />
        </Animated.View>
        <Animated.View style={[s.home, home]}>
          <Shell key={cars.born} tab={tab} x={x} onTab={toTab} onMenu={() => go(1)} onLock={(v) => { locked.value = v; }} ask={ask} events={events} ev={ev} inputRef={inputRef}
            cover={buyer && <Buyer voice={voice} onVoice={setVoice} onMenu={() => go(1)} onOwner={() => toMode(false)} />} />
          {/* while open, Home's visible edge closes the menu */}
          {open && <Pressable style={StyleSheet.absoluteFill} onPress={() => go(0)} accessibilityLabel="Close menu" />}
        </Animated.View>
        <StatesSheet open={states} onClose={() => setStates(false)} onScene={(k) => { go(0); setAsk((a) => ({ n: a.n + 1, to: `scene:${k}` })); }} />
        {cars.intro && <GetStarted key={cars.introRun} />}
      </View>
    </GestureDetector>
  );
}

const s = styled(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: C.surface },
  home: { flex: 1, overflow: "hidden", borderColor: C.line, backgroundColor: C.bg },
}));
