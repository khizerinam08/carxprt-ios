import { useRef, useState } from "react";
import type { Card, Msg, Pic } from "./Agent";
import type { GlyphName } from "./Glyph";
import { NOW, PLAN, after, choices, dayIn, firstOn, long, overdue, planOf, short, weekday, will, type Often, type Repeat } from "./repeats";
import { MONTHLY_MI, bookedOn, num, stopped, type Papers, type useCars } from "./store";
import { useBills } from "./bills";
import { useVideos, type Clip } from "./videos";
import { NAMES, STAYS, USUAL, type Job, type Visit } from "./visits";

/* The car's shorter questions in the chat: a heading, maybe a few facts, and what you can say back.
   Each button is your answer in your words, and what it leads to is in `acts` below. Scripted: nothing real is contacted. */
export type NoteBtn = { t: string; a: string; tone?: "line" | "plain"; icon?: GlyphName; half?: boolean; go?: boolean; own?: boolean; v?: string }; // go: opens a page, so it isn’t an answer. v: what the answer needs to know
export type Note = { icon: GlyphName; t: string; sub: string; rows?: [string, string][]; copy?: boolean; list?: [string, string, string][]; pill?: { t: string; lime?: boolean }; video?: Clip; shop?: boolean; scene?: string; pay?: boolean; btns: NoteBtn[] };
export type Part = { t: string } | { c: Card; v?: Visit; r?: string } | { n: Note };

