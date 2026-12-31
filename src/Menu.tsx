import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { FadeIn, FadeOut } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AView, View } from "./Box";
import { Glass } from "./Glass";
import { G, type GlyphName } from "./Glyph";
import { MenuIcon, type MenuIconName } from "./menuIcons";
import { Press } from "./Press";
import { ProgressiveBlur } from "./ProgressiveBlur";
import { LOGO_ICON, LOGO_WORD, toned } from "./svgs";
import { initials, useCars } from "./store";
import { C, F, styled } from "./theme";

/* The side menu (Figma 1690:20772): logo and search, the places, then Switch to Buyer and the account. Search looks
   through your chats (1908:8606); the buyer side has its own rows (1895:8265). */

export type Place = "home" | "ask" | "live" | "events" | "car" | "connectors";
// the two about your car carry its name, whichever one is showing
const places = (name?: string): [Place, MenuIconName, string][] => [
  ["home", "home", "Home"], ["ask", "voice", `Ask ${name ?? "CarXprt"}`], ["live", "live", "Live"], ["events", "events", "Events"], ["car", "car", `Your ${name ?? "car"}`], ["connectors", "plug", "Connectors"],
];
const BUYING: { icon: GlyphName; label: string; n: number }[] = [{ icon: "priceTag", label: "Your deals", n: 2 }, { icon: "car", label: "Saved cars", n: 12 }, { icon: "search", label: "Saved searches", n: 3 }];
const CHATS = [
  ["Brake pad quotes", "Riverside Porsche quoted $640"], ["Booking the 20k service", "They can check the brakes too"], ["Squeak when stopping", "Your front brakes are at 3 mm"],
  ["Wheel alignment receipt", "Saved to your records"], ["Is a tire rotation due yet?", "Yes, in 1,200 miles"], ["Frunk won’t open all the way", "The latch may need cleaning"],
];

export function Menu({ open, width, onClose, onPlace, onChat, onAccount, onStates }: { open: boolean; width: number; onClose: () => void; onPlace: (to: Place) => void; onChat: () => void; onAccount: () => void; onStates: () => void }) {
  const { car, me } = useCars();
  const insets = useSafeAreaInsets();
  const [finding, setFinding] = useState(false);
  const [buyer, setBuyer] = useState(false);
  const headH = insets.top + 8 + 40 + 16; // the pinned logo row and the space under it
  useEffect(() => { if (!open) setFinding(false); }, [open]);
  return (
    <View style={[s.root, { width }]}>
      {finding ? <Search top={insets.top + 8} onChat={onChat} onStop={() => setFinding(false)} /> : (
        <AView entering={FadeIn.duration(180)} exiting={FadeOut.duration(100)} style={{ flex: 1, marginHorizontal: -24 }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: headH, paddingBottom: insets.bottom + 90, paddingHorizontal: 24 }} showsVerticalScrollIndicator={false} scrollIndicatorInsets={{ top: headH }}>
            <AView key={buyer ? "buy" : "own"} entering={FadeIn.duration(220)} style={buyer ? s.places : s.rows}>
              {buyer ? BUYING.map(({ icon, label, n }) => (
                <Press key={label} scale={0.98} label={`${label}, ${n}`} onPress={onClose}><View style={s.line}><View style={s.place}><G n={icon} size={icon === "car" ? 21 : 24} /><Text style={s.placeText}>{label}</Text></View><Text style={s.count}>{n}</Text></View></Press>
              )) : places(car?.name).map(([to, icon, label]) => (
                <Press key={to} scale={0.98} label={label} onPress={() => onPlace(to)}><View style={s.item}><MenuIcon n={icon} /><Text style={[s.placeText, { flex: 1 }]} numberOfLines={1}>{label}</Text></View></Press>
              ))}
            </AView>
          </ScrollView>

          {/* the logo and search stay put; the list slides away under a blur that thins out to nothing, so it has no edge */}
          <ProgressiveBlur height={headH + 32} tint={C.surface} />
          <View style={[s.pinned, { height: headH, paddingTop: insets.top + 8 }]}>
            <View style={s.top}>
              <View style={s.logo}>
                <View style={s.logoIcon}><SvgXml xml={LOGO_ICON} width={21} height={21} /></View>
                <SvgXml xml={toned(LOGO_WORD)} width={102} height={26} />
              </View>
              <Press label="Search chats" onPress={() => setFinding(true)}><Glass style={s.round} interactive tint={C.glass}><G n="search" size={24} /></Glass></Press>
            </View>
          </View>

          <View style={[s.foot, { bottom: insets.bottom + 8 }]}>
            <Press onPress={() => setBuyer(!buyer)} label={buyer ? "Switch to Owner" : "Switch to Buyer"}>
              <Glass style={s.newBtn} interactive tint={C.ink}><G n={buyer ? "key" : "priceTag"} size={20} color={C.onInk} /><Text style={[s.newText, { color: C.onInk }]}>{buyer ? "Switch to Owner" : "Switch to Buyer"}</Text></Glass>
            </Press>
            <Press label="Account" onPress={onAccount} onLongPress={onStates}>
              <Glass style={s.avatar} interactive tint={C.avatar}>{me.photo ? <Image source={{ uri: me.photo }} style={s.avatar} contentFit="cover" /> : <Text style={s.avatarText}>{initials(me.name)}</Text>}</Glass>
            </Press>
          </View>
        </AView>
      )}
    </View>
  );
}

