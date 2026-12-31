import { View } from "./Box";
import { Check, Share as ShareIcon } from "./sheetIcons";
import { Share } from "react-native";
import { H1, Btn, CarPic, Panel, Round, T, TopBar, u } from "./ui";
import { Page } from "./AddCarKit";
import { fullName, num, useCars } from "./store";
import { C, twin } from "./theme";

/* The full report after "Analyse my car" (Figma M3): what needs you, what's coming, what's fine */

export function Report({ insured, onBook, onUpdate, onSort }: { insured: boolean; onBook: () => void; onUpdate: () => void; onSort: () => void }) {
  const { car, pop } = useCars();
  if (!car) return null;
  const miles = car.miles == null ? "" : `${num(car.miles)} mi`;
  const tile = (bg: string, t: string, a: string, b: string, btn: string, ink: boolean, on: () => void) => (
    <View key={t} style={{ flex: 1, height: 168, borderRadius: 24, backgroundColor: bg, padding: 16 }}>
      <T m lh={20}>{t}</T><T s={13} lh={18} c={C.grey} style={{ marginTop: 3 }}>{a}</T><T s={18} m lh={24} style={{ marginTop: 10 }}>{b}</T>
      <View style={{ marginTop: "auto" }}><Btn h={44} tone={ink ? "main" : "line"} label={btn} onPress={on} /></View>
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <Page foot={<Btn label="Sort these out with me" onPress={onSort} />}>
        <View style={u.between}>
          <View style={{ flex: 1, gap: 4 }}><H1>{car.name} report</H1><T s={15} lh={20} c={C.grey}>{fullName(car)}</T><T s={15} lh={20} c={C.grey}>{miles}</T></View>
          <CarPic img={car.img} w={car.img === "taycan" ? 160 : 120} />
        </View>
        <T s={18} m lh={24} style={{ marginTop: 22, marginBottom: 12 }}>Needs you now</T>
        <View style={{ flexDirection: "row", gap: 10 }}>
          {tile(C.surface, "Brake pads", "Due in about 2 days", "Est. $640", "Book it", true, onBook)}
          {tile(C.surface, "Insurance card", insured ? "Renews Nov 30, 2026" : "Expired Nov 30", "GEICO", insured ? "Updated" : "Update", false, onUpdate)}
        </View>
        <T s={18} m lh={24} style={{ marginTop: 24, marginBottom: 12 }}>Coming up</T>
        <Panel style={{ paddingHorizontal: 18, paddingVertical: 4 }}>
          {([["20k service", "In 1,580 miles", 0.92], ["Registration", "Renews Mar 31", 0.7]] as const).map(([t, w, v], i) => (
            <View key={t} style={{ paddingVertical: 14, gap: 10, borderTopWidth: i ? 1 : 0, borderColor: C.hair }}>
              <View style={u.between}><T s={15} m lh={20}>{t}</T><T s={13} lh={18} c={C.grey}>{w}</T></View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: twin("#E6E6E6", "#3B3B3B"), overflow: "hidden" }}><View style={{ height: 6, borderRadius: 3, width: `${v * 100}%`, backgroundColor: C.ink }} /></View>
            </View>
          ))}
        </Panel>
        <T s={18} m lh={24} style={{ marginTop: 24, marginBottom: 12 }}>Looks fine</T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {["No open recalls", "Battery", "Tires"].map((t) => <View key={t} style={[u.pill, { height: 36, backgroundColor: C.surface }]}><Check size={14} color={C.ink} strokeWidth={2.25} /><T s={14} lh={18}>{t}</T></View>)}
        </View>
        <T s={14} lh={20} c={C.grey} style={{ marginTop: 18, marginBottom: 8 }}>Not checked: past service. Connect Carfax to add it.</T>
      </Page>
      <TopBar onBack={pop} right={<Round Icon={ShareIcon} label="Share report" onPress={() => { Share.share({ message: `${car.name} report: brake pads due in about 2 days (est. $640), insurance card expired Nov 30, 20k service in 1,580 miles.` }).catch(() => {}); }} />} />
    </View>
  );
}
