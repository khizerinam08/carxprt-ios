import { useEffect, useRef, useState } from "react";
import type { Card, Msg } from "./Agent";
import { NEARBY, noUsual, openOn, reads, soonest, usualOf } from "./Fields";
import { NOW, after, dayIn, plus, short } from "./repeats";
import { CANCELED, TIMES, type useCars } from "./store";

/* Booking a visit in the chat (flow "Booking timer and Using your usual", and Figma 2125:11368 to 12766 for what can go wrong).
   It asks for a time and shows your usual under it. If you've turned on "Book for me", it picks the time and you get 20 seconds:
   one card counts, sends, and says how it ended. Scripted: no real place is contacted. */
export type Job = "brake" | "fluid" | "rotation" | "filter" | "battery";
// what it is, then how it reads in a sentence
export const NAMES: Record<Job, [string, string]> = { brake: ["Brake service", "brake service"], fluid: ["Brake fluid change", "fluid change"], rotation: ["Tire rotation", "tire rotation"], filter: ["Cabin filter", "cabin filter change"], battery: ["12V battery test", "battery test"] };
// st: where its card has got to. days, times: when suits you, if it isn't the ones it knows by heart
export type Visit = { job: Job; where: string; when: string; stay: string; next?: boolean; days?: string[]; times?: string[]; st?: "count" | "hold" | "send" | "done" | "off" };
export const STAYS = ["Loaner car", "Ride home", "Wait there"];
export const USUAL = ["Weekday mornings", "Weekday afternoons"];
const HOME = "Riverside Porsche", NEAR = "Porsche Tysons", NEW = "Porsche Old Town";
const FULL = "Mon, Dec 15 · 1:00 PM"; // the one Riverside turns out not to have
export const FLUID = ["Wed, Jan 14 · 9:30 AM", "Fri, Jan 16 · 8:00 AM", "Mon, Jan 19 · 10:15 AM"];
const partOf = (t: string) => { const h = (Number(t.split(":")[0]) % 12) + (t.endsWith("PM") ? 12 : 0); return TIMES[h < 11 ? 0 : h < 14 ? 1 : 2][0]; };
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri"];
// the times a place still has that fit you
export function timesFor(v: Visit, n = 3): string[] {
  const usual = v.where === HOME && (!v.days || reads(v.days) === "Weekdays") && (!v.times || reads(v.times) === "Morning");
  const out = !usual ? [] : v.job === "fluid" ? [...FLUID] : v.job === "brake" ? ["Wed, Dec 10 · 9:30 AM", "Fri, Dec 12 · 8:00 AM", ...(v.next ? [] : [FULL])] : [];
  const days = v.days?.length ? v.days : WEEK, times = v.times?.length ? v.times : ["Morning"];
  let from = v.job === "fluid" ? (usual ? "2026-01-19" : "2026-01-12") : out.length ? "2025-12-15" : plus(NOW, v.where.length % 3);
  while (out.length < n) {
    const d = soonest(days, 1, from)[0]; from = plus(d, -1);
    const t = openOn(d).find((x) => times.includes(partOf(x))); if (t) out.push(`${short(d)} · ${t}`);
  }
  return out.slice(0, n);
}
export const dayOf = (v: Visit) => v.when.split(" · ")[0].split(", ")[1];
export const said = (when: string) => when.replace(" · ", " at ");
export const STOP = 20000, SLOW = 16000, SEND = 4500;
const KINDS: Card[] = ["slots", "placeAsk", "full", "late", "visited", "offerAuto", "count", "newPlace", "busy", "nothing"];

