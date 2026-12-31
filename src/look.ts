import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";
import { Appearance, useColorScheme } from "react-native";

/* Settings › Appearance: System follows the iPhone, Light and Dark override it. The choice is kept on the phone */
export type Look = "System" | "Light" | "Dark";
export const LOOKS: Look[] = ["System", "Light", "Dark"];

const KEPT = "carxprt.look.1";
let look: Look | null = null; // null until the kept choice has been read
const heard = new Set<() => void>();

function put(next: Look) {
  look = next;
  // the keyboard, glass and Apple's own sheets follow this. "auto" hands them back to the iPhone. The web has no such setting
  Appearance.setColorScheme?.(next === "System" ? "auto" : next === "Light" ? "light" : "dark");
  heard.forEach((f) => f());
}
export function setLook(next: Look) {
  if (next === look) return;
  put(next);
  AsyncStorage.setItem(KEPT, next).catch(() => {});
}
Promise.race([AsyncStorage.getItem(KEPT), new Promise<null>((r) => setTimeout(() => r(null), 1500))])
  .catch(() => null).then((v) => put(LOOKS.find((l) => l === v) ?? "System"));

export const useLook = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, () => look);
// is the app dark? null while the choice is still being read
export function useDark() {
  const phone = useColorScheme() === "dark", l = useLook();
  return l === null ? null : l === "System" ? phone : l === "Dark";
}
