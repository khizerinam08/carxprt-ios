import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Place } from "./Finder";
import { REG, answersLine, openAnswers, stopped, useCars, type Papers } from "./store";
import { useVisits, type Visit } from "./visits";
import { PARTS as PADS } from "./videos";
import { useScript, type Note, type Part } from "./script";

/* The one agent you talk to on Home (Figma 915:8293, "Chat modules"). There's a single running conversation,
   no chat list. What you type, send from the + menu, or tap on a card gets an answer after a beat of typing dots:
   a line that streams in, a card, or both. Front-end only: every flow is scripted. */

export type Card =
  | "parts" | "offer" | "where" | "questions" | "answers" | "days" | "daysDone" | "times" | "timesDone"
  | "details" | "working" | "needs" | "booked" | "registration" | "check" | "receipt"
  | "task" | "gate" | "choices" | "analyse" | "findings" | "quick" | "yours" | "gaps" | "confirm"
  | "ask" | "readCard" | "sendCheck"
  | "slots" | "placeAsk" | "full" | "late" | "visited" | "offerAuto" | "count" | "newPlace" | "busy" | "nothing"
  | "soon" | "plans" | "often" | "planned" | "note";
export type Pic = "brake" | "receipt";
export type Msg = { id: number; from: "me" | "car"; text?: string; card?: Card; pic?: Pic; mark?: string; visit?: Visit; note?: Note; r?: string }; // r: what it’s scheduling

// the service centers it starts with; ones you find on the map or add yourself join the list
const DEALERS: Place[] = [
  { name: "Riverside Porsche", city: "Alexandria, VA", rating: "4.7", reviews: "1,284", mi: "2.4" },
  { name: "Porsche Tysons", city: "Tysons, VA", rating: "4.6", reviews: "2,031", mi: "9.8" },
  { name: "Metro Honda", city: "San Jose, CA", rating: "4.4", reviews: "912", mi: "5.1" },
];
export const SYMPTOMS = ["Grinding or squealing when braking", "Pulls to one side when braking", "Brake pedal feels soft or shakes", "Warning light on the dash"];
export const VISITS = ["Wait at the dealer", "Loaner car", "Ride home"];
export const VISIT_NOTES = ["Waiting at the dealer.", "Loaner car requested.", "Ride home requested."];
export const SERVICE = { short: "Brake pads and rotor check, $640", booked: "Brake pads and rotor check · $640", desc: "Includes front pads, rotor measurement and a brake fluid check." };

// December starts on a Monday. Days you can't book are greyed out; the 8th is today
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const CLOSED = new Set([1, 2, 3, 4, 5, 6, 7, 13, 14, 15, 20, 21, 24, 25, 27, 28]);
export const TODAY = 8;
export const dayName = (d: number) => `${WEEKDAYS[(d - 1) % 7]}, Dec ${d}`;
export const PARTS = [
  { name: "Morning", hours: "8–12", at: "9:30 AM" },
  { name: "Afternoon", hours: "12–4", at: "1:00 PM" },
  { name: "Evening", hours: "4–7", at: "4:30 PM" },
];
// how many times are open in each part of a day (0 = full), as the dealer's site shows them
const OPEN_AT: Record<number, number[]> = { 9: [2, 0, 1], 11: [1, 3, 0] };
export const openAt = (day: number, part: number) => OPEN_AT[day]?.[part] ?? [2, 1, 0, 3, 1][(day + part * 2) % 5];
export const firstOpen = (day: number) => Math.max(0, PARTS.findIndex((_, p) => openAt(day, p) > 0));
export const BUSY = { day: 9, part: 0, what: "Standup" }; // what your calendar has, once it's connected

// "Analyse my car" (Figma 1129:8287 to 1129:8921)
export const READING = ["Reading your car data", "Checking for recalls", "Working out service dates", "Writing your report"];
export const QUICK: { q: string; a: string[] }[] = [
  { q: "When were the pads last changed?", a: ["This year", "One to two years ago", "Never, as far as I know", "Not sure"] },
  { q: "How do the brakes feel?", a: ["Fine", "Grinding or squealing", "Soft or shaky", "Not sure"] },
];

