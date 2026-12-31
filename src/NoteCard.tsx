import { setStringAsync } from "expo-clipboard";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";
import { AView, View } from "./Box";
import { useAgentCtx } from "./Agent";
import { AskFrame, Plain } from "./Ask";
import { G } from "./Glyph";
import { Press } from "./Press";
import { Note as Line, Pencil, Row, RowCard } from "./Rows";
import type { NoteBtn } from "./script";
import { useCars } from "./store";
import { C, isDark, twin } from "./theme";
import { Btn, T, u } from "./ui";
import { MORE, OFFERS, type Clip, type Offer } from "./videos";

const IMG = { brakes: require("../assets/img/video-brakes.jpg"), bleed: require("../assets/img/video-bleed.jpg") };

/* One of the car's shorter questions (script.ts). Once it's answered the buttons go and the facts stay */
export function NoteCard({ id }: { id: number }) {
  const a = useAgentCtx(), n = a.msgs.find((m) => m.id === id)?.note, done = a.answered(id);
  const [playing, setPlaying] = useState(false);
  if (!n) return null;
  if (n.shop) return <Shops t={n.t} />;
  const tap = (b: NoteBtn) => {
    if (b.a === "video.play") return setPlaying(!playing);
    if (b.a !== "video.more") return a.script.press(id, b);
    setPlaying(false); a.patch(id, { note: MORE }); // the next one takes this one's place
  };
  const one = (b: NoteBtn) => (b.tone === "plain" ? <Plain key={b.a} label={b.t} onPress={() => tap(b)} /> : <Btn key={b.a} outer={b.half ? { flex: 1 } : undefined} tone={b.tone ?? "main"} icon={b.a === "video.play" && playing ? undefined : b.icon && <G n={b.icon} size={18} />} label={b.a === "video.play" && playing ? "Stop" : b.t} onPress={() => tap(b)} />);
  // what opens something still works after the card is answered
  const half = n.btns.filter((b) => b.half && !done), rest = n.btns.filter((b) => !b.half && (!done || b.go));
  const clip: Clip | null = n.video ?? (playing ? { img: "brakes", len: n.sub } : null);
  return (
    <AskFrame icon={n.icon} t={n.t} sub={n.sub} pill={n.pill} top={n.video && <AView key={n.video.len} entering={FadeIn.duration(240)}><Video clip={n.video} playing={playing} onPress={() => setPlaying(!playing)} /></AView>}>
      {!n.video && clip && <AView entering={FadeIn.duration(240)}><Video clip={clip} playing={playing} onPress={() => setPlaying(!playing)} /></AView>}
      {n.rows && n.rows.length > 0 && <RowCard r={16} bg={C.up}>{n.rows.map(([k, v], i) => <Row key={k} first={!i} t={k} v={v} end={n.copy ? <Copy t={k} v={v} /> : undefined} />)}</RowCard>}
      {n.list && <RowCard r={16} bg={C.up}>{n.list.map(([t, sub, v], i) => <Line key={t} first={!i} t={t} sub={sub} end={<T m lh={22}>{v}</T>} />)}</RowCard>}
      {half.length > 0 && <View style={{ flexDirection: "row", gap: 8 }}>{half.map(one)}</View>}
      {rest.map(one)}
    </AskFrame>
  );
}

function Copy({ t, v }: { t: string; v: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { if (!on) return; const k = setTimeout(() => setOn(false), 1500); return () => clearTimeout(k); }, [on]);
  return <Pencil label={`Copy ${t.toLowerCase()}`} icon={on ? "check" : "copy"} on={on} onPress={() => { setStringAsync(v.replace("Ends in ", "")).catch(() => {}); setOn(true); }} />;
}

