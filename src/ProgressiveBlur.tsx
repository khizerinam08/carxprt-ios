import MaskedViewLib, { type MaskedViewProps } from "@react-native-masked-view/masked-view";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import type { ComponentType } from "react";
import { StyleSheet, View } from "react-native";
import { isDark, styled } from "./theme";

// the library's class typings predate React 19's JSX types
const MaskedView = MaskedViewLib as unknown as ComponentType<MaskedViewProps>;

/* A blur that is strongest at the top of the screen and thins out to nothing at its lower edge, so there's
   no visible border. Several blurs of rising strength are stacked, each faded out by a gradient mask that
   stops a little higher than the one below it; together they read as one smooth ramp. */

const LAYERS = [
  { intensity: 8, until: 1 },
  { intensity: 18, until: 0.8 },
  { intensity: 32, until: 0.6 },
  { intensity: 55, until: 0.42 },
];

export function ProgressiveBlur({ height, tint }: { height: number; tint: string }) {
  return (
    <View pointerEvents="none" style={[s.wrap, { height }]}>
      {LAYERS.map(({ intensity, until }) => (
        <MaskedView key={intensity} style={StyleSheet.absoluteFill}
          maskElement={<LinearGradient style={StyleSheet.absoluteFill} colors={["#000", "#000", "transparent"]} locations={[0, until * 0.45, until]} />}>
          <BlurView intensity={intensity} tint={isDark() ? "dark" : "light"} style={StyleSheet.absoluteFill} />
        </MaskedView>
      ))}
      {/* a wash of the page colour, also fading out, so the header stays readable over busy bubbles */}
      <LinearGradient style={StyleSheet.absoluteFill} colors={[tint + "B3", tint + "59", tint + "00"]} locations={[0, 0.5, 1]} />
    </View>
  );
}

const s = styled(() => StyleSheet.create({
  wrap: { position: "absolute", top: 0, left: 0, right: 0 },
}));