export const STEPS = ["Fetching your booking details", "Checking your profile", "Filling in the details", "Finding available times"];
export const CALENDARS = [
  { name: "Google Calendar", logo: require("../assets/img/gcal.png") },
  { name: "Outlook Calendar", logo: require("../assets/img/outlook.png") },
  { name: "iCloud Calendar", logo: require("../assets/img/icloud.png") },
];

export const HOME_ASK = "Do we still live at 214 Duke Street?";
export const MOVED = "No, we moved", HOMES = ["Yes, same place", MOVED], OWNS = ["I own you", "I lease you", "Still paying"];

export type Slot = { day: number; part: number };
export type Booking = {
  dealer: number; preferred: boolean; symptoms: number[]; other: string; visit: number; mileage: string;
  days: number[]; times: Record<number, number>; step: number; slot: Slot | null;
  alwaysOpen: boolean; alwaysNext: boolean; added: boolean; insured: boolean;
};
const START: Booking = {
  dealer: 0, preferred: true, symptoms: [0, 1], other: "", visit: 1, mileage: "18,420",
  days: [9, 11], times: { 9: 0, 11: 1 }, step: 0, slot: null,
  alwaysOpen: false, alwaysNext: false, added: false, insured: false,
};
export const slotSaid = (s: Slot) => `${WEEKDAYS[(s.day - 1) % 7]} Dec ${s.day}, ${PARTS[s.part].at}`;

const ANSWERS: [RegExp, string][] = [
  [/brake|pad/i, "Your front pads are at about 3 mm, so they’re due in about 2 days. I have quotes from 3 shops; the best is $412 at Porsche FTL. Want me to book it?"],
  [/service|maintenance|20k|oil/i, "Your 20k service is on Nov 17 at 9:00 AM with Porsche FTL. It covers the cabin filter, brake fluid check and a tire rotation. Want me to confirm it?"],
  [/cost|spen[dt]|how much|money|price/i, "This year you’ve spent $2,140 on the Taycan: $1,320 on service, $560 on tires and $260 on registration. Want the breakdown by month?"],
  [/sell|worth|trade|value/i, "Your Taycan is worth about $78,500 to a private buyer and $72,000 as a trade-in today. Want me to ask dealers for offers?"],
  [/charge|range|battery/i, "You’re at 78%, about 214 miles of range. The nearest fast charger is 2.3 miles away at the Galleria. Want directions?"],
  [/pressure/i, "Front 35 psi, rear 37 psi. The front left dropped 2 psi this week, so worth a look."],
  [/thank/i, "Anytime."],
  [/^(hi|hey|hello)\b/i, "Hey Sam! What can I help with today: service, costs, or something else about the Taycan?"],
];
export const answer = (q: string) =>
  ANSWERS.find(([re]) => re.test(q))?.[1] ?? "Got it. I’ll look into that and come back to you here in a moment.";

export type Action =
  | "offer.other" | "offer.yes" | "where.go" | "questions.go" | "days.go" | "times.go"
  | "details.allow" | "needs.date" | "needs.go" | "check.go" | "receipt.go"
  | "choices.go" | "find.book" | "quick.go" | "yours.go" | "gaps.go" | "confirm.change" | "confirm.go"
  | "read.go" | "read.again" | "send.go" | "send.no";

