import { ScrollView, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { G } from "./Glyph";
import { Glass } from "./Glass";
import { BurgerIcon } from "./icons";
import { Press } from "./Press";
import { useCars } from "./store";
import { BUY, COST, SELL, SERVICES } from "./svgs";
import { C } from "./theme";
import { T } from "./ui";

/* More (Figma 1690:20987): connectors and the other things to do with the car */
export function More({ onMenu, onAsk, bottom }: { onMenu: () => void; onAsk: (q: string) => void; bottom: number }) {
  const top = useSafeAreaInsets().top;
  const { push } = useCars();
  const CARDS: [string, string | null, number, number, () => void][] = [
    ["Connectors", null, 0, 0, () => push({ k: "connectors" })],
    ["Services", SERVICES, 43, 16, () => onAsk("Which services are due?")],
    ["Ownership cost", COST, 37, 28, () => onAsk("How much have I spent this year?")],
    ["Sell your car", SELL, 38, 23, () => onAsk("What is my car worth?")],
    ["Buy a car", BUY, 41, 21, () => onAsk("Help me find my next car")],
  ];
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={[z.grid, { paddingTop: top + 74, paddingBottom: bottom + 24 }]} showsVerticalScrollIndicator={false} alwaysBounceVertical={false} keyboardShouldPersistTaps="handled">
        {CARDS.map(([label, xml, w, h, on]) => (
          <Press key={label} scale={0.96} label={label} outer={z.cell} onPress={on}>
            <View style={z.card}><View style={{ height: 28, justifyContent: "center" }}>{xml ? <SvgXml xml={xml} width={w} height={h} /> : <G n="plug" size={28} />}</View><T m lh={22} c="#000">{label}</T></View>
          </Press>
        ))}
      </ScrollView>
      <View pointerEvents="box-none" style={[z.head, { top: top + 8 }]}>
        <Press onPress={onMenu} label="Open menu"><Glass style={z.round} interactive tint="rgba(255,255,255,0.5)"><BurgerIcon /></Glass></Press>
        <Press label="Subscription" onPress={() => push({ k: "subscription" })}><Glass style={z.round} interactive tint="rgba(245,245,245,0.8)"><G n="settings" size={24} /></Glass></Press>
      </View>
    </View>
  );
}
const z = StyleSheet.create({
  head: { position: "absolute", left: 24, right: 24, flexDirection: "row", justifyContent: "space-between" },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, paddingHorizontal: 24 },
  cell: { width: "45%", flexGrow: 1, maxWidth: "48%" },
  card: { height: 114, borderRadius: 24, backgroundColor: C.surface, borderCurve: "continuous", paddingHorizontal: 24, paddingTop: 20, paddingBottom: 20, justifyContent: "space-between" },
});
