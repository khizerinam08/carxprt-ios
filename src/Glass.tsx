import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import type { ReactNode } from "react";
import { StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from "react-native";
import { C, isDark, styled, twin } from "./theme";

/* Liquid Glass where Figma has a GLASS effect. iOS 26 draws Apple's real glass;
   older iOS falls back to a frosted blur with the same tint. */
const LIQUID = isLiquidGlassAvailable() && isGlassEffectAPIAvailable(); // some early iOS 26 versions crash without the second check

type Props = {
  style?: StyleProp<ViewStyle>;
  tint?: ColorValue; // a colour mixed into the glass (lime for New, white for the voice button)
  interactive?: boolean; // glass that reacts to touch (buttons)
  scheme?: "light" | "dark" | "auto";
  children?: ReactNode;
};

export function Glass({ style, tint, interactive, scheme = isDark() ? "dark" : "light", children }: Props) {
  if (LIQUID) {
    return (
      <GlassView style={[s.shadow, style]} glassEffectStyle="regular" tintColor={tint} isInteractive={interactive} colorScheme={scheme}>
        {children}
      </GlassView>
    );
  }
  // fallback: the shadow on the outside, the blur clipped inside, the tint laid over the blur
  return (
    <View style={[s.shadow, style, { backgroundColor: "transparent" }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, s.clip, { zIndex: -1, borderRadius: StyleSheet.flatten(style)?.borderRadius ?? 0 }]}>
        <BlurView intensity={40} tint={scheme === "dark" ? "dark" : scheme === "auto" ? "default" : "light"} style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: tint ?? twin("rgba(255,255,255,0.55)", "rgba(28,28,28,0.7)") }]} />
      </View>
      {children}
    </View>
  );
}

/* A round glass button's face: back, close, edit. Never put it (or any Glass) inside something that fades: iOS stops
   drawing the glass. Scale or slide it instead. */
export const GlassDot = ({ size = 44, tint = C.glass, children }: { size?: number; tint?: ColorValue; children: ReactNode }) =>
  <Glass style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" }} interactive tint={tint}>{children}</Glass>;

const s = styled(() => StyleSheet.create({
  // Figma: a soft drop shadow under every glass layer
  shadow: { shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  clip: { overflow: "hidden" },
}));
