import AsyncStorage from "@react-native-async-storage/async-storage";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, ZoomIn, ZoomOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";
import { AView, View } from "./Box";
import { Glass } from "./Glass";
import { G } from "./Glyph";
import { BurgerIcon } from "./icons";
import { MenuIcon, type MenuIconName } from "./menuIcons";
import { Press } from "./Press";
import { LOGO_ICON, LOGO_WORD, toned } from "./svgs";
import { useCars } from "./store";
import { C, styled, twin } from "./theme";
import { T, u } from "./ui";

/* Buyer mode's Home (Figma 2323:7397, first visit 2335:7441, voice on 2335:7587). It lies over the owner pages, which
   stay as you left them underneath. Lime with black words is the main button here, on purpose.
   There's no approved dark design yet: dark is only the app's own colours.
   Discover, Offers, Garage, search, See all, the deal and the ZIP have no page yet, so they only dip under the finger. */

const CARS: { photo: number; dealer: boolean; name: string; price: string; year: string; miles: string; away: string }[] = [
  { photo: require("../assets/img/aston.jpg"), dealer: true, name: "Aston Martin DB12 Volante", price: "$245,000", year: "2024", miles: "1,200 mi", away: "90 mi" },
  { photo: require("../assets/img/aston-rear.jpg"), dealer: false, name: "Aston Martin DB12 Volante", price: "$219,500", year: "2024", miles: "8,400 mi", away: "72 mi" },
];
const TABS: [MenuIconName, string][] = [["home", "Home"], ["compass", "Discover"], ["tag", "Offers"], ["car", "Garage"]];
const hello = (h: number) => `Good ${h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"}`;

