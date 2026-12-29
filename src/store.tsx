import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { carName } from "./carNames";

/* Your cars, and the full screens that open over the app (Add a car, Edit car, the profiles, Activity, the report,
   the map). Front-end only: nothing is saved between launches. */

export type Car = {
  id: number;
  name: string; // what the app calls it, worked out by carName from all your cars. Never set it: set `own`
  own?: string; // the name you typed in Edit car
  make: string; model: string; trim: string; year: string; color: string; hex: string;
  plate: string; state: string; vin: string; miles: number | null; img: "taycan" | "garage" | "highlander" | null;
  rental?: boolean;
  full: boolean; // the car's own app is connected, so every widget has data
  // how you drive
  drive: number; monthly: number; braking: number;
  // how you like to book
  dealer: string; city: string; days: boolean[]; time: number; visit: number; limit: number; auto: boolean;
};
const PROFILE = { drive: 2, monthly: 1, braking: 1, dealer: "Riverside Porsche", city: "Alexandria, VA · 2.4 mi away", days: [true, true, true, true, true, false, false], time: 0, visit: 0, limit: 500, auto: true };
export const DRIVE = ["City", "Highway", "Mixed"];
export const MONTHLY = ["Under 500", "500 to 1k", "1k to 2k", "Over 2k"];
export const MONTHLY_MI = [400, 750, 1500, 2500];
export const BRAKING = ["Gentle", "Normal", "Hard"];
export const VISIT = ["Loaner car", "Wait there", "Ride home"];
export const TIMES = [["Morning", "8 to 11"], ["Midday", "11 to 2"], ["Afternoon", "2 to 5"]];
export const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

const CARS: Car[] = [
  { id: 1, make: "Porsche", name: "", model: "Taycan", trim: "4S", year: "2024", color: "Volcano Grey", hex: "#46484C", plate: "TYC 4821", state: "Virginia", vin: "4821", miles: 18420, img: "taycan", full: true, ...PROFILE },
  { id: 2, make: "Toyota", name: "", model: "Highlander", trim: "", year: "2022", color: "Silver", hex: "#B9BCC0", plate: "", state: "Virginia", vin: "", miles: 31200, img: "highlander", full: false, ...PROFILE, dealer: "Not set yet", city: "I’ll ask when you first book" },
  { id: 3, make: "Honda", name: "", model: "Civic", trim: "", year: "2019", color: "", hex: "", plate: "", state: "Virginia", vin: "", miles: null, img: null, full: false, ...PROFILE, dealer: "Not set yet", city: "I’ll ask when you first book" },
];

export type Route = "photo" | "doc" | "connect" | "list";
export type Screen =
  | { k: "add"; route?: Route; link?: number; rental?: boolean } // link: connect the app of a car you already have
  | { k: "edit"; id: number } | { k: "booking" | "driving"; id?: number } | { k: "activity" }
  | { k: "report" } | { k: "finder"; for: number | "chat" }
  | { k: "connectors" } | { k: "task"; id: TaskId } | { k: "freeTrial" } | { k: "plans" } | { k: "subscription" }
  | { k: "aiShare" } | { k: "parked" }; // asked once each, right before the first chat and the first booking

// "trial": the free week is running. "ended": it ran out, so bookings, calls, Live mode and new tasks are locked
// "none": you said not now to the free week when you got started
export type Plan = "trial" | "ended" | "paid" | "none";
export type TaskId = "tire" | "brake" | "insurance" | "registration" | "rotation";
export type Task = { id: TaskId; state: "needs" | "running" | "ready" | "done"; line: string };
const TASKS: Task[] = [
  { id: "tire", state: "needs", line: "Approve the $480 quote" },
  { id: "brake", state: "running", line: "Step 2 of 4 · Comparing prices" },
  { id: "insurance", state: "running", line: "Comparing 3 quotes · in background" },
  { id: "registration", state: "ready", line: "Due Mar 31" },
  { id: "rotation", state: "done", line: "Booked for Dec 3" },
];

