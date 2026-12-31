import type { GlyphName } from "./Glyph";

/* What the car does again and again (Figma 2125:12970 to 13680). Dates are plain days, "2026-02-02". */
export type Often = "Once" | "Every week" | "Every month" | "Every 3 months" | "When it’s due" | "Every 6 months" | "Every year";
export type Repeat = {
  id: string; car: number; icon: GlyphName; t: string;
  kind: "visit" | "form" | "check" | "mine"; // a visit it books, a form it sends, something it looks up, or one you made up
  book: boolean; // false: it only reminds you
  often: Often; next: string; where?: string; before: string;
  skipped?: string; // the day you skipped, so you can take it back
};
export const REPEATS: Repeat[] = [
  { id: "rotation", car: 1, icon: "tires", t: "Tire rotation", kind: "visit", book: true, often: "Every 6 months", next: "2026-02-02", where: "Riverside Porsche", before: "3 days before" },
  { id: "filter", car: 1, icon: "service", t: "Cabin filter", kind: "visit", book: true, often: "When it’s due", next: "2026-02-23", where: "Riverside Porsche", before: "3 days before" },
  { id: "registration", car: 1, icon: "dmv", t: "Registration renewal", kind: "form", book: true, often: "Every year", next: "2026-03-01", where: "Virginia DMV", before: "3 days before" },
  { id: "tolls", car: 1, icon: "highway", t: "Toll check", kind: "check", book: true, often: "Every week", next: "2025-12-15", where: "Virginia toll roads", before: "The same day" },
  { id: "mine-tire pressure", car: 1, icon: "tires", t: "Tire pressure", kind: "mine", book: false, often: "Every month", next: "2026-01-05", before: "The same day" },
];
export const NOW = "2025-12-08"; // the day the sample is on
export const BEFORE = ["The same day", "The day before", "3 days before", "1 week before"];
export const PLACES = ["Riverside Porsche", "Porsche Tysons", "Porsche Old Town"];
export const oftenFor = (r: Repeat): Often[] => (r.often === "Every week" || r.kind === "check" || r.kind === "mine" ? ["Every week", "Every month", "Every 6 months", "Every year"] : ["Once", ...(PLAN[r.id] ? ["When it’s due" as const] : []), "Every 3 months", "Every 6 months", "Every year"]);

