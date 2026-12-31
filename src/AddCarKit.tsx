import { Image } from "expo-image";
import { AView, View } from "./Box";
import { ChevronRight, type LucideIcon } from "./sheetIcons";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Press } from "./Press";
import type { Car } from "./store";
import { C, F, styled, isDark } from "./theme";
import { H1, T, useLift, useTop } from "./ui";

/* What the Add a car steps share: the draft car, the page frame, rows and fields */

export type Step =
  | "start" | "camera" | "confirm" | "fix" | "type" | "looking" | "noplate" | "upload" | "reading" | "found" | "confirmDoc"
  | "make" | "search" | "model" | "trim" | "color" | "mix" | "connect" | "share" | "imported"
  | "miles" | "drive" | "zip" | "bought" | "done";
const TRIMS = ["Taycan", "4S", "GTS", "Turbo", "Turbo S", "Not sure"];
export type Draft = Pick<Car, "make" | "model" | "trim" | "year" | "color" | "hex" | "plate" | "state" | "drive" | "monthly" | "braking"> & {
  miles: number; milesOk: boolean; trimOk: boolean; colorOk: boolean; zip: string; from: number; dealer: string; linked: boolean;
};
export const TAYCAN: Draft = {
  make: "Porsche", model: "Taycan", trim: "4S", year: "2024", color: "Volcano Grey", hex: "#46484C", plate: "", state: "Virginia", drive: 2, monthly: 1, braking: 1,
  miles: 18420, milesOk: false, trimOk: false, colorOk: false, zip: "", from: 0, dealer: "Riverside Porsche", linked: false,
};
export const isTaycan = (d: Draft) => d.make === "Porsche" && d.model === "Taycan";
export const trimOf = (d: Draft) => (d.trim === "Not sure" || d.trim === "Taycan" ? "" : d.trim);
export const title = (d: Draft) => `${d.year} ${d.model} ${trimOf(d)}`.trim();

export type StepProps = { d: Draft; set: (p: Partial<Draft>) => void; go: (s: Step) => void; swap: (s: Step) => void; back: () => void; next: () => void; vin: boolean; setVin: (v: boolean) => void };

// a screen with a heading, a scrolling middle and its main button at the bottom
export function Page({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const top = useTop(), insets = useSafeAreaInsets();
  const lift = useLift(insets.bottom);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: foot ? 12 : insets.bottom + 16 }}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false} alwaysBounceVertical={false}>{children}</ScrollView>
      {foot && <AView style={[{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: insets.bottom + 16, backgroundColor: C.bg }, lift]}>{foot}</AView>}
    </View>
  );
}
export const Head = ({ t, sub }: { t: string; sub?: string }) => <View style={{ gap: 6 }}><H1>{t}</H1>{sub && <T c={C.grey} lh={22}>{sub}</T>}</View>;
export const Grid = ({ n, gap = 10, children }: { n: number; gap?: number; children: ReactNode[] }) => (
  <View style={{ gap }}>
    {Array.from({ length: Math.ceil(children.length / n) }, (_, r) => (
      <View key={r} style={{ flexDirection: "row", gap: 10 }}>
        {Array.from({ length: n }, (_, i) => <View key={i} style={{ flex: 1 }}>{children[r * n + i]}</View>)}
      </View>
    ))}
  </View>
);
export const Chev = ({ size = 16 }: { size?: number }) => <ChevronRight size={size} color={C.ink} strokeWidth={2} />;
const LOGOS: Record<string, number> = {
  Porsche: require("../assets/img/make-porsche.png"), Tesla: require("../assets/img/make-tesla.png"), Toyota: require("../assets/img/make-toyota.png"),
  Ford: require("../assets/img/make-ford.png"), BMW: require("../assets/img/make-bmw.png"),
  Kia: require("../assets/img/make-kia.png"), Jeep: require("../assets/img/make-jeep.png"), Ram: require("../assets/img/make-ram.png"), Buick: require("../assets/img/make-buick.png"),
  Cadillac: require("../assets/img/make-cadillac.png"), Mazda: require("../assets/img/make-mazda.png"), Lexus: require("../assets/img/make-lexus.png"), "Mercedes-Benz": require("../assets/img/make-mercedes.png"),
  Audi: require("../assets/img/make-audi.png"), Acura: require("../assets/img/make-acura.png"), Subaru: require("../assets/img/make-subaru.png"), Nissan: require("../assets/img/make-nissan.png"),
  Dodge: require("../assets/img/make-dodge.png"), GMC: require("../assets/img/make-gmc.png"), Volkswagen: require("../assets/img/make-vw.png"), Hyundai: require("../assets/img/make-hyundai.png"),
  Chevrolet: require("../assets/img/make-chevrolet.png"), Honda: require("../assets/img/make-honda.png"),
};
// black logos would vanish on a dark card, so these come in white
const PALE: Record<string, number> = {
  Acura: require("../assets/img/dark/Acura.png"),
  Audi: require("../assets/img/dark/Audi.png"),
  Buick: require("../assets/img/dark/Buick.png"),
  Cadillac: require("../assets/img/dark/Cadillac.png"),
  Ford: require("../assets/img/dark/Ford.png"),
  Honda: require("../assets/img/dark/Honda.png"),
  Hyundai: require("../assets/img/dark/Hyundai.png"),
  Jeep: require("../assets/img/dark/Jeep.png"),
  Kia: require("../assets/img/dark/Kia.png"),
  Nissan: require("../assets/img/dark/Nissan.png"),
  Ram: require("../assets/img/dark/Ram.png"),
  Volkswagen: require("../assets/img/dark/Volkswagen.png"),
};
export const MakeLogo = ({ make, size, h = size, onWhite }: { make: string; size: number; h?: number; onWhite?: boolean }) =>
  LOGOS[make] ? <Image source={(!onWhite && isDark() && PALE[make]) || LOGOS[make]} style={{ width: size, height: h }} contentFit="contain" /> : <T s={Math.round(size * 0.6)} m>{make[0]}</T>;
export function LinkRow({ Icon, t, sub, onPress, bg = C.surface, end }: { Icon: LucideIcon; t: string; sub: string; onPress?: () => void; bg?: string; end?: ReactNode }) {
  return (
    <Press scale={0.98} label={t} onPress={onPress}>
      <View style={{ height: 68, borderRadius: 16, backgroundColor: bg, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16 }}>
        <Icon size={22} color={C.ink} strokeWidth={2} />
        <View style={{ flex: 1, gap: 2 }}><T m lh={20}>{t}</T><T s={13} lh={18} c={C.grey} numberOfLines={1}>{sub}</T></View>
        {end ?? <Chev />}
      </View>
    </Press>
  );
}
export function TrimGrid({ d, set, best }: StepProps & { best?: boolean }) {
  return (
    <Grid n={2} gap={14}>
      {TRIMS.map((t) => (
        <Press key={t} scale={0.97} label={t} onPress={() => set({ trim: t })}>
          <View style={[f.option, { height: 56 }, d.trim === t && { backgroundColor: C.ink }]}><T m lh={20} c={d.trim === t ? C.onInk : C.ink}>{t}</T>{best && t === "4S" && <T s={13} c={d.trim === t ? C.onInk : C.grey}>Best guess</T>}</View>
        </Press>
      ))}
    </Grid>
  );
}
export const f = styled(() => StyleSheet.create({
  option: { borderRadius: 16, backgroundColor: C.soft, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  field: { height: 48, borderRadius: 14, backgroundColor: C.soft, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16 },
  input: { ...F.regular, flex: 1, fontSize: 16, color: C.ink, height: 44, padding: 0 },
}));
