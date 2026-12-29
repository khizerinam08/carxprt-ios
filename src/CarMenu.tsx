import { BlurView } from "expo-blur";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { G } from "./Glyph";
import { Press } from "./Press";
import { useCars } from "./store";
import { C } from "./theme";
import { Btn, CarPic, EASE, SOFT, T, u } from "./ui";

/* Tap the car's name on Your car (Figma 1136:8583, 1136:8892): your cars drop down under it while the page blurs */

const AnimatedBlur = Animated.createAnimatedComponent(BlurView);

export function CarMenu({ open, top, onClose, onInfo }: { open: boolean; top: number; onClose: () => void; onInfo: () => void }) {
  const store = useCars();
  const { height } = useWindowDimensions();
  const p = useSharedValue(0);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (open) { setShown(true); p.value = withTiming(1, { duration: 300, easing: EASE }); }
    else p.value = withTiming(0, { duration: 200, easing: EASE }, (done) => { if (done) scheduleOnRN(setShown, false); });
  }, [open]);
  const blur = useAnimatedProps(() => ({ intensity: 30 * p.value }));
  const wash = useAnimatedStyle(() => ({ opacity: p.value }));
  const panel = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: -14 * (1 - p.value) }, { scale: 0.96 + 0.04 * p.value }] }));
  if (!shown) return null;
  const cur = store.car;
  const go = (fn: () => void) => () => { onClose(); fn(); };
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={open ? "auto" : "none"}>
      <AnimatedBlur tint="light" animatedProps={blur} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(245,245,245,0.45)" }, wash]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close your cars" />
      <Animated.View style={[s.panel, { top, transformOrigin: "top" }, panel]}>
        {!cur ? (
          <View style={{ alignItems: "center", padding: 16, paddingTop: 10 }}>
            <CarPic img="cover" w={290} />
            <T s={22} m lh={28} style={{ marginTop: 10 }}>No cars yet</T>
            <T s={15} lh={20} c={C.grey} center style={{ marginTop: 6, maxWidth: 270 }}>Add your first one and I’ll keep track of it for you.</T>
            <Btn outer={{ alignSelf: "stretch", marginTop: 18 }} label="Add a car" icon={<G n="add" size={18} />} onPress={go(() => store.push({ k: "add" }))} />
          </View>
        ) : (
          <View style={{ padding: 12, gap: 12 }}>
            <View style={[u.between, { paddingHorizontal: 8, paddingTop: 5, paddingBottom: 1 }]}><T s={18} m lh={24}>Your cars</T><T s={14} lh={18} c={C.grey}>{store.cars.length} {store.cars.length === 1 ? "car" : "cars"}</T></View>
            <ScrollView style={{ maxHeight: Math.max(156, height - top - 330) }} contentContainerStyle={{ gap: 4 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>
              {store.cars.map((c) => {
                const on = c.id === cur.id, soft = { backgroundColor: on ? C.surface : SOFT };
                return (
                  <View key={c.id} style={[u.row, { height: 76, borderRadius: 20, paddingHorizontal: 10, gap: 6, backgroundColor: on ? SOFT : C.surface }]}>
                    <Press outer={{ flex: 1 }} scale={0.98} label={`Show ${c.name}`} onPress={go(() => store.setCurId(c.id))}>
                      <View style={[u.row, { gap: 10 }]}>
                        <View style={[s.tile, soft]}><CarPic hex={c.hex} img={c.img ?? "cover"} w={c.img === "highlander" ? 58 : 64} /></View>
                        <View style={{ flex: 1 }}><T m lh={22} numberOfLines={1} ellipsizeMode="middle" adjustsFontSizeToFit minimumFontScale={0.85}>{c.name}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{on ? "Showing now" : `${c.rental ? "Rental · " : ""}${c.year} ${c.make}`}</T></View>
                      </View>
                    </Press>
                    <Press label={`${c.name} details`} onPress={go(() => { store.setCurId(c.id); onInfo(); })}><View style={[s.dot, soft]}><G n="info" size={18} /></View></Press>
                    <Press label={`Edit ${c.name}`} onPress={go(() => store.push({ k: "edit", id: c.id }))}><View style={[s.dot, soft]}><G n="edit" size={18} /></View></Press>
                  </View>
                );
              })}
            </ScrollView>
            <View style={{ paddingHorizontal: 4, paddingBottom: 4, gap: 8 }}>
              <Btn label="Add your personal car" icon={<G n="add" size={18} />} onPress={go(() => store.push({ k: "add" }))} />
              <Btn tone="line" label="Add a rental car" icon={<G n="add" size={18} />} onPress={go(() => store.push({ k: "add", rental: true }))} />
            </View>
          </View>
        )}
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  panel: { position: "absolute", left: 16, right: 16, borderRadius: 28, backgroundColor: C.surface, shadowColor: "#000", shadowOpacity: 0.14, shadowRadius: 32, shadowOffset: { width: 0, height: 14 } },
  tile: { width: 72, height: 52, borderRadius: 12, backgroundColor: C.surface, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  dot: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
