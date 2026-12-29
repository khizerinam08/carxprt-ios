import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { G } from "./Glyph";
import { Glass } from "./Glass";
import { BurgerIcon } from "./icons";
import { Press } from "./Press";
import { useCars } from "./store";
import { C } from "./theme";
import { T } from "./ui";

/* The header on Tasks and in the chat (Figma 1690:19196, 1690:20914): menu, the small car with its name, and a call button.
   The car itself is drawn by CarStage, which keeps it still while the pages slide; here is only the spot you tap. */
export function CarHeader({ onMenu, onCar, onCall, sub, onPressIn, onPressOut, onClose }: { onMenu: () => void; onCar: () => void; onCall: () => void; sub?: ReactNode; onPressIn?: () => void; onPressOut?: () => void; onClose?: () => void }) {
  const top = useSafeAreaInsets().top;
  const { car, push } = useCars();
  return (
    <View pointerEvents="box-none" style={[h.row, { top: top + 16 }]}>
      <Press onPress={onClose ?? onMenu} label={onClose ? "Close" : "Open menu"}><Glass style={h.round} interactive tint="rgba(255,255,255,0.5)">{onClose ? <G n="close" size={20} /> : <BurgerIcon />}</Glass></Press>
      <CarSpot onPress={car ? onCar : () => push({ k: "add" })} onPressIn={onPressIn} onPressOut={onPressOut} label={car ? `Open ${car.name}` : "Add your car"}>
        <Glass style={[h.chip, !!sub && { paddingHorizontal: 12, borderRadius: 17 }]} tint="rgba(255,255,255,0.52)">
          <T s={14} m lh={18} c="#000" numberOfLines={1}>{car?.name ?? "Add your car"}</T>
          {sub && <Animated.View entering={FadeIn.duration(200)}><T s={12} lh={15} c={C.grey}>{sub}</T></Animated.View>}
        </Glass>
      </CarSpot>
      <Press label="Call your car" onPress={onCall}><Glass style={h.round} interactive tint="#FFFFFF"><G n="call" size={20} /></Glass></Press>
    </View>
  );
}
function CarSpot({ children, label, onPress, onPressIn, onPressOut }: { children: ReactNode; label: string; onPress: () => void; onPressIn?: () => void; onPressOut?: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} style={{ alignItems: "center", marginTop: -8, minWidth: 116, flexShrink: 1, marginHorizontal: 12 }}><View style={{ height: 50 }} />{children}</Pressable>;
}
const h = StyleSheet.create({
  row: { position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", paddingHorizontal: 24 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", marginTop: -8 },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 13, alignItems: "center" },
});
