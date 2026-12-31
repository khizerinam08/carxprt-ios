import { View } from "./Box";
import { Menu as MenuIcon, Settings } from "./sheetIcons";
import { ScrollView, StyleSheet, Text } from "react-native";
import { SvgXml } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Glass } from "./Glass";
import { Press } from "./Press";
import { BUY, COST, SELL, SERVICES, toned } from "./svgs";
import { C, F, styled, twin } from "./theme";

/* Explore (Figma 900:2): menu and settings on top, then a 2×2 grid of things to do with the car */

const CARDS = [
  { label: "Services", xml: SERVICES, w: 43, h: 16, top: 7 },
  { label: "Ownership cost", xml: COST, w: 37, h: 28, top: 1 },
  { label: "Sell your car", xml: SELL, w: 38, h: 23, top: 2 },
  { label: "Buy a car", xml: BUY, w: 41, h: 21, top: 1 },
];

export function Explore({ onMenu, bottom }: { onMenu: () => void; bottom: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={s.header}>
        <Press onPress={onMenu} label="Open menu">
          <Glass style={s.round} interactive tint={C.glass}><MenuIcon size={24} color={C.ink} strokeWidth={2} /></Glass>
        </Press>
        <Press label="Settings">
          <Glass style={s.round} interactive tint={twin("rgba(245,245,245,0.8)", C.glass)}><Settings size={24} color={C.ink} strokeWidth={2} /></Glass>
        </Press>
      </View>
      <ScrollView contentContainerStyle={[s.grid, { paddingBottom: bottom + 24 }]} keyboardDismissMode="interactive" keyboardShouldPersistTaps="handled" alwaysBounceVertical showsVerticalScrollIndicator={false}>
        {CARDS.map((c) => (
          <Press key={c.label} scale={0.96} label={c.label} outer={s.cell}>
            <View style={s.card}>
              <View style={{ height: 30, paddingTop: c.top }}><SvgXml xml={toned(c.xml)} width={c.w} height={c.h} /></View>
              <Text numberOfLines={1} style={s.label}>{c.label}</Text>
            </View>
          </Press>
        ))}
      </ScrollView>
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24, height: 40 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16, paddingHorizontal: 24, paddingTop: 26 },
  cell: { width: "47.5%", flexGrow: 1 },
  card: { height: 114, borderRadius: 24, backgroundColor: C.surface, borderWidth: 1, borderColor: C.line, paddingLeft: 24, paddingRight: 12, paddingTop: 20, paddingBottom: 21, justifyContent: "space-between" },
  label: { ...F.medium, fontSize: 16, color: C.black },
}));
