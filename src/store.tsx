import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { carName } from "./carNames";
import { REPEATS, type Repeat } from "./repeats";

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
  dealer: string; city: string; days: boolean[]; time: number; visit: number; limit: number; auto: boolean; ahead: number; times?: number[]; // times: the parts of the day, if you picked more than one. auto: it may book by itself, up to this many days ahead
};
const PROFILE = { drive: 2, monthly: 1, braking: 1, dealer: "Riverside Porsche", city: "Alexandria, VA · 2.4 mi away", days: [true, true, true, true, true, false, false], time: 0, visit: 0, limit: 500, auto: false, ahead: 14 };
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
  | { k: "settings" } | { k: "repeat"; id: string } | { k: "paperwork"; open?: string } | { k: "handle" } | { k: "pay"; mode: "card" | "link" | "official" | "youtube" } | { k: "shares" } | { k: "account" } | { k: "aiShare" } | { k: "parked" }
  | { k: "site"; at: "fill" | "agree" | "person" | "book"; you?: boolean; task: TaskId; visit?: { where: string; when: string; stay: string } }; // asked once each, right before the first chat and the first booking

// you. The same name, email and phone go on every booking and form
export type Me = { name: string; email: string; phone: string; via: "Apple" | "Google" | "Email"; photo?: string };
const ME: Me = { name: "John Carter", email: "john@example.com", phone: "(703) 555-0147", via: "Apple" };
export const initials = (n: string) => { const w = n.trim().split(/\s+/); return ((w[0]?.[0] ?? "") + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };

// "trial": the free week is running. "ended": it ran out, so bookings, calls, Live mode and new tasks are locked
// "none": you said not now to the free week when you got started
export type Plan = "trial" | "ended" | "paid" | "none";
export type TaskId = "tire" | "registration" | "recall" | "brake" | "toll" | "filter" | "rotation" | "fluid" | "battery";
// at: how far along, 0 to 1. end: the pill on a finished one. news: how its banner says it
// when: the time of a visit it booked, "Tue, Dec 9 · 9:30 AM". stay: what you do meanwhile. until: their page only waits so long. scene: what stopped it (bills.ts)
type More = { at?: number; end?: string; news?: string; when?: string; stay?: string; until?: number; scene?: string };
export type Task = { id: TaskId; state: "needs" | "running" | "ready" | "done"; line: string } & More;
// which of its n steps it’s on
export const stepOf = (t?: Task, n = 4) => Math.min(n, Math.floor((t?.at ?? 0) * n) + 1);
// a visit it booked, and when: it's still to come, so it sits under Scheduled
export const bookedOn = (t?: Task) => (t?.state === "done" && t.line.startsWith("Booked for ") ? { day: t.line.slice(11), time: t.when?.split(" · ")[1] } : null);
const ORDER: TaskId[] = ["tire", "registration", "brake", "recall", "toll", "fluid", "battery", "filter", "rotation"];
// where the registration renewal has got to, in the words its row shows
export const REG = { check: "Check it before I send it", fill: "Filling in the DMV form", agree: "Your turn to agree", pay: "Ready to pay, $45" };
export const myTurn = () => ({ news: "Your turn on the DMV form", until: Date.now() + 7 * 60000 });
export const TOLL = "$12.40, due Jan 8";
export const CANCELED = { end: "Canceled" };
export const stopped = (t?: Task) => t?.end === CANCELED.end;
export const TASKS: Task[] = [
  { id: "tire", state: "needs", line: "Approve the $480 quote", news: "Approve $480 for tires" },
  { id: "registration", state: "needs", line: "Two answers left", news: "Registration needs two answers" },
  { id: "brake", state: "running", line: "Comparing prices", at: 0.25 },
  { id: "recall", state: "running", line: "Asking Porsche", at: 0.25 },
  { id: "toll", state: "running", line: "Looking up my plate", at: 0.4 },
  { id: "fluid", state: "ready", line: "Due by January 31" },
  { id: "battery", state: "done", line: "Passed on Nov 21" },
  { id: "rotation", state: "ready", line: "Due in 1,200 miles" },
];

// what a car can offer before its own app is connected
export const FIRST: Task[] = [{ id: "registration", state: "ready", line: "Due Mar 31" }, { id: "rotation", state: "ready", line: "Good to do every 6 months" }];
export const freshFor = (c?: Car | null) => (c?.full ? TASKS : FIRST);

/* What the car knows for filling in forms. Answered once, then used in every one. Numbers are only kept as their last 4 */
export type Papers = { license?: string; own?: string; home?: string; zip?: string; policy?: string; plate?: string; title?: string; vin?: string; ends?: string; street?: boolean; birth?: boolean; yearly?: number };
const PAPERS: Papers = { license: "7730", zip: "Alexandria, VA 22314", policy: "7731", title: "4821", birth: true, yearly: 9000 };
const RULES = { ins: true, card: 0, years: 0, mine: false, once: 0, due: true, link: 0, receipt: true }; // how it handles forms. mine: you chose the years yourself. once: years for this renewal only. link: 1 connected, 2 you’d rather type your card
const SHARES = { centers: false, dmv: false, tolls: true }; // true: it may share without asking
// the answers the DMV form still needs. It only asks about home if it knows where that was
export const openAnswers = (p: Papers) => (p.own ? 0 : 1) + (p.home || !p.zip ? 0 : 1);
export const answersLine = (n: number) => [REG.check, "One answer left", "Two answers left"][n];

const inOrder = (l: Task[]) => [...l].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

function useStore() {
  const [raw, setCars] = useState(CARS);
  const cars = useMemo(() => raw.map((c) => ({ ...c, name: carName(c, raw) })), [raw]);
  const [curId, setCurId] = useState(1);
  const [stack, setStack] = useState<(Screen & { key: number })[]>([]);
  const [plan, setPlan] = useState<Plan>("trial");
  const [yearly, setYearly] = useState(true);
  const [cancelled, setCancelled] = useState(false); // the trial runs out without a charge
  const [byCar, setBy] = useState<Record<number, Task[]>>({}); // each car has its own. Until something happens it’s the list it starts with
  const [repeats, setRepeats] = useState<Repeat[]>(REPEATS); // what it does again and again
  const [said, setSaid] = useState<{ t: string; undo: () => void } | null>(null); // what you just changed under Scheduled
  const [sched, setSched] = useState(0); // goes up to open Tasks at what’s scheduled
  const [papers, setP] = useState(PAPERS);
  const [rules, setR] = useState(RULES);
  const [shares, setS] = useState(SHARES);
  const [failed, setFailed] = useState(false); // some My car cards didn't load
  const [due, setDue] = useState(false); // the registration runs out in 3 weeks
  const [intro, setIntro] = useState(true); // Get started is showing
  const [setup, setSetup] = useState<"open" | "folded" | null>(null); // the booking choices waiting on Home after Get started
  const [days, setDays] = useState(4); // of the free week
  const [aiOk, setAiOk] = useState(true);
  const [parkedOk, setParkedOk] = useState(true);
  const [me, setM] = useState(ME), who = me.name.split(" ")[0]; // who: what the car calls you
  const [introRun, setIntroRun] = useState(0);
  const [owner, setOwner] = useState({ n: 0, back: false }); // who just came in: someone new, or you signing in again
  const [dayOff, setDayOff] = useState(false); // prototype only: as if you hadn’t opened the app for a day
  const [born, setBorn] = useState(0); // goes up when an account is deleted
  const key = useRef(1);
  const car = cars.find((c) => c.id === curId) ?? null;
  const tasks = byCar[curId] ?? freshFor(car), setTasks = (f: (l: Task[]) => Task[]) => setBy((b) => ({ ...b, [curId]: f(b[curId] ?? freshFor(car)) }));
  const [arrange, setArrange] = useState<{ id: string; last?: string; canceled?: boolean; edit?: boolean } | null>(null); // the Schedule sheet, and what it’s for
  return {
    cars, car, setCurId, stack, plan, setPlan, ended: plan === "ended", locked: plan === "ended" || plan === "none", yearly, setYearly, cancelled, setCancelled, failed, setFailed, due, setDue,
    papers, setPapers: (p: Papers) => setP((o) => ({ ...o, ...p })), owner, dayOff, setDayOff, setup, setSetup, days, aiOk, setAiOk, parkedOk, setParkedOk, who, me, setMe: (p: Partial<Me>) => setM((o) => ({ ...o, ...p })), born,
    // Get started is done: this is your car now, fresh, so it still has everything to learn. null: you have no car yet
    finish: (p: Partial<Car> | null, plan: Plan, me: Partial<Me> = {}) => {
      setCars(p ? [{ ...CARS[0], ...p, id: 1 }] : []); setCurId(1); setPlan(plan); setM({ ...ME, ...me }); setDays(7); setCancelled(false); setBy({}); setRepeats([]); setR(RULES); setS(SHARES); setP({}); setStack([]);
      setSetup(p && plan === "trial" ? "open" : null); setAiOk(!p); setParkedOk(!p); setIntro(false); setOwner((o) => ({ n: o.n + 1, back: false }));
    },
    // signing in: your car as you left it
    back: (via: Me["via"]) => { setM((o) => ({ ...o, via })); setRepeats(REPEATS); setP(PAPERS); setCars(CARS); setCurId(1); setPlan("trial"); setDays(4); setSetup(null); setAiOk(true); setParkedOk(true); setIntro(false); setOwner((o) => ({ n: o.n + 1, back: true })); },
    intro, introRun, startIntro: () => { setIntroRun((n) => n + 1); setIntro(true); }, endIntro: () => setIntro(false),
    repeats, setRepeats, said, setSaid, sched, showSched: () => setSched((n) => n + 1), rules, setRules: (p: Partial<typeof RULES>) => setR((o) => ({ ...o, ...p })), shares, setShares: (p: Partial<typeof SHARES>) => setS((o) => ({ ...o, ...p })),
    arrange, setArrange, dropTask: (id: TaskId) => setTasks((l) => l.filter((t) => t.id !== id)), putTask: (t: Task) => setTasks((l) => inOrder([...l.filter((x) => x.id !== t.id), t])),
    tasks, setTask: (id: TaskId, state: Task["state"], line: string, more?: More) => setTasks((l) => inOrder([...l.filter((t) => t.id !== id), { id, state, line, ...more }])),
    reset: () => { setRepeats(REPEATS); setR(RULES); setS(SHARES); setP(PAPERS); setCars(CARS); setCurId(1); setPlan("trial"); setCancelled(false); setBy({}); setSetup(null); setDays(4); setAiOk(true); setParkedOk(true); setM(ME); setFailed(false); setDue(false); setStack([]); },
    // your account is deleted: everything goes, and the app under Get started begins again
    wipe: () => { setM(ME); setP({}); setCars([]); setBy({}); setRepeats([]); setR(RULES); setS(SHARES); setPlan("none"); setYearly(true); setCancelled(false); setSetup(null); setFailed(false); setDue(false); setDayOff(false); setStack([]); setOwner({ n: 0, back: false }); setBorn((n) => n + 1); },
    update: (id: number, p: Partial<Car>) => setCars((l) => l.map((c) => (c.id === id ? { ...c, ...p } : c))),
    add: (p: Partial<Car>) => {
      const id = Math.max(0, ...cars.map((c) => c.id)) + 1;
      setCars((l) => [...l, { ...CARS[2], ...p, id }]); setCurId(id);
      return id;
    },
    remove: (id: number) => {
      const left = cars.filter((c) => c.id !== id);
      setCars((l) => l.filter((c) => c.id !== id)); if (id === curId) setCurId(left[0]?.id ?? 0);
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