function useStore() {
  const [raw, setCars] = useState(CARS);
  const cars = useMemo(() => raw.map((c) => ({ ...c, name: carName(c, raw) })), [raw]);
  const [curId, setCurId] = useState(1);
  const [stack, setStack] = useState<(Screen & { key: number })[]>([]);
  const [plan, setPlan] = useState<Plan>("trial");
  const [yearly, setYearly] = useState(true);
  const [cancelled, setCancelled] = useState(false); // the trial runs out without a charge
  const [tasks, setTasks] = useState(TASKS);
  const [failed, setFailed] = useState(false); // some My car cards didn't load
  const [due, setDue] = useState(false); // the registration runs out in 3 weeks
  const [intro, setIntro] = useState(true); // Get started is showing
  const [setup, setSetup] = useState<"open" | "folded" | null>(null); // the booking choices waiting on Home after Get started
  const [days, setDays] = useState(4); // of the free week
  const [aiOk, setAiOk] = useState(true);
  const [parkedOk, setParkedOk] = useState(true);
  const [who, setWho] = useState("Sam");
  const [introRun, setIntroRun] = useState(0);
  const [owner, setOwner] = useState({ n: 0, back: false }); // who just came in: someone new, or you signing in again
  const [dayOff, setDayOff] = useState(false); // prototype only: as if you hadn’t opened the app for a day
  const key = useRef(1);
  const car = cars.find((c) => c.id === curId) ?? null;
  return {
    cars, car, setCurId, stack, plan, setPlan, ended: plan === "ended", locked: plan === "ended" || plan === "none", yearly, setYearly, cancelled, setCancelled, failed, setFailed, due, setDue,
    owner, dayOff, setDayOff, setup, setSetup, days, aiOk, setAiOk, parkedOk, setParkedOk, who,
    // Get started is done: this is your car now, fresh, so it still has everything to learn. null: you have no car yet
    finish: (p: Partial<Car> | null, plan: Plan, name: string) => {
      setCars(p ? [{ ...CARS[0], ...p, id: 1 }] : []); setCurId(1); setPlan(plan); setWho(name); setDays(7); setCancelled(false); setTasks(TASKS); setStack([]);
      setSetup(p && plan === "trial" ? "open" : null); setAiOk(!p); setParkedOk(!p); setIntro(false); setOwner((o) => ({ n: o.n + 1, back: false }));
    },
    // signing in: your car as you left it
    back: () => { setCars(CARS); setCurId(1); setPlan("trial"); setDays(4); setSetup(null); setAiOk(true); setParkedOk(true); setIntro(false); setOwner((o) => ({ n: o.n + 1, back: true })); },
    intro, introRun, startIntro: () => { setIntroRun((n) => n + 1); setIntro(true); }, endIntro: () => setIntro(false),
    tasks, setTask: (id: TaskId, state: Task["state"], line: string) => setTasks((l) => (l.some((t) => t.id === id) ? l.map((t) => (t.id === id ? { id, state, line } : t)) : [...l, { id, state, line }])),
    reset: () => { setCars(CARS); setCurId(1); setPlan("trial"); setCancelled(false); setTasks(TASKS); setSetup(null); setDays(4); setAiOk(true); setParkedOk(true); setWho("Sam"); setFailed(false); setDue(false); setStack([]); },
    update: (id: number, p: Partial<Car>) => setCars((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c))),
    add: (p: Partial<Car>) => {
      const id = Math.max(0, ...cars.map((c) => c.id)) + 1;
      setCars((l) => [...l, { ...CARS[2], ...p, id }]); setCurId(id);
      return id;
    },
    remove: (id: number) => {
      const left = cars.filter((c) => c.id !== id);
      setCars(left); if (id === curId) setCurId(left[0]?.id ?? 0);
    },
    push: (s: Screen) => setStack((l) => [...l, { ...s, key: key.current++ }]),
    pop: () => setStack((l) => l.slice(0, -1)),
    clear: () => setStack([]),
  };
}
export type Store = ReturnType<typeof useStore>;
const Ctx = createContext<Store | null>(null);
export const useCars = () => useContext(Ctx)!;
export function CarsProvider({ children }: { children: ReactNode }) {
  const v = useStore();
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export const fullName = (c: Car) => [c.year, c.make, c.model, c.trim].filter(Boolean).join(" ");
// what a car needs to run on: the battery widgets only suit electric ones
export const isEv = (c: Car) => c.make === "Tesla" || /taycan|macan|i4|ix|e-tron|eqe|ariya|ev6|ioniq|ex30/i.test(c.model);
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
export const whenText = (c: Car) => {
  const d = c.days, week = d.slice(0, 5).every(Boolean), end = d[5] || d[6], part = ["mornings", "middays", "afternoons"][c.time];
  return week && !end ? `Weekday ${part}` : d.every(Boolean) ? `Any day, ${part}` : `${d.filter(Boolean).length} days, ${part}`;
};