export function useScript({ say, reply, patch, live, used, store, slots, want, renew }: {
  say: (t?: string, pic?: Pic) => void; reply: (p: Part[], wait?: number) => number; live: { current: { msgs: Msg[] } }; used: { current: Set<number> };
  store: ReturnType<typeof useCars>; slots: (v: Visit, t?: string) => void; want: (job: Job, q: string) => void; renew: () => void; patch: (id: number, p: Partial<Msg>) => void;
}) {
  const s = useRef(store); s.current = store;
  const mine = (id: string) => s.current.repeats.find((r) => r.id === id && r.car === s.current.car?.id);
  const set = (id: string, p: Partial<Repeat>) => s.current.setRepeats((l) => l.map((r) => (r.id === id && r.car === s.current.car?.id ? { ...r, ...p } : r)));
  const add = (r: Omit<Repeat, "car">) => s.current.setRepeats((l) => [...l.filter((x) => !(x.id === r.id && x.car === s.current.car?.id)), { ...r, car: s.current.car?.id ?? 1 }]);

  const next = useRef(2027);
  // ── again next year? (2125:13459) ──
  const again = (year = 2027) => {
    next.current = year;
    s.current.setRepeats((l) => l.filter((r) => !(r.id === "registration" && r.car === s.current.car?.id))); // this year's is done
    reply([{ n: { icon: "rotate", t: year === 2027 ? "Want me to do it next year too?" : "Want me to do it next time too?", sub: `I’d start on March 1, ${year}`, btns: [{ t: "Yes, every year", a: "year.yes" }, { t: "Just remind me", a: "year.remind", tone: "line" }, { t: "No, thanks", a: "year.no", tone: "plain" }] } }]);
  };
  const yearly = (book: boolean) => add({ id: "registration", icon: "dmv", t: "Registration renewal", kind: "form", book, often: "Every year", next: `${next.current}-03-01`, where: "Virginia DMV", before: "3 days before" });

  const visitOf = (r: Repeat): Visit => ({ job: r.id.replace("later-", "") in NAMES ? (r.id.replace("later-", "") as Job) : "rotation", where: r.where ?? "Riverside Porsche", when: USUAL[0], stay: STAYS[0] });
  const acts: Record<string, (v?: string) => void> = {
    "paper.reg": () => { say("Here’s my registration card"); regCard(); },
    "paper.ins": () => { say("Here’s my insurance card"); acts["paper.ins3"](); },
    "paper.ins2": () => { say("Take the photo again"); acts["paper.ins3"](); },
    "paper.ins3": () => void reply([{ t: "Got it. Here’s what I read." }, { n: { icon: "insurance", t: "Insurance card", sub: "Read from your photo", rows: [["Policy", "Ends in 7731"], ["Home address", "Alexandria, VA 22314"]], btns: [{ t: "Save these", a: "paper.keep" }, { t: "Take the photo again", a: "paper.ins2", tone: "line", own: true }] } }]),
    "paper.keep": () => { const p = s.current.papers; s.current.setPapers({ policy: "7731", ...(p.zip ? {} : { zip: "Alexandria, VA 22314" }) }); reply([{ t: p.title ? "Saved. That’s everything most forms ask for." : "Saved. Add my registration card too and I can do the DMV form." }, ...(p.title ? [] : [{ n: photo(["reg"]) }])]); },
    "paper.type": () => s.current.push({ k: "paperwork" }),
    "paper.see": () => s.current.push({ k: "paperwork" }),
    "paper.no": () => void reply([{ t: "Okay. I’ll ask when a form needs something." }]),
    "miles.undo": (v) => { miles(Number(v)); reply([{ t: `Okay, it’s back to about ${num(Number(v))}.` }]); },
    "year.yes": () => { yearly(true); reply([{ t: `Done. I’ll start it on March 1, ${next.current}, and check with you before I pay.` }]); },
    "year.remind": () => { yearly(false); reply([{ t: `Okay. I’ll remind you on March 1, ${next.current}.` }]); },
    "year.no": () => void reply([{ t: "Okay, just this once." }]),
    "done.yes": () => { set("rotation", { next: "2026-07-20", skipped: undefined }); reply([{ t: "Saved to my service history. I’ll book the next one for July 20." }]); },
    "done.no": () => void reply([{ t: `Okay. I’ll still book it on ${long(mine("rotation")?.next ?? "2026-02-02")}.` }]),
  };

  // ── the reminder before it books (2125:13558) ──
  const soon = {
    skip: () => { say("Skip it"); const r = mine("rotation"); if (!r) return; const next = after(r); set("rotation", { next, skipped: r.next }); reply([{ t: `Skipped. The next one is ${long(next)}.` }]); },
    fine: (v: Visit) => { say("Sounds good"); set("rotation", { where: v.where }); reply([{ t: `Good. I’ll book it on ${weekday(mine("rotation")?.next ?? "2026-02-02")} and tell you the time.` }]); },
    now: (v: Visit) => { say("Book it now"); slots(v); },
  };

  // ── from its page: do it now ──
  const now = (r: Repeat) => {
    if (r.kind === "form") { say("Renew my registration now"); return renew(); }
    if (r.kind === "check") {
      say("Look for tolls now");
      const t = s.current.tasks.find((x) => x.id === "toll");
      if (t?.state === "needs") return void reply([{ t: "I already found one. It’s in your tasks." }]);
      return void reply([{ t: t?.state === "running" ? "I’m on it. I’ll tell you if my plate has one." : "I looked again. There’s nothing new on my plate." }]);
    }
    say(`Book my ${r.t.toLowerCase()} now`); slots(visitOf(r));
  };

  // ── paperwork (2126:11299 to 12181) ──
  const [homes, setHomes] = useState(false); // two cards, two addresses
  const [del, setDel] = useState<{ k: keyof Papers; t: string } | null>(null); // an answer you asked it to delete
  const photo = (of = ["reg", "ins"]): Note => ({ icon: "idCard", t: "Set up your paperwork", sub: "About a minute", btns: [
    ...(of.includes("reg") ? [{ t: "Registration card", a: "paper.reg", icon: "camera" as const, own: true }] : []),
    ...(of.includes("ins") ? [{ t: "Insurance card", a: "paper.ins", icon: "camera" as const, tone: "line" as const, own: true }] : []),
    { t: "I’ll type it", a: "paper.type", tone: "line", go: true }, { t: "Not now", a: "paper.no", tone: "plain" }] });
  const setup = () => void reply([{ t: "I can fill in your DMV and toll forms. Two photos are enough to start." }, { n: photo() }]);
  const addPhoto = () => void reply([{ t: "Which card do you have? I’ll read it and fill in the rest." }, { n: { ...photo(), t: "Add from a photo", sub: "I’ll show you what I read first" } }]);
  const readReg = (t: string) => void reply([{ t }, { c: "readCard" }]);
  const regCard = () => { const p = s.current.papers; if (p.zip && p.policy && !p.street) setTimeout(() => setHomes(true), 700); else readReg("Got it. Here’s what I read. One thing to check."); };
  const pickHome = (v: string | null) => {
    setHomes(false);
    if (!v) return void reply([{ t: "Okay. I’ll ask again when a form needs your address." }, { c: "readCard" }]);
    if (v === "type") return s.current.push({ k: "paperwork", open: "zip" });
    say(`${v} is right`); s.current.setPapers({ zip: `${v}, Alexandria, VA 22314`, street: true });
    readReg(`Thanks. I’ll use ${v} on every form. Here’s the rest of the card.`);
  };
  const drop = (yes: boolean) => { const d = del; setDel(null); if (!d) return; if (yes) s.current.setPapers({ [d.k]: undefined }); reply([{ t: yes ? `Deleted. I’ll ask for your ${d.t} when a form needs it.` : "Okay, I kept it." }], 500); };
  const miles = (yearly: number) => { s.current.setPapers({ yearly }); const c = s.current.car; if (c) s.current.update(c.id, { monthly: MONTHLY_MI.reduce((b, x, i) => (Math.abs(x - yearly / 12) < Math.abs(MONTHLY_MI[b] - yearly / 12) ? i : b), 0) }); };

  const bills = useBills({ say, reply, patch, store: s, live, used, renew, again });
  const videos = useVideos({ say, reply, slots, page: () => s.current.push({ k: "pay", mode: "youtube" }) });
  Object.assign(acts, bills.acts, videos.acts);

  // ── "Schedule something": what, how often, then a card with the date ──
  const plan = {
    start: () => { say("Schedule something"); reply([{ t: "What should I schedule? These fit your car, or just tell me." }, { c: "plans" }]); },
    pick: (msg: number, id: string, t = PLAN[id].t) => { used.current.add(msg); say(t); reply([{ t: "How often?" }, { c: "often", r: PLAN[id] ? id : `mine-${t}` }]); },
    often: (msg: number, id: string, often: Often, q: string = often) => {
      used.current.add(msg); say(q);
      const p = PLAN[id], t = s.current.tasks.find((x) => planOf(x.id) === id), last = (t?.state === "done" && dayIn(t.line)) || (t && stopped(t) ? overdue(id) : NOW);
      const next = often === "Once" ? firstOn(id, "Every month", last) : firstOn(id, often, last), title = p?.t ?? id.replace("mine-", "");
      const r = { id: p ? id : `mine-${title.toLowerCase()}`, icon: p?.icon ?? "reminder" as const, t: title, kind: p?.kind ?? "mine" as const, book: !!p, often, next, where: p?.kind === "visit" ? s.current.car?.dealer : p?.where, before: p && p.kind !== "check" ? "3 days before" : "The same day" };
      add(r); reply([{ t: `Done. ${will({ ...r, car: 0 })}.` }, { c: "planned", r: r.id }]);
    },
  };
  const waiting = (c: Card) => { const m = live.current.msgs[live.current.msgs.length - 1]; return m?.card === c && !used.current.has(m.id) ? m : undefined; };

  const heard = (q: string): boolean => {
    if (/^schedule (something|a task)/i.test(q)) { plan.start(); return true; }
    // an answer to "How often?" or "What should I schedule?"
    const o = waiting("often"), p = waiting("plans");
    if (o) {
      const id = o.r!, l = choices(id), said = q.toLowerCase();
      const hit: Often | undefined = /once|one time/.test(said) ? "Once" : /week/.test(said) ? "Every week" : /(3|three) month|quarter/.test(said) ? "Every 3 months" : /(6|six) month|twice a year/.test(said) ? "Every 6 months" : /year|annual/.test(said) ? "Every year" : /month/.test(said) ? "Every month" : /due/.test(said) && l.includes("When it’s due") ? "When it’s due" : undefined;
      if (hit) { plan.often(o.id, id, hit, q); return true; }
    }
    if (p && !/\?$/.test(q) && !/\bevery\b/i.test(q)) {
      const id = Object.keys(PLAN).find((k) => q.toLowerCase().includes(PLAN[k].t.toLowerCase().split(" ").slice(0, 2).join(" "))), t = q.replace(/^(please |remind me to |schedule |to )+/i, "").trim();
      if (t) { plan.pick(p.id, id ?? "", id ? PLAN[id].t : t[0].toUpperCase() + t.slice(1)); return true; }
    }
    if (bills.heard(q) || videos.heard(q)) return true;
    const drives = /\b(?:drive|driving)\b.*?(\d[\d,.]*)\s*(k|thousand)?\s*(?:miles|mi)?\b/i.exec(q);
    if (drives && /mile|\bmi\b|year|\dk\b/i.test(q)) {
      const n = Math.round(Number(drives[1].replace(/,/g, "")) * (drives[2] ? 1000 : 1) * (/a month|per month|monthly/i.test(q) ? 12 : 1)), was = s.current.papers.yearly;
      if (n >= 500 && n < 200000) {
        say(q); miles(n);
        reply([{ t: "Got it. I changed it on all your forms." }, { n: { icon: "mileage", t: "Miles a year", sub: "Used for bookings and service", rows: [["Now", `About ${num(n)}`], ...(was ? [["Before", `About ${num(was)}`] as [string, string]] : [])], btns: [...(was ? [{ t: "Undo", a: "miles.undo", v: String(was), tone: "line" as const, half: true }] : []), { t: "See paperwork", a: "paper.see", half: true, go: true }] } }, ...(was && n > was ? [{ t: "I may need service sooner now, so I’ll check my dates again." }] : [])]);
        return true;
      }
    }
    if (/\b(delete|remove|forget)\b/i.test(q)) {
      const d = ([["license", "license number", /licen[sc]e/i], ["title", "title number", /title/i], ["policy", "insurance policy", /policy|insurance/i], ["birth", "birth date", /birth/i], ["zip", "home address", /address/i], ["yearly", "miles a year", /miles/i]] as const).find(([, , re]) => re.test(q));
      if (d) { say(q); if (s.current.papers[d[0]]) setTimeout(() => setDel({ k: d[0], t: d[1] }), 500); else reply([{ t: `I don’t have your ${d[1]}. There’s nothing to delete.` }]); return true; }
    }
    if (/(registration|reg) card/i.test(q)) { say(q); regCard(); return true; }
    if (/insurance card/i.test(q) && /here|photo|add|scan/i.test(q)) { say(q); acts["paper.ins3"](); return true; }
    if (/extended warranty/i.test(q)) {
      say(q);
      reply([{ t: "I’ll ask for the full terms first and show them to you here. Nothing is paid until you say yes." }, { n: { icon: "coverage", t: "Extended warranty", sub: "Not bought yet", rows: [["Covers", "Repairs, brakes and electronics"], ["Until", "March 2031"], ["Price", "$1,890 once"]], btns: [] } }]);
      return true;
    }
    if (/paperwork/i.test(q)) { say(q); const p = s.current.papers; if (!p.license && !p.policy && !p.title) setup(); else reply([{ t: "I keep your answers in one place and use them on every form." }, { n: { icon: "file", t: "Your paperwork", sub: "DMV, tolls and bookings", btns: [{ t: "See paperwork", a: "paper.see", go: true }] } }]); return true; }
    const every = /\bevery (week|monday|month|(?:six|6) months|year)\b/i.exec(q);
    if (every) {
      say(q);
      const w = every[1].toLowerCase(), often: Often = /week|monday/.test(w) ? "Every week" : w === "month" ? "Every month" : w === "year" ? "Every year" : "Every 6 months";
      const what = q.replace(every[0], "").replace(/^[\s,]*(please )?(can you )?(remind me )?(to )?/i, "").replace(/\s+(to )?$/i, "").replace(/^to /i, "").replace(/\s{2,}/g, " ").trim();
      if (!what) { reply([{ t: "Sure. What should I remind you about?" }]); return true; }
      const next = after({ often, kind: "mine", next: "2025-12-08" } as Repeat), t = what[0].toUpperCase() + what.slice(1);
      add({ id: `mine-${t.toLowerCase()}`, icon: "reminder", t, kind: "mine", book: false, often, next, before: "The same day" });
      reply([{ t: `Got it. I’ll remind you ${often.toLowerCase()}, starting ${long(next)}.` }]);
      return true;
    }
    if (/here.?s (a|the|my) receipt|already (rotated|had .*rotat)|rotation.* (is|was) (already )?done/i.test(q) && mine("rotation")) {
      say(q);
      reply([{ t: "This says my tires were rotated on January 20, so I won’t book it again." }, { n: { icon: "receipt", t: "Tire rotation", sub: "Done January 20", rows: [["Next one", "Mon, Jul 20"], ["Saved to", "Service history"]], btns: [{ t: "That’s right", a: "done.yes" }, { t: "It wasn’t done", a: "done.no", tone: "line" }] } }]);
      return true;
    }
    if (/tire rotation|rotate (my|the|your) tires|rotation due/i.test(q)) {
      const t = s.current.tasks.find((x) => x.id === "rotation"), on = bookedOn(t);
      if (/^change/i.test(q) || !on && /^book/i.test(q)) { want("rotation", q); return true; }
      if (on) { say(q); reply([{ t: `It’s booked for ${on.day}${on.time ? ` at ${on.time}` : ""}. I’ll remind you the day before.` }]); return true; }
      if (/booked/i.test(q)) { say(q); reply([{ t: "Not yet. It’s due in 1,200 miles. Say “Book my tire rotation” and I’ll find a time." }]); return true; }
      if (t?.state === "ready") { want("rotation", q); return true; }
      const r = mine("rotation"); if (!r) return false;
      say(q);
      reply([{ t: `My tires are due for a rotation. I’ll ${r.book ? "book it" : "remind you"} on ${r.next === "2026-02-02" ? "Monday" : long(r.next)}.` }, { c: "soon", v: visitOf(r) }]);
      return true;
    }
    return false;
  };
  const press = (id: number, b: NoteBtn) => { if (used.current.has(id)) return; if (b.go) return acts[b.a]?.(b.v); used.current.add(id); if (!b.own) say(b.t); acts[b.a]?.(b.v); };
  return { plan, bills, videos, homes, pickHome, del, drop, setup, addPhoto, heard, press, now, soon: (id: number, k: keyof typeof soon, v: Visit) => { if (used.current.has(id)) return; used.current.add(id); soon[k](v); } };
}
export const shortDay = short;