// the chat is kept on the phone. Come back within a day and it's where you left it; after that you get a new one,
// and the old one is a scroll up away
const NEW_EACH_OPEN = true; // for now, while we try the scroll up: opening the app always starts a new chat. false: only after a day
export const forgetChat = () => { AsyncStorage.removeItem(KEPT).catch(() => {}); };
const KEPT = "carxprt.chat.4", DAY = 24 * 60 * 60 * 1000;
type Kept = { at: number; msgs: Msg[]; prev: Msg[]; used: number[]; b: Booking; places: Place[]; quick: { at: number; picks: number[] } };
const EARLIER: Msg[] = [
  { id: 1, from: "me", text: "Is my tire rotation booked?" },
  { id: 2, from: "car", text: "Not yet. It’s due in 1,200 miles, so there’s time." },
  { id: 3, from: "me", text: "How’s my tire pressure?" },
  { id: 4, from: "car", text: "Front 35 psi, rear 37 psi. The front left dropped 2 psi this week, so worth a look." },
  { id: 5, from: "me", text: "Thanks" },
  { id: 6, from: "car", text: "Anytime." },
];
// a new owner's first words with the car, from Get started: nothing it couldn't know yet
const HELLO = (name: string, person: string): Msg[] => [
  { id: 1, from: "car", text: `Hey ${person}, I’m your ${name}. Good to meet you.` },
  { id: 2, from: "me", text: "What can you do for me?" },
  { id: 3, from: "car", text: "I can book my own service, renew my registration and check for recalls. You approve before anything is booked or paid." },
];
// a chat that's put away: no day marks, and a job that was cut off is at the point where it needs you
const rest = (l: Msg[]) => l.filter((m) => !m.mark).map((m) => (m.card === "working" ? { ...m, card: "needs" as const } : m.card === "count" && m.visit && (m.visit.st === "count" || m.visit.st === "send") ? { ...m, visit: { ...m.visit, st: "hold" as const } } : m));

