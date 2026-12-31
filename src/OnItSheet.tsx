import { AView, Raise, View, sheetEdge, sheetGray } from "./Box";
import { Battery, Check, Phone, Receipt, ShoppingCart, Upload, Wrench, X } from "./sheetIcons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, useWindowDimensions } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
const RED = "#D62828", GREEN = "#78BE28";
import { Soften } from "./Overlays";
import { GlassDot } from "./Glass";
import { Press } from "./Press";
import { C, F, SPRING, isDark, styled, twin } from "./theme";

/* "CarXprt is on it" (Figma 946:8293 Live feed, 946:8524 History): a sheet over the Car page. It springs up over a
   dim, and goes away with ×, a tap on the dim, or a drag down from its top. */

const DONE_TILE = "#E8F4D6";
const DONE_INK = "#3B6D11";

const WORKING: [typeof Wrench, string, string][] = [
  [ShoppingCart, "Getting brake pad quotes", "3 shops contacted · 2 replied"],
  [Wrench, "Getting ready for your 20k service", "Riverside Porsche · Nov 17, 9:00 AM"],
  [Battery, "Checking the 12V battery recall", "Asked Porsche and Carfax"],
];
const HISTORY: { month: string; rows: [string, string, string][] }[] = [
  { month: "November", rows: [
    ["Logged the wheel alignment", "Added from your message", "Nov 10"],
    ["Found brake pads, best $189", "2 listings checked against your trim", "Nov 6"],
    ["Checked open recalls", "One open: 12V battery", "Nov 4"],
  ] },
  { month: "October", rows: [
    ["Renewed your insurance card", "Saved to your documents", "Oct 22"],
    ["Worked out your next tire rotation", "Due at 19,620 miles", "Oct 15"],
  ] },
];