type Props = { voice: boolean; onVoice: (on: boolean) => void; onMenu: () => void; onOwner: () => void };
export function Buyer({ voice, onVoice, onMenu, onOwner }: Props) {
  const { who, cars, stack } = useCars(), { width } = useWindowDimensions(), insets = useSafeAreaInsets();
  const [saved, setSaved] = useState<number[]>([]);
  const invite = useInvite(!cars.length);
  const low = Math.max(insets.bottom, 8), size = Math.min(28, (28 * (width - 32)) / 356); // the headline just fits one line
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: C.bg }]} accessibilityViewIsModal={!stack.length}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 78, paddingBottom: low + 46 + 48 }}>
        <View style={{ paddingHorizontal: 16 }}>
          <T lh={22} c={C.grey}>{[hello(new Date().getHours()), who].filter(Boolean).join(", ")}</T>
          <T s={size} lh={32} style={{ letterSpacing: size * -0.02, marginTop: 2 }}>What car are you looking for?</T>

          <View style={[s.card, { height: 168, marginTop: 18, padding: 20, paddingTop: 22, justifyContent: "space-between" }]}>
            <T lh={22} c={C.grey} style={{ maxWidth: 320 }}>Find me a 2024 BMW M4 under $70,000 with low miles…</T>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Press label="Near 44444"><View style={[s.btn, { gap: 6, paddingHorizontal: 14, backgroundColor: C.soft }]}><G n="place" size={18} /><T lh={22}>44444</T></View></Press>
              <Press label="Speak to CarXprt" scale={0.98} onPress={() => onVoice(true)} outer={{ flex: 1 }}><View style={[s.btn, { gap: 8, backgroundColor: C.lime }]}><T m lh={22} c={C.onLime}>Speak to CarXprt</T><MenuIcon n="mic" size={18} w={2} color={C.onLime} /></View></Press>
            </View>
          </View>
        </View>

        <Head t="Your deals" mt={18} />
        <Press label="Dealer replied. $36,580 out the door, hybrid SUV, $2,400 off" scale={0.985} outer={{ marginHorizontal: 16 }}>
          <View style={[s.card, u.row, { height: 112, paddingHorizontal: 20, gap: width < 390 ? 12 : 16 }]}>
            <View style={s.tile}><Image source={require("../assets/img/buyer-suv.webp")} style={{ width: 64, height: 36 }} contentFit="contain" /></View>
            <View style={{ flex: 1 }}>
              <T s={14} lh={18} c={C.grey}>Dealer replied</T>
              <T m lh={22} numberOfLines={1} style={{ marginTop: 3 }}>$36,580 out the door</T>
              <View style={[u.row, { gap: 8, marginTop: 6 }]}><T s={14} lh={18}>Hybrid SUV</T><View style={s.pill}><T s={14} lh={18} c={C.onLime}>$2,400 off</T></View></View>
            </View>
            <View style={s.open}><G n="next" size={18} /></View>
          </View>
        </Press>

        <Head t="Picks for you" mt={18} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={312} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
          {CARS.map((c, i) => {
            const on = saved.includes(i);
            return (
              <View key={c.price} style={[s.card, { width: 300, height: 330, padding: 8 }]}>
                <Image source={c.photo} style={s.photo} contentFit="cover" accessibilityLabel={c.name} />
                <View style={[s.seller, { backgroundColor: c.dealer ? C.lime : C.surface }]}><G n={c.dealer ? "priceTag" : "profile"} size={16} color={c.dealer ? C.onLime : C.ink} /><T s={14} lh={18} c={c.dealer ? C.onLime : C.ink}>{c.dealer ? "Dealer offer" : "Private seller"}</T></View>
                <View style={{ position: "absolute", right: 20, top: 20 }}><Press label={`${on ? "Remove from saved" : "Save"}: ${c.name}, ${c.price}`} selected={on} onPress={() => setSaved((l) => (on ? l.filter((x) => x !== i) : [...l, i]))}><View style={s.save}><MenuIcon n="bookmark" size={18} w={1.5} fill={on} /></View></Press></View>
                <View style={{ paddingHorizontal: 12 }}>
                  <T lh={22} c={C.grey} numberOfLines={1} style={{ marginTop: 14 }}>{c.name}</T>
                  <T s={24} m lh={28} style={{ letterSpacing: -0.48, marginTop: 3 }}>{c.price}</T>
                  <View style={{ height: 1, backgroundColor: C.line, marginTop: 13, marginBottom: 12 }} />
                  <View style={u.between}>{([["events", c.year, "Year"], ["gauge", c.miles, "Mileage"], ["pin", c.away, "Away"]] as const).map(([n, t, say]) => <View key={n} accessible accessibilityLabel={`${say}: ${t}`} style={[u.row, { gap: 6 }]}><MenuIcon n={n} size={16} w={1.95} /><T s={14} lh={18}>{t}</T></View>)}</View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </ScrollView>

      <LinearGradient pointerEvents="none" colors={[C.bg, C.bg, C.clear]} locations={[0, 0.86, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: insets.top + 70 }} />
      <View pointerEvents="box-none" style={{ position: "absolute", left: 16, right: 16, top: insets.top + 12, height: 40, alignItems: "center", justifyContent: "center" }}>
        <View accessible accessibilityLabel="CarXprt" style={[u.row, { gap: 7 }]}><View style={s.logo}><SvgXml xml={LOGO_ICON} width={21} height={21} /></View><SvgXml xml={toned(LOGO_WORD)} width={102} height={26} /></View>
        <View style={{ position: "absolute", left: 0 }}><Press onPress={onMenu} label="Open menu"><Glass style={s.round} interactive tint={C.glass}><BurgerIcon /></Glass></Press></View>
      </View>

      <LinearGradient pointerEvents="none" colors={[C.clear, C.bg]} locations={[0, 0.24]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: low + 76 }} />
      <View style={[s.bar, { bottom: low }]}>
        {TABS.slice(0, 2).map((t) => <Tab key={t[1]} t={t} />)}
        <View style={{ width: 106, height: 46, alignItems: "center", justifyContent: "center" }}>
          <View style={[s.voice, { width: voice ? 97 : 106 }]}>
            {voice ? (
              <AView key="on" entering={FadeIn.duration(180)} style={s.halves}><Voice onEnd={() => onVoice(false)} /></AView>
            ) : (
              <AView key="off" entering={FadeIn.duration(180)} style={s.halves}>
                <Half label="Search"><MenuIcon n="search" size={21} w={2} color={C.onLime} /></Half>
                <View style={{ width: 1.75, height: 34, backgroundColor: C.onLime }} />
                <Half label="Speak to CarXprt" onPress={() => onVoice(true)}><MenuIcon n="voice" size={24} w={1.75} color={C.onLime} /></Half>
              </AView>
            )}
          </View>
        </View>
        {TABS.slice(2).map((t) => <Tab key={t[1]} t={t} />)}
      </View>

      {invite.open && (
        <AView entering={ZoomIn.duration(260).delay(500)} exiting={ZoomOut.duration(160)} style={{ position: "absolute", right: 16, width: 300, bottom: low + 46 + 27 }}>
          <View style={s.invite}>
          <View style={s.fresh}><T s={12} m lh={16} c={C.onLime}>New</T></View>
          <T m lh={20} style={{ marginTop: 8 }}>Already own a car?</T>
          <T s={13} lh={18} c={C.grey} style={{ marginTop: 6 }}>Owner mode looks after it: service on time, what it costs you, and parts that fit.</T>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <Press label="Try Owner mode" scale={0.98} onPress={() => { invite.close(); onOwner(); }} outer={{ flex: 1 }}><View style={[s.small, { backgroundColor: C.lime }]}><T s={14} m lh={18} c={C.onLime}>Try Owner mode</T></View></Press>
            <Press label="Not now" scale={0.98} onPress={invite.close} outer={{ flex: 1 }}><View style={[s.small, { borderWidth: 1, borderColor: C.edge }]}><T s={14} m lh={18}>Not now</T></View></Press>
          </View>
          </View>
        </AView>
      )}
    </View>
  );
}

const Head = ({ t, mt }: { t: string; mt: number }) => (
  <View style={[u.between, { height: 44, marginTop: mt, marginBottom: 2, paddingLeft: 16, paddingRight: 16 }]}>
    <T s={20} lh={24} style={{ letterSpacing: -0.2 }}>{t}</T>
    <Press label={`See all: ${t}`}><View style={[u.row, { height: 44, gap: 4, paddingLeft: 22 }]}><T s={14} lh={18} c={C.grey}>See all</T><G n="next" size={16} color={C.grey} /></View></Press>
  </View>
);
// only Home has a page so far
const Tab = ({ t: [icon, label] }: { t: [MenuIconName, string] }) => {
  const on = icon === "home";
  return (
    <Press label={label} selected={on} outer={{ flex: 1 }}>
      <View style={{ height: 46, alignItems: "center", gap: 4 }}>
        <View style={[s.dot, on && { backgroundColor: C.lime }]}><MenuIcon n={icon} size={20} color={on ? C.onLime : C.grey} /></View>
        <T s={12} m={on} lh={16} c={on ? C.ink : C.grey}>{label}</T>
      </View>
    </Press>
  );
};
const Half = ({ label, onPress, children, bg }: { label: string; onPress?: () => void; children: ReactNode; bg?: string }) => <Press label={label} onPress={onPress} outer={[{ flex: 1 }, !!bg && { backgroundColor: bg, borderTopRightRadius: 22, borderBottomRightRadius: 22 }]}><View style={{ height: 44, alignItems: "center", justifyContent: "center" }}>{children}</View></Press>;
function Voice({ onEnd }: { onEnd: () => void }) {
  const [off, setOff] = useState(false);
  return (
    <>
      <Half label={off ? "Unmute" : "Mute"} onPress={() => setOff(!off)}><MenuIcon n={off ? "micOff" : "mic"} size={19} w={2} color={C.onLime} /></Half>
      <Half label="End voice" onPress={onEnd} bg="#FF0000"><MenuIcon n="close" size={19} w={2} color="#FFF" /></Half>
    </>
  );
}

// "Already own a car?" comes up once, the first time you're here without a car
const KEPT = "carxprt.buyer.1";
function useInvite(carless: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!carless) return setOpen(false);
    let gone = false;
    AsyncStorage.getItem(KEPT).then((v) => { if (gone || v) return; setOpen(true); AsyncStorage.setItem(KEPT, "1").catch(() => {}); }).catch(() => {});
    return () => { gone = true; };
  }, [carless]);
  return { open, close: () => setOpen(false) };
}
export const forgetInvite = () => { AsyncStorage.removeItem(KEPT).catch(() => {}); };

