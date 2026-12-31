import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState, type ReactNode } from "react";
import { Keyboard, StyleSheet, TextInput, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { MenuView } from "@expo/ui/community/menu";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { View } from "./Box";
import { G, type GlyphName } from "./Glyph";
import { LOOKS, setLook, useLook } from "./look";
import { Button } from "./MyCarCards";
import { Sheet } from "./Overlays";
import { Press } from "./Press";
import { initials, useCars, type Me } from "./store";
import { C, F, styled, twin } from "./theme";
import { H1, T, TopBar, u, useTop } from "./ui";

/* Settings, your account and deleting it (Figma 2275:11495 and 2275:11703, its menu is iOS's own, 2150:11322, 2150:11431). Notifications, Privacy and data,
   Units, Help and About aren't designed yet, so those rows don't open anything. */

export function Face({ size, s }: { size: number; s: number }) {
  const { me } = useCars();
  const box = { width: size, height: size, borderRadius: size / 2 };
  return me.photo ? <Image source={{ uri: me.photo }} style={box} contentFit="cover" /> : <View style={[box, { backgroundColor: C.avatar, alignItems: "center", justifyContent: "center" }]}><T s={s} lh={Math.round(s * 1.2)} c="#FFF">{initials(me.name)}</T></View>;
}

// the page: its heading scrolls away under the back button
function Screen({ children }: { children: ReactNode }) {
  const { pop } = useCars();
  const top = useTop(), insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: insets.bottom + 20 }} showsVerticalScrollIndicator={false} alwaysBounceVertical={false} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>{children}</ScrollView>
      <LinearGradient pointerEvents="none" colors={[C.bg, C.bg, C.clear]} locations={[0, 0.8, 1]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: top }} />
      <TopBar onBack={() => { Keyboard.dismiss(); pop(); }} />
    </View>
  );
}
const Card = ({ children, style }: { children: ReactNode; style?: object }) => <View style={[z.card, style]}>{children}</View>;
const Two = ({ a, b }: { a: string; b: string }) => <View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1}>{a}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{b}</T></View>;
// `menu`: it opens a menu, not a page
const Line = ({ icon, t, v, line, menu }: { icon: GlyphName; t: string; v?: string; line?: boolean; menu?: boolean }) => (
  <View style={[u.row, { height: line ? 53 : 52, gap: 12 }, line && z.line]}><G n={icon} size={20} /><T m lh={22} style={{ flex: 1 }}>{t}</T>{v && <T lh={22} c={C.grey}>{v}</T>}{menu ? <G n="choose" size={16} color={C.grey} /> : <G n="next" size={16} />}</View>
);
const Row = (p: { icon: GlyphName; t: string; v?: string; line?: boolean }) => <Press label={p.v ? `${p.t}, ${p.v}` : p.t} scale={0.98}><Line {...p} /></Press>;

// iOS's own menu. The row's width is set here, since the menu sizes itself to what's inside it
function LookRow() {
  const look = useLook(), now = look ?? "System", { width } = useWindowDimensions(), w = width - 76;
  return (
    <MenuView style={{ width: w, height: 53 }} actions={LOOKS.map((l) => ({ id: l, title: l, state: l === now ? "on" as const : "off" as const }))}
      onPressAction={({ nativeEvent: { event } }) => { setTimeout(() => setLook(event as (typeof LOOKS)[number]), 250); /* the menu closes first */ }}>
      <View accessible accessibilityRole="button" accessibilityLabel={`Appearance, ${now}`} style={{ width: w }}><Line icon="appearance" t="Appearance" v={now} line menu /></View>
    </MenuView>
  );
}

export function Settings({ onCustomize, onSignOut }: { onCustomize: () => void; onSignOut: () => void }) {
  const { me, car, plan, days, yearly, cancelled, push } = useCars();
  const cost = yearly ? "$100 a year" : "$10 a month", left = `${days} ${days === 1 ? "day" : "days"} left`;
  const [name, line] = {
    trial: ["Free trial", cancelled ? `${left}, then it stops` : `${left}, then ${cost}`],
    paid: ["CarXprt for Owners", cost],
    ended: ["Trial ended", "Pick a plan to keep going"],
    none: ["No plan yet", "Your first week is free"],
  }[plan];
  return (
    <Screen>
      <H1>Settings</H1>
      <View style={{ gap: 16, marginTop: 22 }}>
        <Press label="Account" scale={0.98} onPress={() => push({ k: "account" })}><Card style={z.tall}><Face size={44} s={16} /><Two a={me.name} b={me.email} /><G n="next" size={16} /></Card></Press>
        <Card style={z.tall}><Two a={name} b={line} /><Press label="Manage" onPress={() => push({ k: "subscription" })}><View style={z.manage}><T s={14} m lh={18} c={C.onInk}>Manage</T></View></Press></Card>
        {car && <Press label={`Customize your ${car.name}`} scale={0.98} onPress={onCustomize}><Card style={z.tall}><G n="adjust" size={20} /><Two a={`Customize your ${car.name}`} b="Bookings, paperwork and driving" /><G n="next" size={16} /></Card></Press>}
        <Card style={{ paddingVertical: 6 }}><Row icon="reminder" t="Notifications" /><Row line icon="lock" t="Privacy and data" /><LookRow /><Row line icon="mileage" t="Units" v="Miles" /></Card>
        <Card style={{ paddingVertical: 6 }}><Row icon="help" t="Help and feedback" /><Row line icon="info" t="About CarXprt" /></Card>
        <Button label="Sign out" onPress={onSignOut} />
      </View>
    </Screen>
  );
}

