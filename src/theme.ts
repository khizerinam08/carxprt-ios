/* CarXprt app tokens (Figma: CarXprt Mobile App (Redesign) variables), each as [light, dark].
   They're named by the job they do, so a colour can change in one look without touching the other.
   Dark: page 2184:3814, mode "Dark · Near black". Surfaces step up as they stack: page, card, on a card, on that. */
const P = {
  bg: ["#EEEEEE", "#0C0C0C"], // the page
  surface: ["#FFFFFF", "#1C1C1C"], // cards, sheets, round buttons
  soft: ["#F4F4F4", "#292929"], // on a card
  tray: ["#E3E3E3", "#292929"], // cards in a conversation
  bubble: ["rgba(224,224,224,0.82)", "#292929"], // what the car says
  up: ["#FFFFFF", "#3B3B3B"], // on one of those
  over: ["#FFFFFF", "rgba(255,255,255,0.08)"], // the second button, a step lighter than whatever it sits on
  inkCard: ["#1A1A1A", "#1C1C1C"], // a black card, only a card in dark
  bar: ["rgba(255,255,255,0.5)", "rgba(28,28,28,0.92)"], // the chat bar's glass
  glass: ["rgba(255,255,255,0.5)", "rgba(255,255,255,0.08)"], // round header buttons
  ink: ["#1A1A1A", "#F2F2F2"], // words, icons, and the main button's fill
  onInk: ["#FFF", "#141414"], // on that fill
  onInkLime: ["#E7F852", "#141414"], // icons that are lime on black, and black on white
  onLime: ["#1A1A1A", "#141414"], // on lime, always black
  black: ["#000", "#F2F2F2"],
  grey: ["#5C5C5C", "#B0B0B0"], // small words
  mute: ["#8A8A8A", "#9A9A9A"],
  faint: ["#BDBDBD", "#6E6E6E"], // days and times you can't pick
  line: ["#E0E0E0", "#333333"],
  hair: ["#EDEDED", "#333333"],
  clear: ["rgba(238,238,238,0)", "rgba(12,12,12,0)"], // the page, see-through
  div: ["#E8E8E8", "rgba(255,255,255,0.1)"], // between lines, on any card
  edge: ["#D5D5D5", "#3B3B3B"], // outlines
  radio: ["#D5D5D5", "#9A9A9A"], // an empty radio or checkbox
  radioFaint: ["#BDBDBD", "#9A9A9A"],
  hole: ["#FFFFFF", "transparent"], // inside it
  radioOn: ["#1A1A1A", "#141414"], // the ring around a picked one's lime dot
  track: ["#EEEEEE", "#292929"], // empty parts of a drawing
  rule: ["#D5D5D5", "#3B3B3B"], // its thin lines
  knob: ["#D5D5D5", "#484848"],
  swOn: ["#1A1A1A", "#E7F852"], swOnKnob: ["#E7F852", "#141414"], swOff: ["#D5D5D5", "#484848"], swOffKnob: ["#FFF", "#F2F2F2"],
  red: ["#D03434", "#FF5A52"],
  lime: ["#E7F852", "#E7F852"], // Brand/Primary
  dim: ["rgba(26,26,26,0.35)", "rgba(0,0,0,0.6)"], // behind a sheet
  ring: ["rgba(0,0,0,0.1)", "rgba(255,255,255,0.2)"], // around a paint colour
  cell: ["#1A1A1A", "#484848"], // a battery's shell
  avatar: ["#FF6F00", "#FF6F00"],
} as const;

type Name = keyof typeof P;
export const C = {} as Record<Name, string>;
let now = 0;
/* The app follows the iPhone's own Light or Dark. App calls this as it draws, so everything under it is drawn again in the new look */
export function paint(dark: boolean) { now = dark ? 1 : 0; for (const k in P) C[k as Name] = P[k as Name][now]; }
paint(false);
export const isDark = () => now === 1;
// a colour used in one place only
export const twin = <T,>(light: T, dark: T): T => (now ? dark : light);
// styles made outside a component: built once for each look, and read from whichever is on
export function styled<T extends object>(make: () => T): T {
  const made: (T | undefined)[] = [], out = {} as T;
  const get = () => (made[now] ??= make());
  for (const k of Object.keys(get()) as (keyof T)[]) Object.defineProperty(out, k, { enumerable: true, get: () => get()[k] });
  return out;
}

// Helvetica Neue ships with iOS, so no font loading is needed
export const F = {
  regular: { fontFamily: "Helvetica Neue", fontWeight: "400" as const },
  medium: { fontFamily: "Helvetica Neue", fontWeight: "500" as const },
};

// one spring for every move, so the drawer, the tab pill and the presses feel alike
export const SPRING = { damping: 26, stiffness: 260, mass: 1 };

// the four tabs, left to right
export const HOME = 0, CHAT = 1, TASKS = 2, MORE = 3;
