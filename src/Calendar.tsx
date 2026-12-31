import { useEffect, useState } from "react";
import { View } from "./Box";
import { G } from "./Glyph";
import type { SheetId } from "./MyCarCards";
import { Press } from "./Press";
import { dayIn } from "./repeats";
import { bookedOn, useCars } from "./store";
import { C, twin } from "./theme";
import { T, u } from "./ui";

/* The dates the car keeps track of, and the month they sit in. Home, My car and the Events page all read from here, so
   they always say the same thing. Only real dates: work that goes by miles isn't on it until it's booked. */

// main: on the car's timeline and on Coming up. note: what it's waiting for. joins: done at another visit on the same day
export type Event = { y: number; m: number; d: number; t: string; at?: string; time?: string; src: string; sheet: SheetId; done?: string; main?: boolean; note?: string; joins?: boolean };
const EVENTS: Event[] = [
  { y: 2026, m: 8, d: 22, t: "Brake fluid", src: "Riverside Porsche", sheet: "records", done: "Changed, receipt saved", main: true },
  { y: 2026, m: 10, d: 17, t: "20k service", at: "Riverside Porsche", time: "9:00 AM", src: "Porsche Connect", sheet: "events", main: true },
  { y: 2026, m: 11, d: 10, t: "Recall check", at: "12V battery", time: "2:30 PM", src: "Carfax", sheet: "health" },
  { y: 2027, m: 2, d: 31, t: "Registration", src: "Virginia DMV", sheet: "papers", main: true },
  { y: 2027, m: 5, d: 14, t: "Insurance", src: "Policy ending 7731", sheet: "papers", main: true },
];
type Day = { y: number; m: number; d: number };
// the day the sample is on: Nov 12, 2026, or later once the trial is over or the registration is about to run out
const dayFor = (due: boolean, ended: boolean): Day => (due ? { y: 2027, m: 2, d: 10 } : ended ? { y: 2026, m: 11, d: 25 } : { y: 2026, m: 10, d: 12 });
export const useToday = () => { const { due, ended } = useCars(); return dayFor(due, ended); };
export const daysTo = (a: Day, b: Day) => Math.round((Date.UTC(b.y, b.m, b.d) - Date.UTC(a.y, a.m, a.d)) / 864e5);
export const inDays = (n: number) => (n <= 0 ? "Today" : n === 1 ? "Tomorrow" : n > 150 ? `In ${Math.floor(n / 30.4)} months` : `In ${n} days`);
// brake pads and the tire rotation are only on it once they're booked. This calendar is a year ahead of the task dates
export function useEvents(): Event[] {
  const { tasks, car, ended, due } = useCars(), today = dayFor(due, ended), list = [...EVENTS];
  const booked = (id: "brake" | "rotation", t: string, sheet: SheetId) => {
    const on = bookedOn(tasks.find((x) => x.id === id)), day = on && dayIn(on.day)?.split("-").map(Number);
    if (!on || !day) return false;
    const e: Event = { y: day[0] + 1, m: day[1] - 1, d: day[2], t, at: "Booked", time: on.time, src: car?.dealer ?? "", sheet, main: true }, same = EVENTS.find((x) => x.at && daysTo(x, e) === 0);
    list.push(same ? { ...e, at: `With my ${same.t}`, joins: true } : e);
    return true;
  };
  booked("rotation", "Tire rotation", "events");
  if (!booked("brake", "Brake pads", "brakes") && ended && !due) list.push({ y: 2026, m: 11, d: 29, t: "Brake pads", at: "Needs a plan", src: "Needs a plan", note: "needs a plan", sheet: "brakes", main: true });
  return list.map((e) => (!e.done && daysTo(today, e) < 0 ? { ...e, done: "Done" } : e)).sort((a, b) => daysTo(b, a) || Number(!!a.joins) - Number(!!b.joins));
}
// what's still to come, soonest first
export const useNext = () => useEvents().filter((e) => e.main && !e.done && !e.joins);
export const eventOn = (l: Event[], y: number, m: number, d: number) => l.find((e) => e.y === y && e.m === m && e.d === d);
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const mon = (m: number) => MONTHS[m].slice(0, 3);

// one month with arrows. `day` is the picked one; `quiet` means only the days with an event can be tapped
export function Calendar({ events = true, day = 0, quiet, gap = 12, onDay, onMove }: { events?: boolean; day?: number; quiet?: boolean; gap?: number; onDay: (y: number, m: number, d: number) => void; onMove?: (y: number, m: number) => void }) {
  const all = useEvents(), today = useToday(), cur = (today.y - 2026) * 12 + today.m, [mo, setMo] = useState(cur); // months counted from January 2026
  useEffect(() => setMo(cur), [cur]);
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
            const n = w * 7 + d + 1 - first, on = n === day, now = mo === cur && n === today.d, past = mo < cur || (mo === cur && n < today.d);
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