// name: the car you're talking to, or null before you've added one
export function useAgent(name: string | null, locked = false, fresh = false, person = "John", bare = false, onBooked?: (day: number) => void) {
  const who = useRef(name);
  who.current = name;
  const [places, setPlaces] = useState(DEALERS);
  const [read, setRead] = useState(0); // how far the analysis has got
  const [quick, setQuick] = useState({ at: 0, picks: [1, 1] });
  const [links, setLinks] = useState(["Calendar"]); // what's connected on the Fill the gaps card
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [prev, setPrev] = useState<Msg[]>([]); // the conversation before this one
  const [typing, setTyping] = useState(false);
  const [streamId, setStreamId] = useState<number | null>(null);
  const [status, setStatus] = useState<string | null>(null); // the line under "Taycan" while it works for you
  const [b, setB] = useState<Booking>(START);
  const [calSheet, setCalSheet] = useState(false); // "Connect your calendar" (Figma 988:8451)
  const [calendar, setCalendar] = useState<number | null>(null); // which one you connected
  const [listOpen, setListOpen] = useState<Set<number>>(new Set()); // "where" cards showing every dealer
  const used = useRef(new Set<number>()); // cards you've already answered
  const nid = useRef(1);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (ms: number, fn: () => void) => { timers.current.push(setTimeout(fn, ms)); };

  const store = useCars(), { owner, dayOff, setDayOff } = store;
  const hush = () => { timers.current.forEach(clearTimeout); timers.current = []; setTyping(false); setStreamId(null); setStatus(null); setRead(4); };
  const now: Omit<Kept, "at"> = { msgs, prev, used: [...used.current], b, places, quick };
  const live = useRef(now); live.current = now;
  const seen = useRef(0); // when you were last here; 0 while there's nothing to keep
  const keep = () => { if (seen.current) { seen.current = Date.now(); AsyncStorage.setItem(KEPT, JSON.stringify({ at: seen.current, ...live.current })).catch(() => {}); } };
  useEffect(keep, [msgs, prev, b, places, quick]);
  const newChat = () => { const { msgs: m, prev: p } = live.current; if (m.length) { hush(); setPrev([...p, ...rest(m)]); setMsgs([]); } };
  // the old conversation goes back above whatever you've said since
  const resume = () => { setMsgs((m) => [...prev, ...(m.length ? [{ id: nid.current++, from: "car" as const, mark: "Today" }] : []), ...m]); setPrev([]); setDayOff(false); };
  // signing in brings your chat back; a new owner has only said hello, and theirs isn't kept
  useEffect(() => {
    if (!owner.n) return;
    let on = true;
    seen.current = 0; hush();
    const open = (k: Kept) => {
      if (!on) return;
      const gone = NEW_EACH_OPEN || Date.now() - k.at > DAY, all = [...k.prev, ...k.msgs];
      nid.current = Math.max(0, ...all.map((m) => m.id)) + 1; used.current = new Set(k.used);
      setB(k.b); setPlaces(k.places); setQuick(k.quick);
      setPrev(gone ? rest(all) : k.prev); setMsgs(gone ? [] : rest(k.msgs));
      if (owner.back) seen.current = Date.now();
    };
    const none = { at: 0, msgs: [], used: [], b: START, places: DEALERS, quick: { at: 0, picks: [1, 1] } };
    if (!owner.back) open({ ...none, prev: who.current ? HELLO(who.current, person) : [] });
    else Promise.race([AsyncStorage.getItem(KEPT), new Promise<null>((r) => setTimeout(() => r(null), 1500))]).then((v) => (v ? JSON.parse(v) : { ...none, prev: EARLIER })).catch(() => ({ ...none, prev: EARLIER })).then(open);
    return () => { on = false; };
  }, [owner.n]);
  useEffect(() => {
    const l = AppState.addEventListener("change", (s) => {
      if (s === "active" && seen.current && Date.now() - seen.current > DAY) newChat();
      keep();
    });
    return () => l.remove();
  }, []);
  useEffect(() => { if (dayOff) newChat(); }, [dayOff]);

  const say = (text?: string, pic?: Pic) => { const id = nid.current++; setMsgs((m) => [...m, { id, from: "me", text, pic }]); };
  // the car's turn: typing dots, then each part in order (a line streams in, a card fades in under it)
  const reply = (parts: Part[], wait = 900 + Math.random() * 500) => {
    setTyping(true);
    let at = wait;
    later(at, () => setTyping(false));
    for (const p of parts) {
      later(at, () => {
        const id = nid.current++;
        if ("t" in p) setStreamId(id);
        setMsgs((m) => [...m, "t" in p ? { id, from: "car", text: who.current && who.current !== "Taycan" ? p.t.replace(/Taycan( 4S)?/g, who.current).replace("Hey Sam", `Hey ${person}`) : p.t.replace("Hey Sam", `Hey ${person}`) } : "n" in p ? { id, from: "car", card: "note", note: p.n } : { id, from: "car", card: p.c, visit: p.v, r: p.r }]);
      });
      at += "t" in p ? Math.ceil(p.t.split(" ").length / 2) * 45 + 250 : 400;
    }
    return at;
  };
  // the same card, now saying something else
  const patch = (id: number, p: Partial<Msg>) => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, ...p } : x)));
  // an answered form folds into its short summary
  const swap = (from: Card, to: Card) => setMsgs((m) => {
    const i = m.map((x) => x.card).lastIndexOf(from);
    if (i < 0) return m;
    const c = [...m]; c[i] = { ...c[i], card: to }; return c;
  });

  const visits = useVisits({ say, reply, patch, used, live, store, auto: !!store.car?.auto, setAuto: (auto) => { if (store.car) store.update(store.car.id, { auto }); } });
  useEffect(() => { visits.forget(); script.bills.forget(); }, [owner.n]);

  const offer = () => reply([{ t: "From the photo, your front pads are worn down to the backing plate. Best not to wait on this one." }, { c: "offer" }]);
  const send = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    if (who.current && !locked && (script.heard(q) || visits.heard(q))) return;
    say(q);
    if (who.current && locked && /slot|book|appointment|grind|nois|squeal|squeak|renew|regist|change my/i.test(q)) {
      reply([{ t: /grind|nois|squeal|squeak/i.test(q) ? "Grinding when you brake often means worn pads. " + (fresh ? "I can book the visit once your free week starts." : "Booking a visit for you needs a plan, since your free trial has ended.") : fresh ? "I can do that once your free week starts. It costs nothing today." : "I can’t book this one yet. Your free trial has ended, so it needs a plan." }, { c: "gate" }, { t: "You can still ask me anything about your Taycan here." }]);
      return;
    }
    if (!who.current) reply([{ t: "Add your car first and I can answer that. A photo of it is enough." }]);
    else if (/analy[sz]e|report/i.test(q)) analyse(false);
    else if (/^change my/i.test(q)) reply([{ t: "Sure. Pick the days that work and I’ll look again." }, { c: "days" }]);
    else if (/insur/i.test(q) && /quote|compar|cheap|better|price|cost|shop|switch|renew/i.test(q)) reply([{ t: "I don’t shop for insurance. I keep your policy and card here, and I’ll remind you before it runs out." }]);
    else if (/(registration|reg) card/i.test(q)) reply([{ t: "Got it. Here’s what I read. One thing to check." }, { c: "readCard" }]);
    else if (/regist|renew/i.test(q)) { if (store.papers.license || reg?.state === "done" || reg?.line === REG.pay) renew(); else setTimeout(renew, 700); }
    else if (/detail|insurance|profile|check my/i.test(q)) reply([{ t: "Before I book, can you check these? Your insurance card on file ran out on Nov 30." }, { c: "check" }]);
    else if (/pressure|thank/i.test(q)) reply([{ t: answer(q) }]);
    // a longer job becomes a task of its own, so it doesn't take over the chat (Figma 1690:19445)
    else if (/grind|nois|squeal|squeak/i.test(q)) reply([{ t: "On it. I’ve started a booking task so it doesn’t take over this chat." }, { c: "task" }, { t: "Ask me anything else here. I’ll flag the booking when it needs you." }]);
    else if (/slot|book|appointment/i.test(q)) reply([{ t: "Your front pads are at about 3 mm, so they’re due in about 2 days. Best not to wait on this one." }, { c: "offer" }]);
    else if (/receipt|invoice/i.test(q)) { reply([{ t: "Got it. Here’s what I read from the receipt. One thing to check." }, { c: "receipt" }]); }
    else if (/part|pad|brake|rotor|tire/i.test(q)) reply([{ n: PADS }]);
    else reply([{ t: answer(q) }]);
  };
  // it reads what it has, a step at a time, then says what it found
  const analyse = (ask = true) => {
    if (ask) say("Analyse my car");
    setRead(0);
    const at = reply([{ c: "analyse" }], 600);
    [1, 2, 3, 4].forEach((n) => later(at + 1000 * n, () => setRead(n)));
    later(at + 4300, () => reply([{ t: "Done. Two things need you. The rest looks fine." }, { c: "findings" }]));
  };
  // how it will book for you, after Get started (Figma 1737:8089)
  const choices = () => { reply([{ t: bare ? "Hey Sam, good to be here." : "Hey Sam, I’m all set up." }, { t: "Here’s how I’ll book my own service. Change anything you like." }, { c: "choices" }]); };
  const askQuick = () => { setQuick({ at: 0, picks: [1, 1] }); reply([{ t: "Two quick questions so I get the brake quote right." }, { c: "quick" }]); };
  const bookBrakes = () => { say("Book the brake pads"); askQuick(); };
  // a place picked on the map becomes the one to book
  const pickPlace = (p: Place) => {
    const i = places.findIndex((x) => x.name === p.name);
    if (i < 0) setPlaces((l) => [...l, p]);
    setB((v) => ({ ...v, dealer: i < 0 ? places.length : i }));
  };
  // from the + menu: a photo of the brakes, or a receipt
  const sendPhoto = () => { say("There's a grinding noise when I brake.", "brake"); offer(); };
  const sendReceipt = () => { say(undefined, "receipt"); reply([{ t: "Got it. Here’s what I read from the receipt. One thing to check." }, { c: "receipt" }]); };

  // renewing the registration: your license first, if it doesn't have it, then only the answers it's missing
  const [licSheet, setLicSheet] = useState(false), [titleSheet, setTitleSheet] = useState(false);
  const reg = store.tasks.find((t) => t.id === "registration");
  const needAnswers = (p: Papers) => { const n = openAnswers(p); store.setTask("registration", "needs", answersLine(n), { news: ["Check the DMV form", "Registration needs one answer", "Registration needs two answers"][n] }); return n; };
  const renew = (): void => {
    if (script.bills.stuck()) return;
    const p = store.papers, car = store.car;
    if (reg?.state === "done" && !stopped(reg)) return void reply([{ t: `That’s done. My registration is ${reg.line.startsWith("Good") ? reg.line.replace("Good", "good").replace("Mar ", "March ") : "good until March 31, 2027"}.` }]);
    if (reg?.line === REG.pay) return script.bills.askYears();
    if (!car?.plate && !p.plate) return void reply([{ t: "I need my plate number for that. Add it in Edit car and I’ll fill in the DMV form." }]);
    if (!p.license) return setLicSheet(true);
    if (!p.title) return setTitleSheet(true);
    if (live.current.msgs.some((m) => ((m.card === "ask" && openAnswers(p) > 0) || m.card === "sendCheck") && !used.current.has(m.id))) return; // still waiting in the chat
    const n = needAnswers(p);
    reply(n ? [{ t: `I filled in most of the DMV form. I just need ${n > 1 ? "two answers" : "one answer"} from you.` }, { c: "ask" }] : [{ t: "Check this, then I’ll send it." }, { c: "sendCheck" }]);
  };
  const again = useRef(renew); again.current = renew;
  const script = useScript({ say, reply, patch, live, used, store, slots: visits.slots, want: visits.want, renew });
  const start = () => { say("Renew my registration"); renew(); };
  const saveTitle = (title: string) => { store.setPapers({ title }); setTitleSheet(false); setTimeout(() => again.current(), 500); };
  const saveLicense = (license: string) => { store.setPapers({ license }); setLicSheet(false); setTimeout(() => again.current(), 500); };
  const sendAnswers = (id: number, own: string, home?: string) => {
    if (used.current.has(id)) return;
    used.current.add(id);
    const moved = home === MOVED, p = { ...store.papers, own, home, ...(moved && { zip: undefined }) };
    store.setPapers(p); needAnswers({ ...p, home: home ?? "-" });
    say(home ? `${own}. ${home}` : own);
    reply([{ t: moved ? "Add our new address here, then I’ll send it." : "Check this, then I’ll send it." }, { c: "sendCheck" }]);
  };
  // back in the chat after their site
  const tell = (t: string, card?: Card) => reply(card ? [{ t }, { c: card }] : [{ t }], 500);

  // a tap on a card's main button; each card answers once
  const act = (id: number, a: Action) => {
    if (used.current.has(id)) return;
    used.current.add(id);
    const dealer = places[b.dealer].name;
    if (a === "read.go") { say("Save these"); reply([{ t: "Saved. I’ll use these whenever a form asks." }]); }
    else if (a === "read.again") { say("Take the photo again", "receipt"); reply([{ t: "Got the new one. Here’s what it says." }, { c: "readCard" }]); }
    else if (a === "send.go") { say("Looks right, send it"); store.setTask("registration", "running", REG.fill, { at: 0.4 }); setTimeout(() => store.push({ k: "site", at: "fill", task: "registration" }), 700); }
    else if (a === "send.no") { say("Not yet"); reply([{ t: "Okay, nothing is sent. It’ll be in your tasks when you’re ready." }]); }
    else if (a === "choices.go") { say("Looks good"); reply([{ t: "Great, that’s how I’ll do it. Ask me to book something, or tell me when I was last serviced and I’ll work out what’s next." }]); }
    else if (a === "find.book") bookBrakes();
    else if (a === "quick.go") reply([{ t: "Is this still right? I’ll use it for the booking." }, { c: "yours" }]);
    else if (a === "yours.go") { say("Looks right"); reply([{ t: "I’m missing your past service. Connect these and I’ll fill it in." }, { c: "gaps" }]); }
    else if (a === "gaps.go") { setB((v) => ({ ...v, slot: { day: 10, part: 0 }, visit: 1 })); reply([{ t: `${dealer} can do the brakes on Wednesday. Book it?` }, { c: "confirm" }]); }
    else if (a === "confirm.change") { say("Change"); reply([{ t: "Sure. Pick the days that work and I’ll look again." }, { c: "days" }]); }
    else if (a === "confirm.go") { say("Confirm"); onBooked?.(b.slot?.day ?? 9); reply([{ c: "booked" }, { t: "You’re all set. I’ll remind you the day before and bring the loaner details." }]); }
    else if (a === "offer.other") {
      say("Choose another");
      setListOpen((s) => new Set(s).add(nid.current + 1)); // the where card comes right after the line
      reply([{ t: "Sure. Here are the closest service centers that can do it." }, { c: "where" }]);
    }
    else if (a === "offer.yes") { say("Yes, book it"); reply([{ t: "Happy to. Your usual dealer is closest, but you can pick another." }, { c: "where" }]); }
    else if (a === "where.go") { say(`Book at ${dealer}`); reply([{ c: "questions" }]); }
    else if (a === "questions.go") { swap("questions", "answers"); reply([{ c: "days" }], 700); }
    else if (a === "days.go") {
      setB((v) => ({ ...v, times: Object.fromEntries(v.days.map((d) => [d, v.times[d] ?? firstOpen(d)])) }));
      swap("days", "daysDone"); reply([{ c: "times" }], 700);
    }
    else if (a === "times.go") { swap("times", "timesDone"); reply([{ c: "details" }], 700); }
    else if (a === "details.allow") {
      say("I agree. Please book it.");
      // the closest open time to what you asked for is picked for you; you can change it, or your calendar moves it
      setB((v) => { const d = v.days[0] ?? 9; return { ...v, step: 0, slot: { day: d, part: v.times[d] ?? firstOpen(d) } }; });
      setStatus(`Booking at ${dealer}…`);
      const at = reply([{ c: "working" }]);
      // it works through the dealer's site a step at a time, then finds your times have filled up
      [1, 2, 3].forEach((step, i) => later(at + 1100 * (i + 1), () => setB((v) => ({ ...v, step }))));
      later(at + 1100 * 3 + 1600, () => { swap("working", "needs"); setStatus("Needs you"); });
    } else if (a === "needs.date") {
      say("Choose another date"); setStatus(null);
      reply([{ t: "Sure. Pick the days that work and I’ll look again." }, { c: "days" }]);
    } else if (a === "needs.go") {
      say(slotSaid(b.slot ?? { day: 9, part: 2 })); setStatus(null); onBooked?.(b.slot?.day ?? 9);
      reply([{ c: "booked" }, { t: "You’re all set. I’ll remind you the day before and bring the loaner details." }]);
    } else if (a === "check.go") { say("All correct, book it"); reply([{ t: "Thanks. I’ve saved your details and I’m booking it now." }]); }
    else if (a === "receipt.go") { say("Save to service history"); reply([{ t: "Saved. It’s under Brakes in your service history, and I’ll check the pads again at 38,000 mi." }]); }
  };

  const connect = (i: number) => {
    setCalendar(i); setCalSheet(false);
    // the 9:00 standup takes Tuesday morning out, so the booking moves to the first free time that day
    setB((v) => (v.slot && v.slot.day === BUSY.day && v.slot.part === BUSY.part ? { ...v, slot: { day: BUSY.day, part: 2 } } : v));
  };

  const answered = (id: number) => used.current.has(id);
  const showList = (id: number) => setListOpen((s) => new Set(s).add(id));
  return { start, visits, script, patch, renew, sendAnswers, licSheet, setLicSheet, saveLicense, titleSheet, setTitleSheet, saveTitle, tell, places, pickPlace, choices, analyse, bookBrakes, read, quick, setQuick, links, setLinks, msgs, prev, resume, typing, streamId, status, b, setB, send, sendPhoto, sendReceipt, act, answered, calSheet, setCalSheet, calendar, connect, listOpen, showList };
}

export type AgentApi = ReturnType<typeof useAgent>;
export const AgentCtx = createContext<AgentApi | null>(null);
export const useAgentCtx = () => useContext(AgentCtx)!;
