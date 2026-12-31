import { AView, View } from "./Box";
import { Minus, X } from "./sheetIcons";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet } from "react-native";
import { FadeIn, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from "react-native-reanimated";
import { MonthDots } from "./Art";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { C, styled, twin } from "./theme";
import { Btn, EASE, T, u } from "./ui";

/* "Show me how" on the Get set up card (Figma 1135:8905, 9227, 9549): a small copy of your page plays the three
   moves by itself: hold a widget, drag it, let go. */

const SAY = ["Hold any widget", "Drag it where you want", "Let go and tap Done"];
const AT = [0, 1500, 3700, 5200]; // when each move starts, and when the last bar is full
const move = (v: SharedValue<number>, to: number, ms = 620) => { v.value = withTiming(to, { duration: ms, easing: EASE }); };

export function ShowMe({ w, onClose, onEdit }: { w: number; onClose: () => void; onEdit: () => void }) {
  const k = w / 330; // the demo is drawn for a 330-wide card
  const [phase, setPhase] = useState(0);
  const [run, setRun] = useState(0);
  const bx = useSharedValue(18), by = useSharedValue(136), tilt = useSharedValue(0), lift = useSharedValue(0);
  const ry = useSharedValue(136), ny = useSharedValue(18), finger = useSharedValue(0);
  useEffect(() => {
    setPhase(0);
    move(bx, 18, 300); move(by, 136, 300); move(ry, 136, 300); move(ny, 18, 300); move(tilt, 0, 200); move(lift, 0, 200); finger.value = 0;
    const t = [
      setTimeout(() => { finger.value = withTiming(1, { duration: 260 }); }, 450),
      setTimeout(() => move(lift, 1, 320), 800),
      setTimeout(() => { setPhase(1); move(tilt, -4, 400); move(bx, 34, 1100); move(by, 58, 1100); }, AT[1]),
      // the others make room while it's over its new place
      setTimeout(() => { move(ry, 18, 700); move(ny, 136, 700); }, AT[1] + 500),
      setTimeout(() => { setPhase(2); move(bx, 18, 420); move(by, 18, 420); move(tilt, 0, 360); move(lift, 0, 360); finger.value = withTiming(0, { duration: 320 }); }, AT[2]),
    ];
    return () => t.forEach(clearTimeout);
  }, [run]);
  const battery = useAnimatedStyle(() => ({ transform: [{ translateX: bx.value * k }, { translateY: by.value * k }, { rotate: `${tilt.value}deg` }, { scale: 1 + lift.value * 0.04 }], shadowOpacity: lift.value * 0.22 }));
  const range = useAnimatedStyle(() => ({ transform: [{ translateX: 170 * k }, { translateY: ry.value * k }] }));
  const next = useAnimatedStyle(() => ({ transform: [{ translateX: 18 * k }, { translateY: ny.value * k }] }));
  const dot = useAnimatedStyle(() => ({ opacity: finger.value, transform: [{ scale: 1.5 - 0.5 * finger.value }] }));
  return (
    <View style={{ gap: 14 }}>
      <View style={[u.between, { height: 32 }]}>
        <AView key={phase} entering={FadeIn.duration(220)}><T s={20} m lh={26} c={C.onLime}>{SAY[phase]}</T></AView>
        <Press label="Close demo" onPress={onClose}><View style={s.x}><X size={14} color={C.onLime} strokeWidth={2} /></View></Press>
      </View>
      <View pointerEvents="none" style={{ height: 258 * k, borderRadius: 28, backgroundColor: twin("#EEEEEE", C.bg) }}>
        {phase === 1 && <AView entering={FadeIn.delay(500).duration(200)} style={[s.slot, { left: 18 * k, top: 18 * k, width: 140 * k, height: 104 * k }]} />}
        <Mini w={292 * k} h={104 * k} icon="calendar" t="Coming up" v="20k service" style={next}><MonthDots x={209 * k} y={31} d={6} gap={9} of={{ y: 2026, m: 10, from: 12, to: 17 }} /></Mini>
        <Mini w={140 * k} h={104 * k} icon="trip" t="This week" v="142" unit="mi" style={range}>
          <View style={{ position: "absolute", right: 13, bottom: 15, flexDirection: "row", alignItems: "flex-end", gap: 2.5 }}>{[16, 26, 12, 36, 20].map((h, i) => <View key={i} style={{ width: 7, height: h, borderRadius: 3.5, backgroundColor: i === 3 ? C.lime : C.ink, borderWidth: i === 3 ? 1 : 0, borderColor: C.radioOn }} />)}</View>
        </Mini>
        <Mini w={140 * k} h={104 * k} icon="battery" t="Battery" v="78%" style={battery}>
          <View style={{ position: "absolute", right: 13, bottom: 14, flexDirection: "row", alignItems: "center", gap: 2 }}>
            <View style={{ width: 44, height: 26, borderRadius: 8, backgroundColor: twin(C.ink, "#484848"), padding: 3 }}><View style={{ width: 30, height: 20, borderRadius: 5.5, backgroundColor: C.lime }} /></View><View style={{ width: 3.6, height: 9, borderRadius: 1.5, backgroundColor: twin(C.ink, "#484848") }} />
          </View>
          <AView style={[s.finger, dot]} />
        </Mini>
      </View>
      <View style={{ flexDirection: "row", gap: 7 }}>{[0, 1, 2].map((i) => <Bar key={`${run}-${i}`} on={phase >= i} ms={AT[i + 1] - AT[i]} />)}</View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Btn tone="half" label="Replay" outer={{ flex: 110 }} onPress={() => setRun((r) => r + 1)} />
        <Btn tone={twin("white", "black")} label="Edit my Home" outer={{ flex: 210 }} onPress={onEdit} />
      </View>
    </View>
  );
}
function Bar({ on, ms }: { on: boolean; ms: number }) {
  const p = useSharedValue(0);
  useEffect(() => { if (on) p.value = withTiming(1, { duration: ms }); }, [on]);
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return <View style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: "rgba(26,26,26,0.16)", overflow: "hidden" }}><AView style={[{ height: 4, backgroundColor: C.onLime }, fill]} /></View>;
}
function Mini({ w, h, icon, t, v, unit, style, children }: { w: number; h: number; icon: GlyphName; t: string; v: string; unit?: string; style: ReturnType<typeof useAnimatedStyle>; children: ReactNode }) {
  return (
    <AView style={[s.mini, { width: w, height: h }, style]}>
      <View style={[u.row, { gap: 6 }]}><G n={icon} size={18} /><T s={14} m lh={18}>{t}</T></View>
      <View style={{ position: "absolute", left: 14, bottom: 14, flexDirection: "row", alignItems: "baseline", gap: 4 }}><T s={24} lh={28} style={{ letterSpacing: -0.48 }}>{v}</T>{unit && <T s={14} lh={18} c={C.grey}>{unit}</T>}</View>
      {children}
      <View style={s.minus}><Minus size={10} color={C.onInk} strokeWidth={3} /></View>
    </AView>
  );
}

const s = styled(() => StyleSheet.create({
  x: { width: 32, height: 32, borderRadius: 16, backgroundColor: twin("rgba(255,255,255,0.6)", "rgba(20,20,20,0.1)"), alignItems: "center", justifyContent: "center" },
  slot: { position: "absolute", borderRadius: 22, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.ink },
  mini: { position: "absolute", left: 0, top: 0, borderRadius: 22, borderCurve: "continuous", backgroundColor: C.surface, padding: 14, shadowColor: "#000", shadowOpacity: 0, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
  minus: { position: "absolute", left: -6, top: -6, width: 18, height: 18, borderRadius: 9, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
  finger: { position: "absolute", right: 16, top: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: twin("rgba(26,26,26,0.28)", "rgba(242,242,242,0.28)"), borderWidth: 2, borderColor: "#FFF" },
}));