export function OnItSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const H = height - 154; // the sheet's top sits 154 down, as in Figma
  const p = useSharedValue(0); // 0 hidden → 1 up
  const drag = useSharedValue(0);
  const [shown, setShown] = useState(open);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    if (open) { setShown(true); drag.value = 0; p.value = withSpring(1, SPRING); }
    else p.value = withSpring(0, SPRING, (done) => { if (done) scheduleOnRN(setShown, false); });
  }, [open]);

  // drag the top of the sheet down to put it away; a flick or past a third closes it
  const pan = usePanGesture({
    activeOffsetY: [-8, 8],
    onUpdate: (e) => { "worklet"; drag.value = Math.max(0, e.translationY); },
    onDeactivate: (e) => {
      "worklet";
      if (drag.value > H / 3 || e.velocityY > 800) scheduleOnRN(onClose);
      else drag.value = withSpring(0, SPRING);
    },
  });

  const dim = useAnimatedStyle(() => ({ opacity: p.value * interpolate(drag.value, [0, H], [1, 0], Extrapolation.CLAMP) }));
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - p.value) * H + drag.value * p.value }] }));

  if (!shown) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"}>
      {isDark() && <Soften p={p} drag={drag} />}
      <AView style={[StyleSheet.absoluteFill, s.dim, dim]}>
        <Press scale={1} outer={StyleSheet.absoluteFill} style={{ flex: 1 }} label="Close" onPress={onClose}><View style={{ flex: 1 }} /></Press>
      </AView>
      <AView style={[s.sheet, { height: H, backgroundColor: sheetGray(C.bg) }, sheetEdge(), sheet]}><Raise by="card">
        <GestureDetector gesture={pan}>
          <View style={{ gap: 14, paddingBottom: 14 }}>
            <View style={s.grabRow}><View style={s.grabber} /></View>
            <View style={s.row}>
              <Text style={s.h}>CarXprt is on it</Text>
              <Press label="Close" onPress={onClose}><GlassDot size={32}><X size={16} color={C.ink} strokeWidth={2} /></GlassDot></Press>
            </View>
            <View style={s.tabs}>
              {["Live feed", "History"].map((t, i) => (
                <Press key={t} outer={{ flex: 1 }} scale={0.97} label={t} onPress={() => setTab(i)}>
                  <View style={[s.tab, tab === i && { backgroundColor: C.up }]}>
                    <Text style={[s.tabText, tab === i && { ...F.medium, color: C.ink }]}>{t}</Text>
                    {i === 0 && <View style={s.count}><Text style={s.countText}>5</Text></View>}
                  </View>
                </Press>
              ))}
            </View>
          </View>
        </GestureDetector>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
          {tab === 0 ? (
            <>
              <Text style={s.section}>Needs you · 2</Text>
              <View style={s.task}>
                <Head Icon={Receipt} title="Wheel alignment · was 11/10" sub="Upload the invoice to update the record" />
                <View style={s.actions}><Btn lime label="Upload invoice" icon={<Upload size={14} color={C.onInk} strokeWidth={2} />} /></View>
              </View>
              <View style={s.task}>
                <Head Icon={Phone} title="Calling Porsche Fort Lauderdale" sub="No answer. Retry or send a text?" />
                <View style={s.actions}><Btn label="Send a text" /><Btn lime label="Retry call" /></View>
              </View>
              <Text style={s.section}>Working on it · 3</Text>
              <View style={s.list}>
                {WORKING.map(([Icon, title, sub], i) => (
                  <View key={title}>
                    {i > 0 && <View style={s.divider} />}
                    <View style={s.item}>
                      <View style={[s.tile, { backgroundColor: twin("#F4F4F4", C.up) }]}><Icon size={16} color={C.ink} strokeWidth={2} /></View>
                      <View style={{ flex: 1, gap: 2 }}><Text style={s.itemTitle}>{title}</Text><Text style={s.sub}>{sub}</Text></View>
                      <View style={[s.dot, { backgroundColor: GREEN }]} />
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : HISTORY.map((g) => (
            <View key={g.month} style={{ gap: 14 }}>
              <Text style={s.section}>{g.month}</Text>
              <View style={s.list}>
                {g.rows.map(([title, sub, date], i) => (
                  <View key={title}>
                    {i > 0 && <View style={s.divider} />}
                    <View style={s.item}>
                      <View style={[s.tile, { backgroundColor: DONE_TILE }]}><Check size={16} color={DONE_INK} strokeWidth={2} /></View>
                      <View style={{ flex: 1, gap: 2 }}><Text style={s.itemTitle}>{title}</Text><Text style={s.sub}>{sub}</Text></View>
                      <Text style={s.sub}>{date}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          ))}
        </ScrollView></Raise>
      </AView>
    </View>
  );
}

function Head({ Icon, title, sub }: { Icon: typeof Wrench; title: string; sub: string }) {
  return (
    <View style={[s.row, { gap: 10 }]}>
      <View style={[s.tile, { backgroundColor: C.up }]}><Icon size={16} color={C.ink} strokeWidth={2} /></View>
      <View style={{ flex: 1, gap: 2 }}><Text style={s.title}>{title}</Text><Text style={s.sub}>{sub}</Text></View>
      <View style={[s.dot, { backgroundColor: RED }]} />
    </View>
  );
}
function Btn({ label, lime, icon }: { label: string; lime?: boolean; icon?: React.ReactNode }) {
  return (
    <Press outer={{ flex: 1 }} scale={0.97} label={label}>
      <View style={[s.btn, { backgroundColor: lime ? C.ink : C.up }]}>{icon}<Text style={[s.btnText, lime && { color: C.onInk }]}>{label}</Text></View>
    </Press>
  );
}

const s = styled(() => StyleSheet.create({
  dim: { backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingTop: 8, paddingHorizontal: 16, overflow: "hidden" },
  grabRow: { alignItems: "center" },
  grabber: { width: 36, height: 5, borderRadius: 3, backgroundColor: twin("#C8C8C8", "#484848") },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  h: { ...F.medium, flex: 1, fontSize: 20, lineHeight: 24, color: C.ink },
  close: { width: 32, height: 32, borderRadius: 16, backgroundColor: twin("#FFFFFF", C.soft), alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: 4, padding: 4, borderRadius: 99, backgroundColor: C.bubble },
  tab: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99 },
  tabText: { ...F.regular, fontSize: 14, lineHeight: 18, color: C.grey },
  count: { backgroundColor: C.lime, borderRadius: 99, paddingHorizontal: 7, paddingVertical: 1 },
  countText: { ...F.medium, fontSize: 12, lineHeight: 16, color: C.onLime },
  section: { ...F.medium, fontSize: 12, lineHeight: 16, color: C.grey },
  task: { backgroundColor: C.bubble, borderRadius: 20, padding: 12, gap: 10 },
  tile: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  title: { ...F.medium, fontSize: 15, lineHeight: 20, color: C.ink },
  sub: { ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey },
  dot: { width: 8, height: 8, borderRadius: 4 },
  actions: { flexDirection: "row", gap: 8 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  btnText: { ...F.medium, fontSize: 14, lineHeight: 18, color: C.ink },
  list: { backgroundColor: twin("#FFFFFF", C.soft), borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10 },
  itemTitle: { ...F.medium, fontSize: 14, lineHeight: 18, color: C.ink },
  divider: { height: 1, backgroundColor: C.div },
}));