const phone = (t: string) => { const n = t.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); return n.length === 10 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : null; };
const DETAILS: { k: "name" | "email" | "phone"; t: string; ok: (v: string) => string | null }[] = [
  { k: "name", t: "Name", ok: (v) => v || null }, { k: "email", t: "Email", ok: (v) => (/^\S+@\S+\.\S+$/.test(v) ? v : null) }, { k: "phone", t: "Phone", ok: phone },
];
// the pencil turns the line into a field, and the tick keeps what you typed. Left empty, it goes back to what it was
function Detail({ d, line }: { d: (typeof DETAILS)[number]; line: boolean }) {
  const { me, setMe } = useCars();
  const [v, setV] = useState<string | null>(null), was = me[d.k], good = v !== null && (!v.trim() || d.ok(v.trim()));
  const input = useRef<any>(null);
  const save = () => { if (!good) return; const next = v && d.ok(v.trim()); if (next) setMe({ [d.k]: next } as Partial<Me>); setV(null); Keyboard.dismiss(); };
  return (
    <View style={[u.row, { height: 67, gap: 12 }, line && z.line]}>
      <View style={{ flex: 1, gap: 2 }}>
        <T s={14} lh={18} c={C.grey}>{d.t}</T>
        {v === null ? <T m lh={22} c={was ? C.ink : C.grey} numberOfLines={1}>{was || "Not added yet"}</T>
          : <TextInput ref={input} autoFocus value={v} onChangeText={setV} onSubmitEditing={save} submitBehavior="submit" accessibilityLabel={d.t} selectionColor={C.ink} autoCorrect={false} autoCapitalize={d.k === "name" ? "words" : "none"} keyboardType={d.k === "email" ? "email-address" : d.k === "phone" ? "phone-pad" : "default"} returnKeyType="done" style={z.input} />}
      </View>
      <Press label={v === null ? `Edit ${d.t.toLowerCase()}` : `Save ${d.t.toLowerCase()}`} onPress={() => (v === null ? setV(was) : save())}>
        <View style={[z.tile, v !== null && good && { backgroundColor: C.ink }]}><G n={v === null ? "edit" : "check"} size={18} color={v === null ? C.ink : good ? C.onInk : twin("#9E9E9E", "#9A9A9A")} /></View>
      </Press>
    </View>
  );
}

export function Account({ onDelete }: { onDelete: () => void }) {
  const { me, setMe } = useCars();
  const insets = useSafeAreaInsets();
  const [sure, setSure] = useState(false);
  const photo = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.6 }).catch(() => null);
    if (r?.assets?.[0]) setMe({ photo: r.assets[0].uri });
  };
  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <H1>Account</H1>
        <T lh={22} c={C.grey} style={{ marginTop: 4 }}>I use these on bookings and forms.</T>
        <View style={{ alignItems: "center", gap: 12, marginTop: 24 }}>
          <Face size={88} s={28} />
          <Press label={me.photo ? "Change photo" : "Add a photo"} onPress={photo}><View style={z.photo}><T s={14} m lh={18}>{me.photo ? "Change photo" : "Add a photo"}</T></View></Press>
        </View>
        <View style={{ gap: 16, marginTop: 16 }}>
          <Card style={{ paddingVertical: 5 }}>{DETAILS.map((d, i) => <Detail key={d.k} d={d} line={i > 0} />)}</Card>
          <Card style={{ paddingVertical: 18, gap: 2 }}><T s={14} lh={18} c={C.grey}>You sign in with</T><T m lh={22}>{me.via}</T></Card>
          <Press label="Delete my account" scale={0.98} onPress={() => { Keyboard.dismiss(); setSure(true); }}><View style={z.btn}><T m lh={22} c={C.red}>Delete my account</T></View></Press>
        </View>
      </Screen>
      <Sheet open={sure} onClose={() => setSure(false)} dim={0.4}>
        <View style={{ paddingHorizontal: 20, paddingTop: 26, paddingBottom: insets.bottom + 6 }}>
          <T s={24} m lh={28}>Delete your account?</T>
          <T lh={22} c={C.grey} style={{ marginTop: 14, marginBottom: 14 }}>This deletes your cars, records and chats for good. Your plan is billed by Apple, so cancel it there too.</T>
          <View style={{ gap: 14 }}>
            <Button tone="main" label="Keep my account" onPress={() => setSure(false)} />
            <Press label="Yes, delete my account" scale={0.98} onPress={onDelete}><View style={[z.btn, { borderWidth: 1, borderColor: C.edge }]}><T m lh={22} c={C.red}>Delete my account</T></View></Press>
          </View>
        </View>
      </Sheet>
    </View>
  );
}

const z = styled(() => StyleSheet.create({
  card: { borderRadius: 24, borderCurve: "continuous", backgroundColor: C.surface, paddingHorizontal: 18 },
  tall: { height: 74, flexDirection: "row", alignItems: "center", gap: 12 },
  line: { borderTopWidth: 1, borderColor: C.div },
  manage: { height: 36, borderRadius: 18, backgroundColor: C.ink, paddingHorizontal: 16, justifyContent: "center" },
  tile: { width: 40, height: 40, borderRadius: 12, backgroundColor: C.soft, alignItems: "center", justifyContent: "center" },
  photo: { height: 36, borderRadius: 18, backgroundColor: C.surface, paddingHorizontal: 16, justifyContent: "center" },
  btn: { height: 48, borderRadius: 14, borderCurve: "continuous", backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  input: { ...F.medium, fontSize: 16, height: 22, padding: 0, color: C.ink },
}));
