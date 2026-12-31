import { useEffect, useRef, useState } from "react";
import type { Msg, Pic } from "./Agent";
import type { Note, Part } from "./script";
import { CANCELED, REG, TOLL, type Store, type TaskId } from "./store";

/* Paying someone, and what can get in the way (Figma 2127:11183 to 2127:13456). The car fills in the form; you pay, on their page
   or in Link. Scripted: nothing real is opened, charged or sent, and no card number is ever typed or kept. */
export type Bill = { id: "reg" | "toll" | "ticket"; n: number; t: string; to: string; who: string; site: string; years?: number; due?: string; rest?: Bill[]; after?: string };
export type Found = { kind: "toll" | "ticket"; from: string; num: string; n: number; due: string; day: string }; // read from a photo. day: when to remind you
export type BillSheet = "years" | "link" | "pay" | "went" | "receipt" | "view" | "invoice" | "pick";
export type PageMode = "card" | "link" | "official" | "youtube";
export type Scene = "tolls" | "no" | "halfway" | "closed" | "down" | "question" | "owner";
export const money = (n: number) => `$${n.toFixed(2)}`;
export const inYears = (y: number) => (y === 1 ? "1 year" : `${y} years`);
export const PRICE = 45;
const until = (y = 1) => 2026 + y;
const WHAT = { reg: "Registration", toll: "Toll invoice", ticket: "Parking ticket" };

const reg = (years: number): Bill => ({ id: "reg", n: PRICE * years, t: `Registration, ${inYears(years)}`, to: "Virginia DMV", who: "the DMV", site: "dmv.virginia.gov", years });
const toll = (t: string, n: number, more?: Partial<Bill>): Bill => ({ id: "toll", n, t, to: "E-ZPass Virginia", who: "E-ZPass Virginia", site: "ezpassva.com", ...more });
const GATE: [string, string, number][] = [["I-95 Express", "December 2", 8.75], ["Dulles Toll Road", "December 5", 4]];
export const PLATE: [string, string, number][] = [["I-66 Inside the Beltway", "December 1", 6.2], ["I-95 Express", "December 2", 8.75]];
const listed = (l: typeof GATE) => l.map(([a, b, n]) => [a, b, money(n)] as [string, string, string]);
const INVOICE: Found = { kind: "toll", from: "E-ZPass Virginia", num: "6604", n: 12.4, due: "January 8", day: "January 5" };
const TICKET: Found = { kind: "ticket", from: "City of Alexandria", num: "3318", n: 40, due: "December 22", day: "December 19" };