function Search({ top, onChat, onStop }: { top: number; onChat: () => void; onStop: () => void }) {
  const [q, setQ] = useState("");
  const input = useRef<any>(null);
  useEffect(() => { const t = setTimeout(() => input.current?.focus(), 220); return () => clearTimeout(t); }, []);
  const w = q.trim().toLowerCase();
  const hits = CHATS.filter((c) => c.join(" ").toLowerCase().includes(w));
  // the word you typed stands out in the line under the title
  const mark = (t: string) => { const i = w ? t.toLowerCase().indexOf(w) : -1; if (i < 0) return t; const e = i + (t.slice(i).match(/^[\w’$]+/)?.[0].length ?? w.length); return <>{t.slice(0, i)}<Text style={{ ...F.medium, color: C.ink }}>{t.slice(i, Math.max(e, i + w.length))}</Text>{t.slice(Math.max(e, i + w.length))}</>; };
  return (
    <AView entering={FadeIn.duration(180)} exiting={FadeOut.duration(100)} style={{ flex: 1, paddingTop: top }}>
      <View style={s.field}>
        <View style={{ width: 18 }}><G n="search" size={18} /></View>
        <TextInput ref={input} value={q} onChangeText={setQ} placeholder="Search chats" placeholderTextColor={C.grey} autoCorrect={false} autoCapitalize="none" returnKeyType="search" accessibilityLabel="Search chats" selectionColor={C.ink} style={{ flex: 1, minWidth: 0, height: 44, padding: 0, ...F.regular, fontSize: 16, color: C.ink }} />
        <Press label={q ? "Clear" : "Close search"} onPress={() => (q ? setQ("") : onStop())}><View style={{ width: 32, height: 44, alignItems: "center", justifyContent: "center" }}><G n="close" size={16} /></View></Press>
      </View>
      <Text style={[s.sub, { marginTop: 32, marginBottom: 32 }]}>{hits.length ? `${hits.length} ${hits.length === 1 ? "chat" : "chats"}` : `Nothing about “${q.trim()}”`}</Text>
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
        {hits.map(([t, line], i) => <Press key={t} scale={0.98} label={t} onPress={onChat}><View style={[s.hit, i === 0 && { backgroundColor: C.soft }]}><Text style={s.hitText} numberOfLines={1}>{t}</Text><Text style={s.sub} numberOfLines={1}>{mark(line)}</Text></View></Press>)}
      </ScrollView>
    </AView>
  );
}

const s = styled(() => StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24, backgroundColor: C.surface },
  pinned: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: 24 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  logo: { flexDirection: "row", alignItems: "center", gap: 7 },
  logoIcon: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.lime, alignItems: "center", justifyContent: "center" },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  places: { marginTop: 18, gap: 20 },
  rows: { marginTop: 16, gap: 4 },
  item: { height: 48, flexDirection: "row", alignItems: "center", gap: 16 },
  line: { height: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  count: { ...F.regular, fontSize: 16, lineHeight: 22, color: C.grey, paddingRight: 8 },
  field: { height: 44, borderRadius: 22, backgroundColor: C.soft, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 16, paddingRight: 8 },
  sub: { ...F.regular, fontSize: 14, lineHeight: 18, color: C.grey },
  hit: { height: 68, borderRadius: 12, paddingHorizontal: 12, justifyContent: "center", gap: 2 },
  hitText: { ...F.medium, fontSize: 16, lineHeight: 22, color: C.ink },
  place: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 6 },
  placeText: { ...F.medium, fontSize: 20, color: C.ink },
  foot: { position: "absolute", left: 24, right: 24, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  newBtn: { height: 50, paddingHorizontal: 19, borderRadius: 25, flexDirection: "row", alignItems: "center", gap: 7 },
  newText: { ...F.medium, fontSize: 16, lineHeight: 22, color: C.ink, letterSpacing: -0.08 },
  avatar: { width: 51, height: 51, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  avatarText: { ...F.medium, fontSize: 16, color: "#FFFFFF" },
}));