const s = styled(() => StyleSheet.create({
  card: { borderRadius: 36, borderCurve: "continuous", backgroundColor: C.surface },
  btn: { height: 48, borderRadius: 14, borderCurve: "continuous", flexDirection: "row", alignItems: "center", justifyContent: "center" },
  tile: { width: 72, height: 72, borderRadius: 20, borderCurve: "continuous", backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  pill: { height: 26, borderRadius: 13, paddingHorizontal: 10, justifyContent: "center", backgroundColor: C.lime },
  open: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  photo: { width: 284, height: 190, borderRadius: 28, borderCurve: "continuous" },
  seller: { position: "absolute", left: 20, top: 20, height: 30, borderRadius: 15, paddingLeft: 10, paddingRight: 12, flexDirection: "row", alignItems: "center", gap: 6 },
  save: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  logo: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", left: 0, right: 0, height: 46, paddingHorizontal: 8, flexDirection: "row", gap: 4 },
  dot: { width: 48, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  voice: { height: 44, borderRadius: 22, backgroundColor: C.lime },
  halves: { ...StyleSheet.absoluteFill, flexDirection: "row", alignItems: "center" },
  invite: { borderRadius: 18, borderCurve: "continuous", padding: 16, backgroundColor: twin("#FFFFFF", "#292929"), shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 15, shadowOffset: { width: 0, height: 10 } },
  fresh: { alignSelf: "flex-start", borderRadius: 9, paddingHorizontal: 8, backgroundColor: C.lime },
  small: { height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
}));