type Part = { t: string } | { c: Card; v?: Visit };
export function useVisits({ say, reply, patch, used, live, store, auto, setAuto }: {
  say: (t: string) => void; reply: (p: Part[], wait?: number) => number; used: { current: Set<number> }; live: { current: { msgs: Msg[] } };
  store: ReturnType<typeof useCars>; auto: boolean; setAuto: (v: boolean) => void; patch: (id: number, p: Partial<Msg>) => void;
}) {
  const [count, setCount] = useState<{ v: Visit; until: number; goes?: boolean } | null>(null); // it books when this runs out. goes: someone takes the time first
  const [now, setNow] = useState<{ v: Visit; until: number; slow?: boolean } | null>(null); // it's on its way to them
  const [watching, setWatching] = useState(false);
  const [asking, setAsking] = useState(false); // "Stop this booking?"
  const last = useRef<Visit | null>(null); // the newest one that's booked
  const tries = useRef(0);

  const isOpen = (m: Msg) => !!m.card && KINDS.includes(m.card) && !used.current.has(m.id);
  const close = () => { live.current.msgs.forEach((m) => { if (m.card && KINDS.includes(m.card)) used.current.add(m.id); }); setCount(null); setNow(null); setAsking(false); setWatching(false); };
  const name = (v: Visit) => (v.job === "fluid" ? "Fluid change" : NAMES[v.job][0]);
  // the card this booking is on, if it's still the live one
  const cardOf = (v: Visit) => [...live.current.msgs].reverse().find((m) => m.card === "count" && m.visit?.job === v.job && ["count", "hold", "send"].includes(m.visit.st ?? "count"));
  const turn = (v: Visit, st: Visit["st"]) => { const m = cardOf(v); if (m) patch(m.id, { visit: { ...v, st } }); return m; };

  const booked = (v: Visit) => {
    const m = turn(v, "done");
    close(); last.current = v;
    store.setTask(v.job, "done", `Booked for ${dayOf(v)}`, { news: `${name(v)} booked, ${dayOf(v)}`, when: v.when, stay: v.stay });
    // if it does this one again and again, the next time counts from this visit
    const day = dayIn(dayOf(v)); if (day) store.setRepeats((l) => l.map((r) => (r.id === v.job && r.car === store.car?.id ? { ...r, next: after(r, day), skipped: undefined } : r)));
    const next = v.job === "brake" && !auto ? [{ c: "offerAuto" as const, v }] : [];
    if (!m) reply([{ c: "count", v: { ...v, st: "done" } }, ...next], 700); else if (next.length) reply(next, 900);
  };
  // it takes a moment, then it's booked. Some sites take longer
  const book = (v: Visit, slow = false) => {
    const m = turn(v, "send");
    close(); store.setTask(v.job, "running", slow ? `${v.where}’s site is slow` : "Booking it now", { at: slow ? 0.6 : 0.9 });
    const at = m ? 0 : reply([{ c: "count", v: { ...v, st: "send" } }], 500);
    setNow({ v, until: Date.now() + at + (slow ? SLOW : SEND), slow });
  };
  const failed = (v: Visit) => {
    turn(v, "off"); close(); store.setTask(v.job, "needs", `${v.where} is full`, { news: v.job === "brake" ? "I couldn’t book the brakes" : `I couldn’t book the ${NAMES[v.job][1]}`, scene: "full" });
    reply([{ t: "I tried, but I couldn’t get you in." }, { c: "full", v }], 700);
  };
  // q: what you typed. From the card itself nothing is said, the card shows it
  const cancel = (v: Visit, q?: string) => {
    const m = turn(v, "off"); close(); if (q) say(q); store.setTask(v.job, "done", "You stopped this one", CANCELED);
    if (q || !m) reply([{ t: "Stopped it. Nothing was booked." }]);
  };
  // you're changing something, so the timer stops and it waits for you
  const hold = (v: Visit) => { setCount(null); turn(v, "hold"); store.setTask(v.job, "needs", "Waiting for your OK", { news: `${name(v)} needs your OK` }); };
  const edit = (v: Visit) => { turn(v, "hold"); };
  const task = (v: Visit) => store.setTask(v.job, "needs", "Pick a time", { news: `Pick a time for the ${NAMES[v.job][1]}` });
  // it asks when. Your usual is right under the times
  const slots = (v: Visit, t?: string) => { close(); task(v); reply([...(t ? [{ t }] : []), { c: "slots", v }]); };
  // on its own only if you've said yes to that. Either way nothing is booked behind your back
  const begin = (v: Visit, t?: string, goes?: boolean) => {
    if (!auto) return slots(v, t);
    close(); store.setTask(v.job, "running", "Booking it in a moment", { at: 0.8 });
    const at = reply([...(t ? [{ t }] : []), { c: "count", v: { ...v, st: "count" } }]);
    setCount({ v, until: Date.now() + at + STOP, goes });
  };
  // someone took that time: the same card moves to the next one, and you get your 20 seconds again
  const move = (v: Visit) => { const n = { ...v, when: FLUID[1], next: true }; turn(n, "count"); setCount({ v: n, until: Date.now() + STOP }); };
  const again = (id: number, v: Visit) => { used.current.delete(id); if (auto) { patch(id, { visit: { ...v, st: "count" } }); store.setTask(v.job, "running", "Booking it in a moment", { at: 0.8 }); setCount({ v, until: Date.now() + STOP }); } else { patch(id, { visit: { ...v, st: "hold" } }); hold(v); } };

  // your booking profile, as a visit with its first open time
  const usual = (job: Job): Visit => { const u = usualOf(store.car), v = { job, where: u.where.usual as string, stay: u.stay.usual as string, days: u.days.usual as string[], times: u.times.usual as string[], when: "" }; return { ...v, when: timesFor(v)[0] }; };
  // you want one. The first time it doesn't know where you go, so it asks once and keeps it
  const want = (job: Job, q: string, p: Partial<Visit> = {}) => {
    say(q);
    const v = { ...usual(job), ...p };
    if (noUsual(store.car) && !p.where) { close(); store.setTask(job, "needs", "Pick a service center", { news: `Where should the ${NAMES[job][1]} be?` }); return void reply([{ t: "Where should I take it? I’ll remember it for next time." }, { c: "placeAsk", v }]); }
    if (p.when) return book(v); // you picked the exact time and tapped Book it
    begin({ ...v, when: timesFor(v)[0] });
  };

  // when time's up. Held while you're watching their site
  const fns = useRef({ booked, failed, book, move }); fns.current = { booked, failed, book, move };
  useEffect(() => { if (!count) return; const t = setTimeout(() => fns.current.book(count.v), count.until - Date.now()); return () => clearTimeout(t); }, [count]);
  useEffect(() => { if (!count?.goes) return; const t = setTimeout(() => fns.current.move(count.v), Math.max(0, count.until - Date.now() - STOP + 7000)); return () => clearTimeout(t); }, [count]);
  useEffect(() => {
    if (!now || watching) return;
    const t = setTimeout(() => (now.v.when === FULL && now.v.where === HOME ? fns.current.failed(now.v) : fns.current.booked(now.v)), Math.max(1500, now.until - Date.now()));
    return () => clearTimeout(t);
  }, [now, watching]);

  // what you typed, if it's about a visit
  const heard = (q: string) => {
    const it = count?.v ?? live.current.msgs.find((m) => m.card === "count" && m.visit?.st === "hold" && isOpen(m))?.visit;
    if (/^(please )?(stop|cancel)\b/i.test(q) && !/regist|renew/i.test(q) && (it || now || last.current)) {
      if (it) { cancel(it, q); return true; }
      say(q);
      if (now) setAsking(true);
      else reply([{ t: "They confirmed before I could stop it. Only they can cancel it now." }, { c: "late", v: last.current! }]);
      return true;
    }
    const v: Visit = { ...usual("fluid"), where: HOME, when: FLUID[0] };
    if (/thursday/i.test(q)) { close(); say(q); reply([{ t: "You have something on Thursday at 10. Friday at 8 is free for both of you." }, { c: "busy", v: { ...v, when: FLUID[1] } }]); return true; }
    if (/fluid/i.test(q) && /book|chang|need/i.test(q)) {
      if (it || now) { say(q); reply([{ t: "I’m already on it. You can still stop it above." }]); return true; }
      if (/old town/i.test(q)) { close(); say(q); reply([{ t: "I haven’t been here before, so I’m asking you first." }, { c: "newPlace", v: { ...v, where: NEW } }]); return true; }
      if (/this week|soon|asap|today|tomorrow/i.test(q)) { close(); say(q); reply([{ t: "No mornings are open for 2 weeks." }, { c: "nothing", v: { ...v, when: "Mon, Jan 26 · 9:00 AM" } }]); return true; }
      const got = last.current;
      if (got?.job === "fluid") { close(); say(q); reply([{ t: `That’s already booked for ${dayOf(got)}.` }, { c: "visited", v: got }]); return true; }
      // the second time you try it, someone takes the time while it counts
      if (auto && tries.current++) { say(q); begin(v, undefined, true); } else want("fluid", q);
      return true;
    }
    const job: Job | null = /brake service/i.test(q) ? "brake" : /battery test|test (my|the|your) battery/i.test(q) ? "battery" : /cabin filter/i.test(q) ? "filter" : null;
    if (job && /book|need|time|chang/i.test(q)) { want(job, q); return true; }
    return false;
  };

  const ring = (v: Visit, then: () => void, result: string) => { close(); say(v.job && v === last.current ? "Call them to cancel" : "Call them"); reply([{ t: `Calling ${v.where} now. I’ll tell you what they say.` }]); setTimeout(() => { then(); reply([{ t: result }]); }, 5000); };
  const press = {
    // the brake one's site takes its time
    slot: (id: number, v: Visit) => { used.current.add(id); say(`Book ${said(v.when)}`); book(v, v.job === "brake"); },
    place: (v: Visit, where: string) => { say(where); const at = NEARBY.find(([n]) => n === where)![1].split(", "); if (store.car) store.update(store.car.id, { dealer: where, city: `${at[0]}, VA · ${at[1]} away` }); const n = { ...v, where }; begin({ ...n, when: timesFor(n)[0] }, `Saved. ${where} it is.`); },
    otherPlace: (v: Visit) => { say("Try another place"); if (v.job === "fluid") { close(); reply([{ t: "I haven’t been here before, so I’m asking you first." }, { c: "newPlace", v: { ...v, where: NEW, when: FLUID[0] } }]); } else slots({ ...v, where: NEAR, next: true }, `${NEAR} is 9.8 miles away.`); },
    otherDay: (v: Visit) => { say("Pick another day"); slots({ ...v, next: true }); },
    more: (v: Visit) => { say("See more times"); slots(v); },
    call: (v: Visit) => ring(v, () => {}, "They’ll call if a time opens up. I’ll tell you right away."),
    callOff: (v: Visit) => ring(last.current ?? v, () => { store.setTask(v.job, "done", "They canceled it for you", CANCELED); last.current = null; tries.current = 0; }, "They canceled it. There’s nothing to pay."),
    leave: (v: Visit) => { close(); say("Leave it for now"); store.setTask(v.job, "done", "You stopped this one", CANCELED); reply([{ t: v.job === "brake" ? "Okay. My pads are due soon, so ask me again when you’re ready." : "Okay. Ask me again when you’re ready." }]); },
    keep: () => { close(); say("Keep it"); reply([{ t: "Good. It’s still booked." }]); },
    autoYes: () => { close(); say("Yes, do it"); setAuto(true); reply([{ t: "Okay. I’ll find the time and tell you first. You always get 20 seconds to stop me." }]); },
    autoNo: () => { close(); say("Not now"); reply([{ t: "Okay. I’ll keep asking you first." }]); },
    autoOff: () => { say("Turn off automatic booking"); setAuto(false); reply([{ t: "It’s off. I’ll ask before I book anything." }]); },
    cancel: (v: Visit) => cancel(v),
    no: (v: Visit) => cancel(v, "Don’t book"),
    // from the card it just goes; from a question it's your answer
    go: (v: Visit) => book(v),
    book: (v: Visit, q: string) => { say(q); book(v); },
    usePlace: (v: Visit) => { say(`Use ${HOME}`); begin({ ...v, where: HOME, when: FLUID[0] }); },
  };
  const site = (r: "booked" | "stopped" | "closed") => {
    setWatching(false);
    if (!now) return;
    if (r === "stopped") cancel(now.v);
    else if (r === "booked") (now.v.when === FULL && now.v.where === HOME ? failed : booked)(now.v);
  };
  const watch = () => { if (!now) return; setWatching(true); store.push({ k: "site", at: "book", task: now.v.job, visit: now.v }); };
  const forget = () => { close(); last.current = null; tries.current = 0; };
  return { slots, want, count, now, asking, setAsking, heard, press, site, watch, hold, edit, again, stopNow: () => { if (now) cancel(now.v); else setAsking(false); }, forget, auto, active: (job: string) => job in NAMES && live.current.msgs.some((m) => isOpen(m) && m.card !== "offerAuto" && m.visit?.job === job) };
}