const secs = (t: string) => t.split(":").reduce((a, b) => a * 60 + Number(b), 0);
const clock = (n: number) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`;
function Video({ clip, playing, onPress }: { clip: Clip; playing: boolean; onPress: () => void }) {
  const [at, setAt] = useState(0), len = secs(clip.len);
  useEffect(() => { if (!playing) return; const t = setInterval(() => setAt((x) => (x + 0.25 >= len ? 0 : x + 0.25)), 250); return () => clearInterval(t); }, [playing, len]);
  return (
    <Press scale={0.99} label={playing ? "Stop the video" : "Play the video"} onPress={onPress}>
      <View style={{ height: 196, borderRadius: 16, borderCurve: "continuous", overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: C.onLime }}>
        <Image source={IMG[clip.img]} style={{ position: "absolute", inset: 0 }} contentFit="cover" />
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", opacity: playing ? 0.92 : 1 }}>
          {playing ? <View style={{ flexDirection: "row", gap: 5 }}>{[0, 1].map((i) => <View key={i} style={{ width: 5, height: 18, borderRadius: 2, backgroundColor: C.onLime }} />)}</View> : <G n="play" size={24} color={C.onLime} />}
        </View>
        <View style={{ position: "absolute", right: 8, bottom: playing ? 14 : 8, height: 24, borderRadius: 12, backgroundColor: "#FFFFFF", paddingHorizontal: 8, justifyContent: "center" }}><T s={12} m lh={16} c={C.onLime}>{playing || at ? `${clock(at)} / ${clip.len}` : clip.len}</T></View>
        {playing && <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 6, backgroundColor: "rgba(255,255,255,0.5)" }}><View style={{ width: `${(at / len) * 100}%`, height: 6, backgroundColor: C.lime }} /></View>}
      </View>
    </Press>
  );
}

/* Parts it found (Figma 2244:12101, sort menu 2244:12214): three first, sorted the way you like */
const SORTS: [string, (a: Offer, b: Offer) => number][] = [["Lowest price", (a, b) => a.n - b.n], ["Fastest", (a, b) => a.days - b.days], ["Closest", (a, b) => a.mi - b.mi]];
function Shops({ t }: { t: string }) {
  const { car } = useCars();
  const [by, setBy] = useState(0), [all, setAll] = useState(false), [open, setOpen] = useState(false);
  const l = [...OFFERS].sort(SORTS[by][1]).slice(0, all ? OFFERS.length : 3);
  return (
    <AView layout={LinearTransition.duration(260)} style={{ borderRadius: 24, borderCurve: "continuous", backgroundColor: C.tray, padding: 16, gap: 12, zIndex: 1 }}>
      <View style={[u.row, { gap: 12 }]}>
        <View style={{ width: 40, height: 40, borderRadius: 12, borderCurve: "continuous", backgroundColor: C.up, alignItems: "center", justifyContent: "center" }}><G n="priceTag" size={18} /></View>
        <View style={{ flex: 1, gap: 2 }}><T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey}>{`${l.length} that fit your ${car?.name ?? "car"}`}</T></View>
      </View>
      <View style={{ alignItems: "flex-start", zIndex: 2 }}>
        <Press label={`Sort, ${SORTS[by][0]}`} onPress={() => setOpen(!open)}><View style={[u.row, { height: 44, borderRadius: 14, borderCurve: "continuous", gap: 8, paddingHorizontal: 16, backgroundColor: C.up }]}><T s={14} m lh={18}>{SORTS[by][0]}</T><View style={open && { transform: [{ rotate: "180deg" }] }}><G n="open" size={16} /></View></View></Press>
        {open && <AView entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)} style={{ position: "absolute", left: 0, top: 50, width: 222, borderRadius: 16, borderCurve: "continuous", backgroundColor: C.surface, borderWidth: isDark() ? 1 : 0, borderColor: C.edge, padding: 6, shadowColor: "#000", shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } }}>{SORTS.map(([n], i) => <Press key={n} label={`${n}${by === i ? ", picked" : ""}`} onPress={() => { setBy(i); setOpen(false); }}><View style={[u.between, { height: 48, borderRadius: 12, borderCurve: "continuous", paddingHorizontal: 12, backgroundColor: by === i ? twin("#F5F5F5", "#3B3B3B") : "transparent" }]}><T m={by === i} lh={22}>{n}</T>{by === i && <G n="check" size={16} />}</View></Press>)}</AView>}
      </View>
      <View style={{ borderRadius: 16, borderCurve: "continuous", backgroundColor: C.up, paddingHorizontal: 16, paddingVertical: 4, overflow: "hidden" }}>{l.map((o, i) => (
        <AView key={o.shop} entering={FadeIn.duration(220)} layout={LinearTransition.duration(260)} style={[u.row, { gap: 12, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: C.div }]}>
          <View style={{ width: 58, height: 58, borderRadius: 12, borderCurve: "continuous", backgroundColor: twin("#F5F5F5", "#292929"), alignItems: "center", justifyContent: "center" }}><G n="brakes" size={22} /></View>
          <View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.86}>{o.shop}</T><T s={14} lh={18} c={C.grey} numberOfLines={1}>{o.get}</T></View>
          <View style={{ alignItems: "flex-end", gap: 6 }}><T m lh={22}>${o.n}</T><View style={{ height: 24, borderRadius: 8, borderCurve: "continuous", justifyContent: "center", paddingHorizontal: 8, backgroundColor: C.lime }}><T s={12} m lh={16} c={C.onLime}>Good fit</T></View></View>
        </AView>
      ))}</View>
      {!all && <Btn tone="line" label="Show more" onPress={() => setAll(true)} />}
    </AView>
  );
}