/* What it can take care of again and again: how long each lasts, and how it says so */
type Plan = { icon: GlyphName; t: string; kind: Repeat["kind"]; months: number; why: string; tip: string; where?: string };
export const PLAN: Record<string, Plan> = {
  rotation: { icon: "tires", t: "Tire rotation", kind: "visit", months: 6, why: "Every 6 months or 5,000 miles, whichever comes first.", tip: "Every 6 months or 5,000 miles" },
  filter: { icon: "service", t: "Cabin filter", kind: "visit", months: 24, why: "Every 2 years or 20,000 miles, whichever comes first.", tip: "Every 2 years or 20,000 miles" },
  fluid: { icon: "service", t: "Brake fluid change", kind: "visit", months: 24, why: "Every 2 years, however much you drive.", tip: "Every 2 years" },
  battery: { icon: "battery", t: "12V battery test", kind: "visit", months: 12, why: "Once a year is enough.", tip: "Once a year" },
  tolls: { icon: "highway", t: "Toll check", kind: "check", months: 1, why: "", tip: "So a toll never turns into a fine", where: "Virginia toll roads" },
  registration: { icon: "dmv", t: "Registration renewal", kind: "form", months: 12, why: "Once a year, before it runs out.", tip: "Before it runs out", where: "Virginia DMV" },
  brake: { icon: "service", t: "Brake service", kind: "visit", months: 12, why: "Once a year, or sooner if the pads get thin.", tip: "Once a year" },
  tire: { icon: "tires", t: "Tire check", kind: "visit", months: 12, why: "Once a year, or sooner if they wear down.", tip: "Once a year" },
  recall: { icon: "view", t: "Recall check", kind: "check", months: 1, why: "", tip: "So you never miss a free repair" },
};
export const planOf = (task: string) => (task === "toll" ? "tolls" : task);
export const choices = (id: string): Often[] => (PLAN[id]?.kind === "check" ? ["Every week", "Every month"] : PLAN[id]?.kind === "form" ? ["When it’s due", "Every year"] : PLAN[id] ? ["When it’s due", "Every 3 months", "Every 6 months", "Every year"] : ["Every week", "Every month", "Every 6 months", "Every year"]);
const monthsOf = (id: string, o: Often) => (o === "Every month" ? 1 : o === "Every 3 months" ? 3 : o === "Every 6 months" ? 6 : o === "When it’s due" ? PLAN[id]?.months ?? 12 : 12);
// when it starts on the next one: two weeks before it's due, a week before for the monthly ones, never in the past
export const firstOn = (id: string, o: Often, last: string) => {
  const p = PLAN[id], from = last > NOW ? last : NOW;
  if (o === "Every week") return plus(NOW, 7);
  if (!p || p.kind === "check") return onDay(addMonths(NOW, monthsOf(id, o)), false);
  if (p.kind === "form") return "2026-03-01";
  const due = addMonths(o === "When it’s due" ? last : from, monthsOf(id, o)), n = plus(due, o === "Every month" ? -7 : -14);
  return onDay(n > NOW ? n : plus(NOW, 7), true);
};
const onDay = (s: string, work: boolean) => { let d = s; if (work) while (at(d).getDay() % 6 === 0) d = plus(d, 1); return d; };
const addMonths = (s: string, n: number) => { const d = at(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
// the day a finished task is about, read from its line: "Booked for Dec 3"
// one you stopped was never done, so it still comes up soon
export const overdue = (id: string) => plus(NOW, 45 - 30 * monthsOf(id, "When it’s due"));
export const dayIn = (line: string) => { const m = /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* (\d+)/.exec(line); if (!m) return undefined; const i = MO.findIndex((x) => x.startsWith(m[1])); return `${i < 6 ? 2026 : 2025}-${String(i + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`; };
export const bare = (s: string) => short(s).replace(/^\w+, /, ""); // "Feb 2"
export const will = (r: Repeat) => (r.often === "Every week" ? `I’ll ${!r.book || r.kind === "mine" ? "remind you" : "check"} every ${weekday(r.next)}` : r.next === NOW ? "Today at 10 AM" : `I’ll ${r.book ? VERB[r.kind][1] : "remind you"} ${bare(r.next)}`);

const at = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const weekday = (s: string) => WD[at(s).getDay()];
export const short = (s: string) => { const d = at(s); return `${WD[d.getDay()].slice(0, 3)}, ${MO[d.getMonth()].slice(0, 3)} ${d.getDate()}${d.getFullYear() > 2026 ? `, ${d.getFullYear()}` : ""}`; };
export const long = (s: string) => { const d = at(s); return `${WD[d.getDay()]}, ${MO[d.getMonth()]} ${d.getDate()}${d.getFullYear() > 2026 ? `, ${d.getFullYear()}` : ""}`; };
export const plus = (s: string, days: number) => { const d = at(s); d.setDate(d.getDate() + days); return iso(d); };
// the time after this one. Service centers are closed on weekends, so a visit moves to the Monday
export const after = (r: Repeat, from = r.next) => {
  if (r.often === "Every week") return plus(from, 7);
  const d = at(from), day = d.getDate();
  d.setDate(1); d.setMonth(d.getMonth() + monthsOf(r.id, r.often));
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  if (r.kind === "visit") while (d.getDay() % 6 === 0) d.setDate(d.getDate() + 1);
  return iso(d);
};
export const lineOf = (r: Repeat) => (r.often === "Every week" ? `Every ${weekday(r.next)}` : short(r.next));
const VERB = { visit: ["Book it", "book it"], form: ["Do it", "start it"], check: ["Check", "check"], mine: ["Remind you", "remind you"] };
export const does = (r: Repeat) => (!r.book || r.kind === "mine" ? "Remind you" : r.kind === "check" ? "Look for new tolls" : `${VERB[r.kind][0]} for you`);
export const offers = (r: Repeat) => (r.kind === "check" ? "Look for me" : `${VERB[r.kind][0]} for me`);
export const says = (r: Repeat) => `I’ll ${r.book ? VERB[r.kind][1] : "remind you"} ${r.often === "Every week" ? `every ${weekday(r.next)}` : r.next === NOW ? "today at 10 AM" : `on ${long(r.next)}`}.`;
export const sorted = <R extends Pick<Repeat, "often" | "next">>(l: R[]) => [...l].sort((a, b) => Number(a.often === "Every week") - Number(b.often === "Every week") || a.next.localeCompare(b.next));
