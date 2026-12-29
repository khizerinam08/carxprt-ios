import { Image } from "expo-image";
import { Check, ChevronLeft, ChevronRight, Plus, Settings } from "./sheetIcons";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { G } from "./Glyph";
import { Glass } from "./Glass";
import { Press } from "./Press";
import { C, F } from "./theme";
import { useLift } from "./ui";

/* Connectors (Figma 988:8287): what CarXprt reads from. The ones you've linked sit on top;
   tap + on any other to link it, and it joins them. */

type Conn = { id: string; name: string; sub: string; logo?: number; mark?: string };
const ALL: { title: string; items: Conn[] }[] = [
  { title: "Popular", items: [
    { id: "carfax", name: "Carfax", sub: "Service history and recall alerts", logo: require("../assets/img/carfax.png") },
    { id: "gcal", name: "Google Calendar", sub: "Book only when you’re free", logo: require("../assets/img/gcal.png") },
    { id: "gmail", name: "Gmail", sub: "Find receipts in your inbox", logo: require("../assets/img/gmail.png") },
  ] },
  { title: "New & noteworthy", items: [
    { id: "vadmv", name: "Virginia DMV", sub: "Registration renewals", logo: require("../assets/img/vadmv.jpg") },
    { id: "chargepoint", name: "ChargePoint", sub: "Charging sessions and costs", logo: require("../assets/img/chargepoint.jpg") },
  ] },
];
const STARTED: Conn[] = [
  { id: "pc", name: "Porsche Connect", sub: "", mark: "PC" },
  { id: "geico", name: "GEICO", sub: "", logo: require("../assets/img/geico.png") },
];

export function Connectors({ onBack }: { onBack: () => void }) {
  const insets = useSafeAreaInsets();
  const [linked, setLinked] = useState<Conn[]>(STARTED);
  const [q, setQ] = useState("");
  const lift = useLift(insets.bottom);
  const bottom = insets.bottom + 64;
  const has = (id: string) => linked.some((c) => c.id === id);
  return (
    <View style={{ flex: 1 }}>
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <Press label="Back" onPress={onBack}><View style={s.round}><ChevronLeft size={22} color={C.ink} strokeWidth={2} /></View></Press>
        <Text style={s.title}>Connectors</Text>
        <Press label="Settings"><View style={s.round}><Settings size={20} color={C.ink} strokeWidth={2} /></View></Press>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: bottom + 24, gap: 28 }} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 14 }}>
          <Header title="Connected" />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {linked.map((c) => (
              <Animated.View key={c.id} entering={FadeIn.duration(250)} layout={LinearTransition}>
                <Logo c={c} />
                <View style={s.tick}><Check size={12} color={C.lime} strokeWidth={3} /></View>
              </Animated.View>
            ))}
          </View>
        </View>
        {ALL.map((g) => {
          const items = g.items.filter((c) => !has(c.id) && c.name.toLowerCase().includes(q.trim().toLowerCase()));
          if (!items.length) return null;
          return (
            <Animated.View key={g.title} layout={LinearTransition} style={{ gap: 6 }}>
              <Header title={g.title} />
              {items.map((c) => (
                <Animated.View key={c.id} layout={LinearTransition} style={s.row}>
                  <Logo c={c} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.name}>{c.name}</Text>
                    <Text style={s.sub}>{c.sub}</Text>
                  </View>
                  <Press label={`Connect ${c.name}`} onPress={() => setLinked((l) => [...l, c])}>
                    <View style={s.add}><Plus size={20} color={C.ink} strokeWidth={2} /></View>
                  </Press>
                </Animated.View>
              ))}
            </Animated.View>
          );
        })}
      </ScrollView>
      <Animated.View style={[{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 4 }, lift]}>
        <Glass style={s.search} tint="rgba(255,255,255,0.5)"><G n="search" size={20} /><TextInput value={q} onChangeText={setQ} placeholder="Search connectors" placeholderTextColor="#9E9E9E" style={s.input} />{!!q && <Press label="Clear" onPress={() => setQ("")}><G n="close" size={16} /></Press>}</Glass>
      </Animated.View>
    </View>
  );
}

function Header({ title }: { title: string }) {
  return (
    <Press scale={0.98} label={title} style={s.header}>
      <Text style={s.h}>{title}</Text><ChevronRight size={20} color={C.ink} strokeWidth={2} />
    </Press>
  );
}
function Logo({ c }: { c: Conn }) {
  if (c.mark) return <View style={[s.logo, { backgroundColor: C.lime, borderColor: C.lime }]}><Text style={s.mark}>{c.mark}</Text></View>;
  return <View style={s.logo}><Image source={c.logo} style={{ width: 40, height: 40 }} contentFit="contain" /></View>;
}

const s = StyleSheet.create({
  search: { height: 48, borderRadius: 24, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 },
  input: { ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 48 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 24 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  title: { ...F.medium, fontSize: 18, color: C.ink },
  header: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start" },
  h: { ...F.medium, fontSize: 20, lineHeight: 26, color: C.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 },
  logo: { width: 52, height: 52, borderRadius: 12, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  mark: { ...F.medium, fontSize: 18, color: C.ink },
  tick: { position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: C.bg },
  name: { ...F.medium, fontSize: 17, lineHeight: 22, color: C.ink },
  sub: { ...F.regular, fontSize: 14, lineHeight: 19, color: C.grey },
  add: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
});
