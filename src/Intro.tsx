import { Image } from "expo-image";
import { Check } from "./sheetIcons";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { Press } from "./Press";
import { C, F } from "./theme";

/* The first chat (Figma 904:18975): the car introduces itself and asks to connect Carfax */

export const INTRO_BG = "#EEEEEE";
export const BUBBLE = "rgba(224,224,224,0.82)";

// `waiting`: nobody has written yet, so the car's typing dots sit under the Carfax card
export function IntroMessages({ waiting }: { waiting: boolean }) {
  const [state, setState] = useState<"ask" | "connected" | "replied">("ask");
  useEffect(() => {
    if (state !== "connected") return;
    const t = setTimeout(() => setState("replied"), 1400);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <>
      <View style={[s.bubble, s.mine]}>
        <Text style={s.text}>Hi Sam! I’m your Taycan. I keep track of service, costs and paperwork, so you don’t have to.</Text>
      </View>

      <View style={{ gap: 8 }}>
        <View style={s.bubble}>
          <Text style={s.text}>Connect Carfax and I’ll bring in your service history, so my reminders start out accurate. You can manage connectors any time in settings.</Text>
        </View>

        <View style={s.connector}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={s.logo}><Image source={require("../assets/img/carfax.png")} style={{ width: 55, height: 55 }} contentFit="cover" /></View>
            <View style={{ justifyContent: "center" }}>
              <Text style={s.name}>Carfax</Text>
              <Text style={s.desc}>Read and manage Carfax.</Text>
              <Text style={[s.desc, s.link]}>Learn More</Text>
            </View>
          </View>
          <Press scale={0.97} label={state === "ask" ? "Connect Carfax" : "Carfax connected"} onPress={() => state === "ask" && setState("connected")} style={s.connect}>
            {state !== "ask" && <Check size={18} color={C.ink} strokeWidth={2} />}
            <Text style={s.connectText}>{state === "ask" ? "Connect" : "Connected"}</Text>
          </Press>
        </View>

        {state === "replied" ? (
          <View style={s.bubble}>
            <Text style={s.text}>Done. I found 14 service records. Your brake pads are due in about 2 days. Want me to find a slot?</Text>
          </View>
        ) : (state === "connected" || waiting) && <Typing />}
      </View>
    </>
  );
}

// three grey dots that breathe one after another while the car is "typing"
export function Typing() {
  return (
    <View style={s.typing}>
      {[0, 1, 2].map((i) => <Dot key={i} delay={i * 160} />)}
    </View>
  );
}
function Dot({ delay }: { delay: number }) {
  const o = useSharedValue(0.45);
  useEffect(() => {
    o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 360 }), withTiming(0.45, { duration: 360 })), -1));
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[s.dot, a]} />;
}

export const s = StyleSheet.create({
  bubble: { maxWidth: 275, padding: 16, borderRadius: 31, backgroundColor: BUBBLE, alignSelf: "flex-start" },
  mine: { alignSelf: "flex-end", backgroundColor: C.lime },
  text: { ...F.regular, fontSize: 16, lineHeight: 22, color: C.ink },
  connector: { padding: 16, gap: 24, borderRadius: 31, backgroundColor: BUBBLE },
  logo: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.surface, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  name: { ...F.medium, fontSize: 18, lineHeight: 24, color: "#000" },
  desc: { ...F.regular, fontSize: 12, lineHeight: 16, color: C.grey },
  link: { textDecorationLine: "underline" },
  connect: { height: 42, borderRadius: 16, backgroundColor: C.surface, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  connectText: { ...F.medium, fontSize: 16, lineHeight: 22, color: "#000" },
  typing: { alignSelf: "flex-start", flexDirection: "row", gap: 5, padding: 16, borderRadius: 19, backgroundColor: BUBBLE },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "#9E9E9E" },
});
