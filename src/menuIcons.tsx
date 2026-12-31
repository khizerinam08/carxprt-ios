import Svg, { Path } from "react-native-svg";
import { C } from "./theme";

/* The side menu's outline icons (Figma 1690:20772), drawn from its vectors: 24 box, 1.75 line. Outline on purpose; the rest of the app uses solid ones */
const ICONS = {
  home: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8 M3 10a2 2 0 0 1 .7-1.53l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  voice: "M2 10v3 M6 6v11 M10 3v18 M14 8v7 M18 5v13 M22 10v3",
  live: "M3 7V5a2 2 0 0 1 2-2h2 M17 3h2a2 2 0 0 1 2 2v2 M21 17v2a2 2 0 0 1-2 2h-2 M7 21H5a2 2 0 0 1-2-2v-2 M10.2 8h3.6l1 1.5H16a1.3 1.3 0 0 1 1.3 1.3V15a1.3 1.3 0 0 1-1.3 1.3H8A1.3 1.3 0 0 1 6.7 15v-4.2A1.3 1.3 0 0 1 8 9.5h1.2z M13.6 12.8a1.6 1.6 0 1 1-3.2 0a1.6 1.6 0 0 1 3.2 0z",
  events: "M8 2v4 M16 2v4 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M3 10h18",
  car: "M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2 M9 17a2 2 0 1 1-4 0a2 2 0 0 1 4 0z M9 17h6 M19 17a2 2 0 1 1-4 0a2 2 0 0 1 4 0z",
  plug: "M12 22v-5 M9 8V2 M15 8V2 M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z",
  // buyer mode (2323:7397, 2326:12056), from the same set
  tag: "M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z M9 7.5a1.5 1.5 0 1 1-3 0a1.5 1.5 0 0 1 3 0z",
  bookmark: "M19 21l-7-4l-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",
  search: "M21 21l-4.34-4.34 M19 11a8 8 0 1 1-16 0a8 8 0 0 1 16 0z",
  compass: "M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0z M16.24 7.76l-2.12 6.36l-6.36 2.12l2.12-6.36z",
  gauge: "M12 14l4-4 M3.34 19a10 10 0 1 1 17.32 0",
  pin: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0z",
  mic: "M12 19v3 M19 10v2a7 7 0 0 1-14 0v-2 M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z",
  micOff: "M12 19v3 M19 10v2a7 7 0 0 1-14 0v-2 M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z M3 3l18 18",
  close: "M18 6L6 18 M6 6l12 12",
};
export type MenuIconName = keyof typeof ICONS;
export const MenuIcon = ({ n, size = 24, color = C.ink, w = 1.75, fill }: { n: MenuIconName; size?: number; color?: string; w?: number; fill?: boolean }) => <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={ICONS[n]} fill={fill ? color : "none"} stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></Svg>;
