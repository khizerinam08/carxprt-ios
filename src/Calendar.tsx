import { useState } from "react";
import { View } from "./Box";
import { G } from "./Glyph";
import type { SheetId } from "./MyCarCards";
import { Press } from "./Press";
import { dayIn } from "./repeats";
import { bookedOn, useCars } from "./store";
import { C, twin } from "./theme";
import { T, u } from "./ui";

/* The dates the car keeps track of, and the month they sit in. The Events card in My car and the Events page both read
   from here, so they always say the same thing. Today is Nov 12, 2026. */

export type Event = { y: number; m: number; d: number; t: string; at?: string; time?: string; src: string; sheet: SheetId; done?: string };
export const EVENTS: Event[] = [
  { y: 2026, m: 8, d: 22, t: "Brake fluid", src: "Riverside Porsche", sheet: "records", done: "Changed, receipt saved" },
  { y: 2026, m: 10, d: 14, t: "Brake pads", at: "Porsche FTL", time: "9:30 AM", src: "Porsche Connect", sheet: "brakes" },
  { y: 2026, m: 10, d: 17, t: "20k service", at: "Porsche FTL", time: "9:00 AM", src: "Porsche Connect", sheet: "events" },
  { y: 2026, m: 11, d: 10, t: "Recall check", at: "12V battery", time: "2:30 PM", src: "Carfax", sheet: "health" },
  { y: 2027, m: 2, d: 31, t: "Registration", src: "Virginia DMV", sheet: "papers" },
];
// the tire rotation is only on it once it's booked. This calendar is a year ahead of the task dates
export function useEvents(): Event[] {
  const { tasks, car } = useCars(), on = bookedOn(tasks.find((t) => t.id === "rotation")), day = on && dayIn(on.day)?.split("-").map(Number);
  if (!on || !day) return EVENTS;
  const e: Event = { y: day[0] + 1, m: day[1] - 1, d: day[2], t: "Tire rotation", at: "Booked", time: on.time, src: car?.dealer ?? "", sheet: "events" }, n = (x: Event) => x.y * 400 + x.m * 32 + x.d;
  return [...EVENTS, e].sort((a, b) => n(a) - n(b) || (a === e ? -1 : 1));
}
export const eventOn = (l: Event[], y: number, m: number, d: number) => l.find((e) => e.y === y && e.m === m && e.d === d);
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const mon = (m: number) => MONTHS[m].slice(0, 3);

// one month with arrows. `day` is the picked one; `quiet` means only the days with an event can be tapped
export function Calendar({ events = true, day = 0, quiet, gap = 12, onDay, onMove }: { events?: boolean; day?: number; quiet?: boolean; gap?: number; onDay: (y: number, m: number, d: number) => void; onMove?: (y: number, m: number) => void }) {
  const all = useEvents(), [mo, setMo] = useState(10); // months counted from January 2026
  const at = (n: number) => [2026 + Math.floor(n / 12), ((n % 12) + 12) % 12] as const;
  const [y, m] = at(mo), first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const move = (by: number) => { setMo(mo + by); onMove?.(...at(mo + by)); };
  return (
    <>
      <View style={u.between}><T s={18} m lh={24}>{MONTHS[m]} {y}</T>
        <View style={{ flexDirection: "row", gap: 4 }}>{([["back", -1, "Month before"], ["next", 1, "Month after"]] as const).map(([n, by, l]) => <Press key={n} label={l} onPress={() => move(by)}><View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: twin("#F5F5F5", C.soft), alignItems: "center", justifyContent: "center" }}><G n={n} size={18} /></View></Press>)}</View></View>
      <View style={{ flexDirection: "row", marginTop: gap, marginBottom: 8 }}>{["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <View key={i} style={{ flex: 1, alignItems: "center" }}><T s={12} lh={16} c={twin("#757575", "#9A9A9A")}>{d}</T></View>)}</View>
      {Array.from({ length: Math.ceil((first + days) / 7) }, (_, w) => (
        <View key={w} style={{ flexDirection: "row" }}>
          {[0, 1, 2, 3, 4, 5, 6].map((d) => {
            const n = w * 7 + d + 1 - first, on = n === day, now = mo === 10 && n === 12, past = mo < 10 || (mo === 10 && n < 12);
            if (n < 1 || n > days) return <View key={d} style={{ flex: 1 }} />;
            const e = events ? eventOn(all, y, m, n) : undefined;
            const face = (
              <View style={{ height: 44, alignItems: "center", justifyContent: "center" }}>
                <View style={[{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" }, now && { borderWidth: 1.5, borderColor: C.ink }, on && { backgroundColor: C.ink }]}><T m={now || on} lh={22} c={on ? C.onInk : past ? twin("#9E9E9E", "#6E6E6E") : C.ink}>{n}</T></View>
                {e && !on && <View style={{ position: "absolute", bottom: 2, width: 7, height: 7, borderRadius: 4, backgroundColor: C.lime, borderWidth: 1, borderColor: C.radioOn }} />}
              </View>
            );
            return quiet && !e ? <View key={d} style={{ flex: 1 }}>{face}</View> : <Press key={d} outer={{ flex: 1 }} label={`${MONTHS[m]} ${n}${e ? `, ${e.t}` : ""}`} onPress={() => onDay(y, m, n)}>{face}</Press>;
          })}
        </View>
      ))}
    </>
  );
}
