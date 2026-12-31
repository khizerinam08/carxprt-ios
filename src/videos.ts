import type { Pic } from "./Agent";
import type { Note, Part } from "./script";
import type { Visit } from "./visits";

/* Videos it finds for you (Figma 2127:13554 to 2127:13984), and parts by price (2127:14086). There are no real videos behind these */
export type Clip = { img: "brakes" | "bleed"; len: string };
const CHECK: Note = { icon: "play", t: "Check your front brake pads", sub: "For the Taycan", video: { img: "brakes", len: "4:12" }, btns: [{ t: "Play", a: "video.play", icon: "play", go: true }, { t: "Show another", a: "video.more", tone: "plain" }] };
export const MORE: Note = { ...CHECK, t: "How worn are your pads?", video: { img: "brakes", len: "6:38" }, btns: [CHECK.btns[0]] };
const PLAY = [CHECK.btns[0]];

export function useVideos({ say, reply, slots, page }: { say: (t?: string, pic?: Pic) => void; reply: (p: Part[], wait?: number) => number; slots: (v: Visit, t?: string) => void; page: () => void }) {
  const general = () => void reply([{ t: "This one isn’t about a Taycan, so check each step with me." }, { n: { icon: "play", t: "Bleeding brakes at home", sub: "Any car", pill: { t: "General video" }, video: { img: "bleed", len: "9:48" }, btns: [PLAY[0], { t: "Book it instead", a: "video.book", tone: "line" }] } }]);
  const none = (t: string) => void reply([{ t: "I couldn’t find one I’d trust." }, { n: { icon: "service", t, sub: "Two other ways", btns: [{ t: "Talk me through it", a: "video.talk", v: t }, { t: "Book it instead", a: "video.ask", tone: "line" }] } }]);
  const fromCall = () => void reply([{ t: "You asked for this on our call, so I kept it here for you." }, { n: { ...CHECK, pill: { t: "From our call" }, btns: PLAY } }]);
  const acts: Record<string, (v?: string) => void> = {
    "video.more": () => void reply([{ t: "Here’s another one that matches my wheels." }, { n: MORE }]),
    "video.book": () => slots({ job: "fluid", where: "Riverside Porsche", when: "", stay: "Loaner car" }, "Riverside Porsche can do it while they change the fluid."),
    "video.ask": () => void reply([{ t: "Okay. I’ll ask Riverside Porsche for a time and show you before I book." }]),
    "video.talk": (v) => void reply(/suspension/i.test(v ?? "") ? [{ t: "Park me on flat ground and leave me on for a minute." }, { t: "Now look at the gap above each wheel. All four should match." }, { t: "Tell me if one side sits lower, or if you hear a hiss." }] : [{ t: "Sure. Tell me what you see or hear first, and we’ll go one step at a time." }]),
    "video.youtube": page,
  };
  const heard = (q: string): boolean => {
    if (/\b(find|buy|cheap\w*|price\w*|cost of)\b/i.test(q) && /\b(pads?|parts?|rotors?)\b/i.test(q)) { say(q); reply([{ n: PARTS }]); return true; }
    const asks = /\bvideo\b|show me how|how (do|can|should) i|\bplay\b/i.test(q);
    if (/last week/i.test(q) || (asks && /charge port/i.test(q))) { say(q); reply([{ t: /last week/i.test(q) ? "It was taken down, but I found a newer one." : "This one matches my charge port." }, { n: { icon: "play", t: "Clean your charge port", sub: "2:40", btns: PLAY } }]); return true; }
    if (!asks) return false;
    if (/bleed/i.test(q)) { say(q); general(); return true; }
    if (/pressure/i.test(q)) { say(q); reply([{ t: "That one only plays on YouTube." }, { n: { icon: "play", t: "Set your tire pressure", sub: "3:05", btns: [{ t: "Open YouTube", a: "video.youtube", icon: "openLink", go: true }] } }]); return true; }
    if (/brake|pad/i.test(q)) { say(q); reply([{ t: "This one matches my wheels." }, { n: CHECK }]); return true; }
    if (/suspension/i.test(q)) { say(q); none("Air suspension"); return true; }
    if (/\bvideo\b|show me how/i.test(q)) { say(q); none("No video for this"); return true; }
    return false;
  };
  return { heard, acts, fromCall };
}
// days: how soon you can have it. mi: how far the shop is, online ones last
export type Offer = { shop: string; n: number; get: string; days: number; mi: number };
export const OFFERS: Offer[] = [
  { shop: "Ridgeline Parts", n: 189, get: "Arrives Dec 13", days: 5, mi: 900 }, { shop: "PadStop", n: 214, get: "Arrives Dec 10", days: 2, mi: 901 },
  { shop: "Riverside Porsche", n: 268, get: "Pick up today", days: 0, mi: 2.4 }, { shop: "Old Town Auto Parts", n: 279, get: "Pick up tomorrow", days: 1, mi: 4.6 },
];
export const PARTS: Note = { icon: "priceTag", t: "Front brake pads", sub: "", shop: true, btns: [] };