export function useBills({ say, reply, patch, store: s, live, used, renew, again }: {
  say: (t?: string, pic?: Pic) => void; reply: (p: Part[], wait?: number) => number; store: { current: Store }; live: { current: { msgs: Msg[] } }; used: { current: Set<number> };
  renew: () => void; again: (year: number) => void; patch: (id: number, p: Partial<Msg>) => void;
}) {
  const [sheet, setSheet] = useState<BillSheet | null>(null), [bill, setBill] = useState<Bill>(reg(1)), [found, setFound] = useState<Found>(INVOICE), [slip, setSlip] = useState("2207");
  const go = useRef(renew); go.current = renew;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };
  const forget = () => { timers.current.forEach(clearTimeout); timers.current = []; setSheet(null); };
  const show = (k: BillSheet, ms = 600) => later(ms, () => setSheet(k));
  const of = (v?: string) => (v ? (JSON.parse(v) as Bill) : bill);
  const mark = (state: "needs" | "running", line: string, more?: object) => s.current.setTask("registration", state, line, more);

  // ── paying ──
  const page = (mode: PageMode, b?: Bill) => { if (b) setBill(b); s.current.push({ k: "pay", mode }); };
  const pay = (b: Bill, ms = 600) => { setBill(b); const l = s.current.rules.link; if (l === 1) later(ms, () => request(b)); else show(l ? "pay" : "link", ms); };
  // one card follows a payment all the way: asked, paying, paid or not paid. open: its buttons work again
  const card = () => [...live.current.msgs].reverse().find((m) => m.note?.pay);
  const put = (n: Note, open = true, more = true) => { const c = card(); if (!c) return false; if (open) used.current.delete(c.id); else used.current.add(c.id); patch(c.id, { note: { ...n, pay: more } }); return true; };
  const show1 = (t: string, n: Note, wait?: number) => reply([{ t }, { n: { ...n, pay: true } }], wait);
  const request = (b: Bill, same?: boolean) => { const v = JSON.stringify(b), n: Note = { icon: "paymentCard", t: `${money(b.n)} in Link`, sub: b.to, pill: { t: "Your turn", lime: true }, btns: [{ t: "Open Link", a: "pay.link", v, own: true }, { t: "Type my card instead", a: "pay.card", v, tone: "line", own: true }, { t: "Don’t pay this", a: "pay.no", v, tone: "plain", own: true }] }; if (same && put(n)) return; const old = card(); if (old) { used.current.add(old.id); patch(old.id, { note: { ...old.note!, pay: false } }); } show1("I sent the request to your phone. Nothing is paid until you approve it.", n); };
  const unpaid = (b: Bill, t: string, ran?: boolean) => {
    const v = JSON.stringify(b);
    const n: Note = { icon: "paymentCard", t: `${WHAT[b.id]}, ${money(b.n)}`, sub: b.due ? `Due ${b.due}` : b.to, pill: { t: "Not paid" }, btns: ran
      ? [{ t: "Send it again", a: "pay.again", v, own: true }, { t: "Remind me tomorrow", a: "pay.tomorrow", v, tone: "line" }]
      : [{ t: "Open the payment page", a: "pay.card", v, own: true }, { t: "Pay later", a: "pay.later", v, tone: "line" }] };
    if (!put(n)) show1(t, n);
  };
  const ranOut = (b: Bill) => unpaid(b, "The request ran out. Nothing was charged, so let’s try again.", true);
  const refused = (b: Bill) => unpaid(b, `${b.id === "reg" ? "The DMV" : b.to} didn’t take the Link card. Nothing was charged, so you can use your own card.`);
  const done = (b: Bill, num: string | null) => {
    const end = `March 31, ${until(b.years)}`;
    if (num) setSlip(num);
    if (b.id === "reg") s.current.setTask("registration", "done", `Good until Mar 31, ${until(b.years)}`, { news: "Registration renewed" });
    else if (b.due === INVOICE.due) s.current.setTask("toll", "done", `${money(b.n)}, paid today`, { news: `Toll paid, ${money(b.n)}`, end: "Paid" });
    const n: Note = { icon: "check", t: b.id === "reg" ? "Registration renewed" : b.id === "toll" ? "Toll paid" : "Ticket paid", sub: b.to, rows: [["Paid", money(b.n)], ["Receipt", num ? `Ends in ${num}` : "Not added"], ["Saved to", b.id === "reg" ? "Registration" : b.id === "toll" ? "Tolls" : "Tickets"]], btns: num ? [{ t: "View receipt", a: "pay.view", v: JSON.stringify({ b, num }), tone: "line", go: true }] : [] };
    const same = put(n, false, false);
    const at = reply([{ t: b.id === "reg" ? `All done. I’m good to drive until ${end}.` : b.id === "toll" ? "Done, the toll is paid." : "Done, the ticket is paid." }, ...(same ? [] : [{ n }])]);
    if (b.id === "reg") later(at + 1200, () => again(until(b.years)));
    else if (b.rest?.length) later(at + 900, () => { const [n, ...rest] = b.rest!; reply([{ t: `Now the other one, ${money(n.n)}.` }], 500); pay({ ...n, rest, after: b.after }, 1500); });
    else if (b.after) later(at + 700, () => reply([{ t: b.after! }], 500));
  };
  // back from their page
  const left = (mode: PageMode, r: "done" | "closed" | "kept") => {
    if (mode === "official") { if (r === "done") { say("I’ve renewed it"); reply([{ t: "Great. Show me the new card when it comes and I’ll save the date." }]); } return; }
    if (mode === "youtube") return;
    if (mode === "link") {
      if (r !== "done") return ranOut(bill);
      if (put({ icon: "paymentCard", t: `${money(bill.n)} in Link`, sub: `Paying ${bill.to}`, pill: { t: "Paying" }, btns: [] }, false)) return later(1800, () => done(bill, "2207"));
      say("I approved it"); return done(bill, "2207");
    }
    if (r === "done") { say("I’ve paid"); show("receipt"); }
    else if (r === "closed") show("went", 300);
    else { const c = card(); if (c) { used.current.delete(c.id); patch(c.id, {}); } reply([{ t: "Okay, I kept your place. Nothing is paid yet." }]); }
  };
  const act = {
    years: (y: number) => { setSheet(null); say(`Yes, renew for ${inYears(y)}`); pay(reg(y), 700); },
    connect: () => { setSheet(null); s.current.setRules({ link: 1 }); say("Connect Link"); later(300, () => request(bill)); },
    own: () => { setSheet(null); s.current.setRules({ link: 2 }); show("pay", 420); },
    page: () => { setSheet(null); later(260, () => page("card")); },
    later: () => { setSheet(null); say("Pay later"); reply([{ t: bill.id === "reg" ? "Okay. It’s in your tasks when you’re ready." : "Okay, nothing is paid. Ask me when you’re ready." }]); },
    went: (a: 0 | 1 | 2) => {
      setSheet(null);
      const c = card(), told = (t: string) => { if (!c) say(t); }; // with a card behind it, the card answers
      if (a === 0) { told("Yes, it’s paid"); show("receipt", 260); }
      else if (a === 1) { told("No"); unpaid(bill, "Okay. Nothing went through, so you can try again."); }
      else { told("I’m not sure"); put({ icon: "paymentCard", t: `${WHAT[bill.id]}, ${money(bill.n)}`, sub: "I’ll check tomorrow", pill: { t: "Not sure yet" }, btns: [] }, false); reply([{ t: `Okay. I’ll check with ${bill.who} tomorrow and tell you. Don’t pay again until then.` }]); }
    },
    receipt: (num: string | null) => { setSheet(null); done(bill, num); },
    invoice: (a: "pay" | "remind" | "no", f: Found) => {
      setSheet(null);
      const what = f.kind === "toll" ? "Toll invoice" : "Parking ticket", b: Bill = { id: f.kind, n: f.n, t: what, to: f.from, who: f.from, site: f.kind === "toll" ? "ezpassva.com" : "alexandriava.gov", due: f.due };
      if (a === "pay") { say("Yes, pay it"); pay(b, 700); }
      else if (a === "remind") { say(`Remind me on ${f.day}`); if (f.kind === "toll") s.current.setTask("toll", "needs", TOLL, { news: "Toll invoice, $12.40" }); reply([{ t: `Okay. I’ll remind you on ${f.day}, three days before it’s due.` }]); }
      else { say("It’s not mine"); reply([{ t: "Okay, I won’t pay it. If they send another one, show me and I’ll help you dispute it." }]); }
    },
    pick: (l: number[]) => { setSheet(null); const n = l.map((i) => PLATE[i]); say(n.length > 1 ? "Pay both" : `Just ${n[0][0]}`); pay(toll(n.length > 1 ? "Two tolls" : n[0][0], n.reduce((x, y) => x + y[2], 0)), 700); },
  };

  // ── tolls and tickets ──
  const byPlate = () => void reply([{ t: "I found two. Their site only shows the last few days." }, { n: { icon: "highway", t: "Two tolls", sub: "$14.95 in total", list: listed(PLATE), btns: [{ t: "Pay both", a: "tolls.both" }, { t: "Pick which to pay", a: "tolls.pick", tone: "line", own: true }, { t: "These aren’t mine", a: "tolls.no", tone: "plain" }] } }]);
  const read = (f: Found) => { setFound(f); reply([{ t: "Got it. Let me read that." }], 500); show("invoice", 1500); };
  const payTask = (id: TaskId) => { if (id === "toll") { say("Pay the toll invoice"); pay(toll("Toll invoice", 12.4, { due: INVOICE.due }), 700); } else { const y = s.current.rules.once || 1; say(`Yes, renew for ${inYears(y)}`); pay(reg(y), 700); } };

  // ── when a renewal hits a problem. The task keeps what stopped it, so its banner can say so ──
  const REGC = { icon: "dmv" as const, t: "Registration renewal" };
  const scenes: Record<Scene, { t: string; n: Note; end?: string; line?: string; news?: string }> = {
    tolls: { t: "The DMV won’t renew me until two tolls are paid.", end: "Once they clear, I’ll finish the renewal.", line: "Two tolls to pay first", news: "Two tolls to pay before I can renew", n: { icon: "highway", t: "Two tolls to pay first", sub: "$12.75 in total", list: listed(GATE), btns: [{ t: "Pay both, one by one", a: "gate.pay" }, { t: "I already paid these", a: "gate.paid", tone: "line" }] } },
    no: { t: "The DMV needs a new insurance card. The one they have ran out on November 30.", line: "Needs your new insurance card", news: "The DMV needs a new card", n: { icon: "dmv", t: "Almost renewed", sub: "I kept everything else", rows: [["Renewal", "1 year, $45"], ["Payment", "Not paid yet"]], btns: [{ t: "Add my new card", a: "no.card", icon: "camera", own: true }, { t: "I don’t have it yet", a: "no.wait", tone: "line" }] } },
    halfway: { t: "Welcome back. We stopped halfway, but I kept all your answers.", n: { ...REGC, sub: "Step 2 of 4", btns: [{ t: "Carry on", a: "half.go" }, { t: "Start over", a: "half.over", tone: "line" }, { t: "Drop it", a: "half.drop", tone: "plain" }] } },
    closed: { t: "The DMV’s page closed while you were away. I can fill it in again.", line: "Their page closed", news: "The DMV’s page closed", n: { icon: "website", t: REGC.t, sub: "Your answers are saved", btns: [{ t: "Fill it in again", a: "closed.go" }, { t: "Leave it for now", a: "leave", tone: "plain" }] } },
    down: { t: "The DMV’s site isn’t working. I’ll try until 9 PM and let you know.", line: "Their site is down", news: "The DMV’s site is down", n: { ...REGC, sub: "There’s time, it ends March 31", btns: [{ t: "Keep trying", a: "down.go" }, { t: "I’ll do it myself", a: "mine", tone: "line" }] } },
    question: { t: "They asked something I don’t know how to answer. I filled in the rest.", line: "One question left", news: "I couldn’t finish the DMV form", n: { ...REGC, sub: "One question left", btns: [{ t: "I’ll finish it", a: "mine" }, { t: "Call the DMV", a: "call", tone: "line" }, { t: "Leave it for now", a: "leave", tone: "plain" }] } },
    owner: { t: "The DMV shows another owner on my title. Should I keep them?", line: "Another owner on my title", news: "Another owner is on my title", n: { icon: "profile", t: "Another owner", sub: "They may need to sign too", btns: [{ t: "Yes, keep them", a: "owner.yes" }, { t: "No, that’s wrong", a: "owner.no", tone: "line" }] } },
  };
  const waiting = (k: string) => live.current.msgs.some((m) => m.note?.scene === k && !used.current.has(m.id));
  const scene = (k: Scene) => {
    if (waiting(k)) return;
    const c = scenes[k];
    if (c.line) mark("needs", c.line, { news: c.news, scene: k });
    reply([{ t: c.t }, { n: { ...c.n, scene: k } }, ...(c.end ? [{ t: c.end }] : [])]);
  };
  // asked to renew while one is part way
  const stuck = () => { const t = s.current.tasks.find((x) => x.id === "registration"); const k = t?.scene as Scene | undefined ?? (t?.line === REG.agree || t?.line === REG.fill ? "halfway" : undefined); if (!k || t?.state === "done") return false; scene(k); return true; };
  const site = (at: "fill" | "agree", you?: boolean) => later(500, () => s.current.push({ k: "site", at, you, task: "registration" }));
  const carry = (t: string) => { mark("needs", REG.check); const at = reply([{ t }]); later(at + 500, () => go.current()); };

  const acts: Record<string, (v?: string) => void> = {
    "pay.link": (v) => page("link", of(v)), "pay.card": (v) => page("card", of(v)), "pay.again": (v) => request(of(v), true),
    "pay.no": (v) => unpaid(of(v), "Okay, nothing is paid.", true),
    "pay.later": (v) => void reply([{ t: of(v).id === "reg" ? "Okay. It’s in your tasks when you’re ready." : "Okay, nothing is paid. Ask me when you’re ready." }]),
    "pay.tomorrow": () => void reply([{ t: "Okay. I’ll remind you tomorrow." }]),
    "pay.view": (v) => { const { b, num } = JSON.parse(v!); setBill(b); setSlip(num); setSheet("view"); },
    "tolls.both": () => pay(toll("Two tolls", 14.95)), "tolls.pick": () => show("pick", 0),
    "tolls.no": () => void reply([{ t: "Okay, I won’t pay them. If an invoice comes, show me and I’ll help you dispute it." }]),
    "gate.pay": () => { mark("needs", REG.pay, { news: "Registration is ready to pay" }); pay(toll(GATE[0][0], GATE[0][2], { rest: [toll(GATE[1][0], GATE[1][2])], after: "Both are paid. Once they clear, I’ll finish the renewal." })); },
    "gate.paid": () => { mark("running", "Waiting for two tolls to clear", { at: 0.5 }); reply([{ t: "Good. It can take a few days to show. I’ll check each day, then finish the renewal." }]); },
    "no.card": () => { say("Here’s my new insurance card"); mark("needs", REG.pay, { news: "Registration is ready to pay" }); reply([{ t: "Got it. This one’s good until November 30, 2026, so the DMV can carry on." }]); show("years", 2600); },
    "no.wait": () => { mark("running", "Waiting for your new card", { at: 0.6 }); reply([{ t: "No problem. I’ll keep your place. Show me the card when it comes." }]); },
    "half.go": () => site("agree"),
    "half.over": () => { s.current.setPapers({ own: undefined, home: undefined }); carry("Okay, from the top."); },
    "half.drop": () => { s.current.setTask("registration", "done", "You stopped this one", CANCELED); reply([{ t: "Okay, I dropped it. Nothing was sent to the DMV." }]); },
    "closed.go": () => { mark("running", REG.fill, { at: 0.4 }); site("fill"); },
    "down.go": () => { mark("running", "Their site is down, I’m trying", { at: 0.4 }); reply([{ t: "Okay. I’ll keep trying." }]); later(12000, () => carry("The DMV’s site is back, so I’ll carry on.")); },
    mine: () => { mark("running", REG.fill, { at: 0.4 }); site("fill", true); },
    call: () => void reply([{ t: "Their office is open until 5 PM. Ask for registration renewals, and tell me what they say. I’ll keep the form as it is." }]),
    leave: () => { mark("needs", REG.check, { news: "Finish the DMV form" }); reply([{ t: "Okay. It’s in your tasks when you’re ready." }]); },
    "owner.yes": () => carry("Okay, I’ll keep them. I’ll tell you if they need to sign."),
    "owner.no": () => carry("Okay. I’ll leave them out, and tell the DMV the title is wrong."),
    "state.open": () => page("official"), "state.done": () => void reply([{ t: "Great. Show me the new card when it comes and I’ll save the date." }]),
    "fake.check": byPlate, "fake.who": () => void reply([{ t: "It came from an email address, not a toll company. Delete it, and don’t tap the link." }]),
    "ticket.again": () => { say("Take it again"); read(TICKET); }, "ticket.type": () => { setFound({ ...TICKET, num: "" }); show("invoice", 300); },
  };

  const heard = (q: string): boolean => {
    const st = /renew (?:it |my registration )?in ([a-z]+(?: [a-z]+)?)/i.exec(q)?.[1].trim();
    if (st && !/virginia|time|march/i.test(st)) {
      say(q);
      const p = s.current.papers, plate = s.current.car?.plate || p.plate?.split(" · ")[0], name = st.replace(/\b[a-z]/g, (c) => c.toUpperCase()), rows = [["Title number", p.title && `Ends in ${p.title}`], ["Plate", plate], ["Insurance policy", p.policy && `Ends in ${p.policy}`]].filter((r): r is [string, string] => !!r[1]);
      reply([{ t: `Not yet, but it’s quick on their site.${rows.length ? " Copy these from me." : ""}` }, { n: { icon: "dmv", t: `${name} renewal`, sub: "They ask for three things", rows, copy: true, btns: [{ t: "Open the official site", a: "state.open", icon: "openLink", go: true }, { t: "I’ve renewed it", a: "state.done", tone: "line" }] } }]);
      return true;
    }
    if (/toll/i.test(q) && /real|fake|scam|legit/i.test(q)) { say(q); reply([{ t: "I don’t think so. The link isn’t from any toll company I know." }, { n: { icon: "info", t: "Don’t pay from this text", sub: "Fake toll texts are common", btns: [{ t: "Check for real tolls", a: "fake.check" }, { t: "Show me who sent it", a: "fake.who", tone: "line" }] } }]); return true; }
    if (/toll/i.test(q) && /invoice|bill/i.test(q)) { if (/\bpay\b/i.test(q)) { say(q); pay(toll("Toll invoice", 12.4, { due: INVOICE.due }), 700); } else { say(q); read(INVOICE); } return true; }
    if (/\bticket\b/i.test(q)) { say(q); reply([{ t: "The ticket number is blurry. Lay it flat in good light and try again." }, { n: { icon: "camera", t: "Parking ticket", sub: "I need the ticket number", btns: [{ t: "Take it again", a: "ticket.again", icon: "camera", own: true }, { t: "Type the number", a: "ticket.type", tone: "line" }] } }]); return true; }
    if (/\btolls\b|any toll|find.*toll/i.test(q)) { say(q); byPlate(); return true; }
    return false;
  };
  return { sheet, setSheet, bill, found, slip, act, acts, heard, left, forget, payTask, scene, stuck, askYears: () => show("years", 300), linkOut: () => { say("Pay the toll invoice"); ranOut(toll("Toll invoice", 12.4, { due: INVOICE.due })); }, linkNo: () => { say("Yes, renew for 1 year"); mark("needs", REG.pay, { news: "Registration is ready to pay" }); refused(reg(1)); } };
}
export type Bills = ReturnType<typeof useBills>;
