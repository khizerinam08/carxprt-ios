import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet } from "./Overlays";
import { Toggle } from "./Profiles";
import { Press } from "./Press";
import { useCars } from "./store";
import { C } from "./theme";
import { SOFT, T, u } from "./ui";

/* Prototype only, not in Figma: hold the account button in the menu to see the states you can't get to by tapping */
export function StatesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useCars();
  const insets = useSafeAreaInsets();
  const rows: [string, boolean, () => void][] = [
    ["Free trial has ended", store.ended, () => store.setPlan(store.ended ? "trial" : "ended")],
    ["Registration due soon", store.due, () => store.setDue(!store.due)],
    ["Some cards didn’t load", store.failed, () => store.setFailed(!store.failed)],
    ["Away from the app for a day", store.dayOff, () => store.setDayOff(!store.dayOff)],
    ["No cars yet", !store.car, () => (store.car ? [...store.cars].forEach((c) => store.remove(c.id)) : store.reset())],
  ];
  return (
    <Sheet open={open} onClose={onClose}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 12, gap: 16 }}>
        <View style={{ gap: 6 }}><T s={24} m lh={28}>Prototype states</T><T lh={22} c={C.grey}>Not part of the app. For looking at screens you can’t reach by tapping. Version: Dec 28, new chat every time.</T></View>
        <View style={{ borderRadius: 20, backgroundColor: SOFT, paddingHorizontal: 16 }}>
          {rows.map(([t, on, flip], i) => <Press key={t} scale={0.98} label={t} onPress={flip}><View style={[u.between, { height: 56, borderTopWidth: i ? 1 : 0, borderColor: "#E4E4E4" }]}><T lh={22}>{t}</T><Toggle on={on} /></View></Press>)}
        </View>
        {([["Replay Get started", store.startIntro], ["Start over", store.reset]] as const).map(([t, on]) => <Press key={t} scale={0.98} label={t} onPress={() => { onClose(); setTimeout(on, 280); }}><View style={[u.btn, { height: 48, borderRadius: 14, backgroundColor: SOFT }]}><T m lh={22}>{t}</T></View></Press>)}
      </View>
    </Sheet>
  );
}
