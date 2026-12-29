import * as Haptics from "expo-haptics";
import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { SPRING } from "./theme";

/* A pressable that dips a little under the finger and springs back, with a light tap */
// `outer` sizes the touch area itself (flex, width) when the button has to fill a row
export function Press({ onPress, onLongPress, style, outer, children, scale = 0.94, label }: { onPress?: () => void; onLongPress?: () => void; style?: StyleProp<ViewStyle>; outer?: StyleProp<ViewStyle>; children: ReactNode; scale?: number; label?: string }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      style={outer}
      accessibilityLabel={label}
      onPressIn={() => { s.value = withSpring(scale, SPRING); }}
      onPressOut={() => { s.value = withSpring(1, SPRING); }}
      onLongPress={onLongPress}
      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress?.(); }}
    >
      <Animated.View style={[style, a]}>{children}</Animated.View>
    </Pressable>
  );
}
