import { useState, type ReactNode } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { FadeIn, LinearTransition } from "react-native-reanimated";
import Svg from "react-native-svg";
import { AView, View } from "./Box";
import { Arc, Art, CarTop, Cell, Gauge, Price, Receipts, Ring, Rotate, Scale, Streets, Tread, Years, type ArtId } from "./Art";
import { Calendar, eventOn, mon, useEvents } from "./Calendar";
import { CityMap } from "./CityMap";
import { G, type GlyphName } from "./Glyph";
import { Press } from "./Press";
import { bookedOn, num, useCars } from "./store";
import { C, styled, twin } from "./theme";
import { Btn, T, u } from "./ui";
import { CardLabel, Num, Plus36, Sub } from "./Widgets";

/* My car · Service (Figma 1690:31646, 1863:7398): what needs doing, paperwork, maintenance and history. White cards with
   36 corners and one drawing each; short ones sit in rows you swipe. Also the calendar (1894:8004), the page with nothing
   added (1865:7397), with cards that didn't load (1866:7397), and with the registration about to run out (1690:32847). */

export type SheetId = "brakes" | "papers" | "warranties" | "events" | "health" | "records" | "money";
export type CardActions = { sheet: (s: SheetId) => void; ask: (q: string) => void; receipt: () => void; rotate?: () => void };

// ── shared pieces ──
// black for the main action, white with a thin line on a white card, plain white on the grey ground
export function Button({ label, icon, tone = "line", h = 48, onPress, outer, off }: { label: string; icon?: GlyphName; tone?: "main" | "line" | "white" | "soft"; h?: number; onPress?: () => void; outer?: object; off?: boolean }) {
  return <Btn label={label} tone={tone} h={h} onPress={onPress} outer={outer} off={off} icon={icon && <G n={icon} size={h < 46 ? 16 : 18} color={tone === "main" ? C.onInk : C.ink} />} />;
}
function Section({ t, note, btn, icon, onPress }: { t: string; note?: string; btn?: string; icon?: GlyphName; onPress?: () => void }) {
  return (
    <View style={[u.between, { height: 44, paddingHorizontal: 20, marginBottom: 12, marginTop: 28 }]}>
      <View style={[u.row, { gap: 10 }]}><T s={24} m lh={28} style={{ letterSpacing: -0.4 }}>{t}</T>{note && <View style={[u.row, { gap: 6 }]}><T s={14} lh={18} c={C.grey}>{note}</T><G n="info" size={16} /></View>}</View>
      {btn && <Button tone="white" h={44} label={btn} icon={icon} onPress={onPress} />}
    </View>
  );
}
export const Dots = ({ n, at }: { n: number; at: number }) => <View style={[u.row, { alignSelf: "center", gap: 6 }]}>{Array.from({ length: n }, (_, i) => <View key={i} style={{ width: i === at ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? C.ink : twin("#CFCFCF", "#484848") }} />)}</View>;

type M = { icon: GlyphName; t: string; v: string; unit?: string; s?: number; sub?: string; art?: ReactNode; onPress?: () => void; h?: number; top?: number; children?: ReactNode };
// one card: a label, a number, a line under it and a drawing
function Card({ icon, t, v, unit, s, sub, art, onPress, h = 208, top = 50, children }: M) {
  const body = <>{art}<CardLabel icon={icon} t={t} />{!!v && <Num v={v} unit={unit} s={s} top={top} />}{sub && <Sub top={top + 38}>{sub}</Sub>}{children}</>;
  return <View style={[c.card, { height: h }]}>{onPress ? <Press label={t} scale={0.985} onPress={onPress} outer={{ flex: 1 }} style={{ flex: 1 }}>{body}</Press> : body}</View>;
}
const Wide = ({ children }: { children: ReactNode }) => <View style={{ marginHorizontal: 16 }}>{children}</View>;
const SW = 168;
// cards side by side, with the third one peeking in and dots under them
function Swipe({ children }: { children: ReactNode[] }) {
  const { width } = useWindowDimensions();
  const [at, setAt] = useState(0);
  const pages = Math.max(1, children.length - 1);
  return (
    <View style={{ gap: 14 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={SW + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
        scrollEventThrottle={32} onScroll={(e) => { const max = children.length * (SW + 12) + 20 - width; setAt(Math.max(0, Math.min(pages - 1, Math.round((e.nativeEvent.contentOffset.x / Math.max(1, max)) * (pages - 1))))); }}>
        {children.map((x, i) => <View key={i} style={{ width: SW }}>{x}</View>)}
      </ScrollView>
      <Dots n={pages} at={at} />
    </View>
  );
}
const Row = ({ children }: { children: ReactNode[] }) => <View style={{ flexDirection: "row", gap: 12, marginHorizontal: 16 }}>{children.map((x, i) => <View key={i} style={{ flex: 1 }}>{x}</View>)}</View>;
const Gap = () => <View style={{ height: 12 }} />;

export const SPENT = [["J"], ["F"], ["M", 685], ["A"], ["M"], ["J"], ["J"], ["A"], ["S", 924], ["O"], ["N"], ["D"]] as [string, number?][];
export function Months({ h = 70, empty }: { h?: number; empty?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
      {SPENT.map(([m, v], i) => (
        <View key={i} style={{ flex: 1, alignItems: "center" }}>
          {v && !empty ? <View style={{ width: 44, alignItems: "center" }}><T s={12} m lh={16}>${v}</T></View> : null}
          <View style={{ width: 16, height: v && !empty ? (v / 924) * h : 4, borderRadius: 3, marginTop: 6, backgroundColor: v && !empty ? C.ink : twin("#DADADA", "#484848") }} />
          <T s={14} lh={18} c={C.grey} style={{ marginTop: 6 }}>{m}</T>
        </View>
      ))}
    </View>
  );
}
// a quiet drawing of the streets around the shop
export function MapArt({ h, name }: { h: number; name?: string }) {
  return (
    <View pointerEvents="none" style={{ height: h, overflow: "hidden", backgroundColor: twin("#EFEFED", "#292929"), alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", left: -240, top: h / 2 - 440, width: 800, height: 1000 }}><CityMap /></View>
      {name ? <View style={[u.row, { height: 42, borderRadius: 21, gap: 8, paddingHorizontal: 14, backgroundColor: C.ink }]}><G n="place" size={16} color={C.onInkLime} /><T m lh={22} c={C.onInk}>{name}</T></View>
        : <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" }}><G n="place" size={14} color={C.onInkLime} /></View>}
    </View>
  );
}
export const RECORDS: [GlyphName, string, string][] = [["service", "Brake fluid flush +2", "Riverside Porsche · Sep 22"], ["tires", "Tire replaced", "Discount Tire · Sep 3"], ["idCard", "Registration renewed", "Virginia DMV · Mar 31"]];


// ── Events: a line to swipe along, or a calendar ──
const STOPS: [string, string, number, number][] = [["Brake fluid", "Sep 22", 20, 0], ["Now", "18,420 mi", 138, 1], ["Tire rotation", "19,620 mi", 256, 2], ["20k service", "20,000 mi", 374, 3], ["Tire rotation", "24,620 mi", 492, 3], ["30k service", "30,000 mi", 610, 3]];
function Events({ a }: { a: CardActions }) {
  const [cal, setCal] = useState(false);
  const [on, setOn] = useState([2026, 10, 17]);
  const [y, m, day] = on, hit = eventOn(useEvents(), y, m, day), rot = bookedOn(useCars().tasks.find((t) => t.id === "rotation"));
  const due = rot ? `Booked · ${[rot.day, rot.time].filter(Boolean).join(", ")}` : "Due in 1,200 miles";
  return (
    <AView layout={LinearTransition.duration(300)} style={[c.card, { marginHorizontal: 16 }]}>
      <CardLabel icon="calendar" t="Events" />
      {!cal ? (
        <AView key="line" entering={FadeIn.duration(200)} style={{ height: 248 }}>
          <Press label={`Tire rotation, ${due}`} scale={0.99} onPress={() => a.sheet("events")} outer={{ height: 118 }} style={{ height: 118 }}><Num v="Tire rotation" top={50} /><Sub top={88}>{due}</Sub></Press>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ width: 716, height: 120 }}>
              <View style={{ position: "absolute", left: 0, top: 30, width: 716, height: 4, backgroundColor: twin("#E6E6E6", "#3B3B3B") }} /><View style={{ position: "absolute", left: 0, top: 30, width: 174, height: 4, backgroundColor: C.ink }} />
              {STOPS.map(([t, sub, x, k], i) => (
                <View key={i} style={{ position: "absolute", left: x, top: 0, width: 116 }}>
                  <View style={{ height: 63 }}>{k !== 1 && <View style={{ marginTop: 25, width: 14, height: 14, borderRadius: 7, backgroundColor: [C.ink, "", C.lime, C.surface][k], borderWidth: k === 2 ? 2 : 3, borderColor: k === 2 ? C.radioOn : C.ink }} />}</View>
                  <T m lh={22}>{t}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: 4 }}>{k === 2 && rot ? rot.day : sub}</T>
                </View>
              ))}
              <CarTop style={{ position: "absolute", left: 114, top: 19.5 }} />
            </View>
          </ScrollView>
        </AView>
      ) : (
        <AView key="cal" entering={FadeIn.duration(200)} style={{ paddingTop: 66, paddingHorizontal: 20, paddingBottom: 20 }}>
          <Calendar day={day} onDay={(...d) => setOn(d)} onMove={(y, m) => setOn([y, m, 0])} />
          <View style={{ height: 1, backgroundColor: C.rule, marginTop: 10, marginBottom: 15 }} />
          <View style={[u.between, { minHeight: 42, gap: 8 }]}>
            {hit ? <><View style={{ flex: 1, gap: 2 }}><T m lh={22} numberOfLines={1} adjustsFontSizeToFit>{[hit.t, hit.at].filter(Boolean).join(" · ")}</T><T s={14} lh={18} c={C.grey}>{[`${mon(m)} ${day}`, hit.time].filter(Boolean).join(" · ")}</T></View><View style={{ borderRadius: 99, backgroundColor: twin("#F5F5F5", C.soft), paddingHorizontal: 8, paddingVertical: 4 }}><T s={12} lh={16} c={C.grey}>{hit.src}</T></View></> : <T s={14} lh={18} c={C.grey}>{day ? `Nothing on ${mon(m)} ${day}` : "Pick a day to see what’s on"}</T>}
          </View>
        </AView>
      )}
      <View style={{ position: "absolute", right: 12, top: 12, width: 96, height: 44, borderRadius: 14, backgroundColor: C.track, padding: 4, flexDirection: "row" }}>
        {(["list", "calendar"] as const).map((n, i) => <Press key={n} label={i ? "Calendar" : "Timeline"} onPress={() => setCal(!!i)}><View style={{ width: 44, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: cal === !!i ? C.surface : "transparent" }}><G n={n} size={20} color={cal === !!i ? C.ink : C.grey} /></View></Press>)}
      </View>
    </AView>
  );
}
// a message with a button, for anything that needs a tap
const Note = ({ icon, t, big, sub, s = 28, children }: { icon?: GlyphName; t?: string; big: string; sub: string; s?: number; children: ReactNode }) => (
  <View style={[c.card, { marginHorizontal: 16, padding: 20 }]}>
    {icon && <View style={[u.row, { gap: 6, marginBottom: 18 }]}><G n={icon} size={18} /><T s={14} m lh={18}>{t}</T></View>}
    <T s={s} lh={s + 4} style={{ letterSpacing: s * -0.02 }}>{big}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: 4, marginBottom: 16 }}>{sub}</T>{children}
  </View>
);

// ── the page ──
export function ServiceTab({ a }: { a: CardActions }) {
  const store = useCars(), car = store.car!;
  const { width } = useWindowDimensions();
  if (!car.full) return <EmptyTab a={a} />;
  const { ended, failed, due } = store, W = width - 32, H = (W - 12) / 2;
  const plans = () => store.push({ k: "plans" });
  // once the trial is over, the booking buttons lead to the plans instead
  const go = (label: string, q: string) => <View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Button tone="main" label={ended ? "See plans" : label} onPress={ended ? plans : () => a.ask(q)} /></View>;
  const retry = () => store.setFailed(false);
  const Again = ({ icon, t }: { icon: GlyphName; t: string }) => <Card icon={icon} t={t} v="Didn’t load" s={24} sub="Tap to try again" onPress={retry}><View style={c.fix}><View style={c.fixDot}><G n="rotate" size={18} color={C.onInk} /></View></View></Card>;
  const miles = car.miles ?? 18420;
  return (
    <View style={{ paddingTop: 24 }}>
      {failed ? (
        <Note s={24} big="Some of this didn’t load" sub="Everything else is up to date. Check your connection and try again."><Button tone="main" icon="rotate" label="Try all again" onPress={retry} /></Note>
      ) : due ? (
        <Wide><Card h={256} top={88} icon="idCard" t="Registration" v="21 days" unit="left" sub="I’ll fill in the DMV form" onPress={() => a.sheet("papers")}
          art={<View style={{ position: "absolute", right: 28, top: 28, width: 134, height: 134, alignItems: "center", justifyContent: "center" }}><Svg width={134} height={134} style={StyleSheet.absoluteFill}><Ring cx={67} cy={67} r={66} len={13} from={4} color={C.rule} /><Ring cx={67} cy={67} r={66} len={13} to={4} color={C.ink} sw={2.5} /></Svg><T s={28} lh={32}>31</T><T s={14} lh={18} c={C.grey}>March</T><View style={{ position: "absolute", left: 79, top: -1, width: 16, height: 16, borderRadius: 8, backgroundColor: C.lime, borderWidth: 2, borderColor: C.radioOn }} /></View>}>{go("Renew it", "Renew my registration")}</Card></Wide>
      ) : (
        <Wide><Card h={256} top={88} icon="brakes" t="Front brake pads" v="3 mm" unit="of 10 left" sub="About $640 to replace" onPress={() => a.sheet("brakes")} art={<Gauge x={W - 162} y={32} v={0.3} />}>{go("Book it", "Find a slot for my brake pads")}</Card></Wide>
      )}

      <Section t="Paperwork" btn="Add plan" icon="add" onPress={a.receipt} />
      <Swipe>
        {[
          <Card key="r" icon="idCard" t="Registration" v="" art={<Art id="registration" z="square" w={SW} v={due ? 21 : ended ? 96 : 139} />} onPress={() => a.sheet("papers")}><View style={{ position: "absolute", left: 0, right: 0, top: 100, alignItems: "center" }}><T s={28} lh={32}>{due ? 21 : ended ? 96 : 139}</T><T s={14} lh={18} c={C.grey} style={{ marginTop: -2 }}>days left</T></View></Card>,
          <Card key="i" icon="insurance" t="Insurance" v={ended ? "5" : "7"} unit="months left" sub="Renews Jun 14" art={<Art id="insurance" z="square" w={SW} v={ended ? 5 : 7} />} onPress={() => a.sheet("papers")} />,
          ...(failed ? [<Again key="x" icon="coverage" t="Warranties" />] : [
            <Card key="f" icon="coverage" t="Factory warranty" v="Mar 2028" s={30} sub="31,580 mi left" art={<Art id="warranty" z="square" w={SW} />} onPress={() => a.sheet("warranties")} />,
            <Card key="b" icon="battery" t="Battery warranty" v="Mar 2032" s={30} sub="81,580 mi left" art={<Years w={SW} />} onPress={() => a.sheet("warranties")} />,
          ]),
        ]}
      </Swipe>

      <Section t="Maintenance" note={failed ? undefined : "AI estimate"} btn={failed ? undefined : "Edit"} icon="edit" onPress={() => store.push({ k: "driving", id: car.id })} />
      {failed ? <Note icon="service" t="Events, tires and battery" s={24} big="Couldn’t load maintenance" sub="I’ll show what’s due once this loads."><Button icon="rotate" label="Try again" onPress={retry} /></Note> : (
        <>
          <Events a={a} /><Gap />
          <Swipe>
            {[
              <Card key="t" icon="tires" t="Tire rotation" v="1,200" unit="mi left" art={<Rotate w={SW} />} onPress={() => a.sheet("events")} />,
              <Card key="s" icon="service" t="20k service" v="1,580" unit="mi left" art={<Scale w={SW} />} onPress={() => a.sheet("events")} />,
              <Card key="b" icon="brakes" t="Brake check" v="6,580" unit="mi left" art={<Arc w={SW} />} onPress={() => a.sheet("events")} />,
            ]}
          </Swipe>
          <View style={{ height: 16 }} />
          <Wide><Card icon="tires" t="Tire tread" top={128} v="2 years" unit="left" sub="Rear right is new" art={<Tread x={W - 183} y={34} />} onPress={() => a.sheet("health")} /></Wide>
        </>
      )}
      <Gap />
      {failed ? (
        <Row>{[<Odo key="o" miles={miles} w={H} />, <Shop key="s" />]}</Row>
      ) : (
        <Swipe>
          {[
            <Card key="h" icon="battery" t="Battery health" v="96%" sub="Healthy" art={<Cell x={20} y={126} w={129} h={60} pct={0.963} />} onPress={() => a.sheet("health")} />,
            <Card key="r" icon="reminder" t="Recalls" v="None open" s={28} art={<Art id="recalls" z="square" w={SW} />} onPress={() => a.sheet("health")} />,
            <Odo key="o" miles={miles} w={SW} />,
            <Shop key="s" />,
          ]}
        </Swipe>
      )}

      <Section t="History" btn="Add receipt" icon="add" onPress={a.receipt} />
      <Wide><Card icon="receipt" t="Spent in 2026" v="$1,609" sub="So far this year" art={<Art id="spent" z="large" w={W} />} onPress={() => a.sheet("money")} /></Wide>
      <Gap />
      <Row>
        {[
          failed ? <Again key="r" icon="service" t="Records" /> : <Card key="r" icon="service" t="Records" v="6" unit="saved" sub="Last on Sep 22" art={<Receipts x={22} y={122} h={66} />} onPress={() => a.sheet("records")} />,
          <Card key="v" icon="priceTag" t="Trade-in" v="$82,300" sub="High is $85,700" art={<Price w={H} />} onPress={() => a.sheet("money")} />,
        ]}
      </Row>
    </View>
  );
}
function Odo({ miles, w }: { miles: number; w: number }) { const store = useCars(); return <Card icon="mileage" t="Odometer" v={num(miles)} unit="mi" s={30} sub="Updated Nov 11" art={<Art id="odometer" z="square" w={w} />} onPress={() => store.push({ k: "driving", id: store.car!.id })} />; }
function Shop() {
  const store = useCars(), car = store.car!, [first, ...rest] = car.dealer.split(" ");
  return <Card icon="dealer" t="Service center" v={first} s={28} sub={`${rest.join(" ") || "Shop"}, ${car.city.split(",")[0]}`} art={<Streets style={{ position: "absolute", left: 20, right: 20, top: 122, height: 66, borderRadius: 18 }} />} onPress={() => store.push({ k: "finder", for: car.id })} />;
}

// ── nothing added yet ──
function EmptyTab({ a }: { a: CardActions }) {
  const store = useCars(), car = store.car!;
  const { width } = useWindowDimensions(), W = width - 32, H = (W - 12) / 2;
  const miles = () => store.push({ k: "driving", id: car.id });
  const link = () => store.push({ k: "add", link: car.id });
  const None = ({ icon, t, v = "Not added", sub, id, w, go, art }: { icon: GlyphName; t: string; v?: string; sub: string; id?: ArtId; w: number; go: () => void; art?: ReactNode }) => (
    <Card icon={icon} t={t} v={v} s={28} sub={sub} onPress={go} art={art ?? <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 60, height: 208 }}><Art id={id!} z="square" w={w} empty /></View>}><View style={c.fix}><View style={c.fixDot}><Plus36 size={36} /></View></View></Card>
  );
  const odo = car.miles == null ? <None key="o" icon="mileage" t="Odometer" sub="Type it in" id="odometer" w={H} go={miles} /> : <Odo key="o" miles={car.miles} w={H} />;
  return (
    <View style={{ paddingTop: 24 }}>
      <Note icon="receipt" t="Receipts" big="Start with a receipt" sub="I’ll read the mileage, the cost and the work done, then fill in what I can below."><Button tone="main" icon="upload" label="Upload a receipt" onPress={a.receipt} /></Note>
      <Section t="Paperwork" />
      <Swipe>
        {[
          <None key="r" icon="idCard" t="Registration" sub="Upload a photo" id="registration" w={SW} go={a.receipt} />,
          <None key="i" icon="insurance" t="Insurance" sub="Upload your card" id="insurance" w={SW} go={a.receipt} />,
          <None key="w" icon="coverage" t="Warranties" sub="Upload the proof" id="warranty" w={SW} go={a.receipt} />,
        ]}
      </Swipe>
      <Section t="Maintenance" />
      <Wide>
        <Card h={268} icon="calendar" t="Events" v="Nothing due yet" s={28} top={54}>
          <View pointerEvents="none" style={{ position: "absolute", left: 40, right: 34, top: 120, height: 30, justifyContent: "center" }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: twin("#E6E6E6", "#3B3B3B") }} /><CarTop style={{ position: "absolute", left: -16 }} />
            {["50%", "96%"].map((l) => <View key={l} style={{ position: "absolute", left: l as "50%", width: 14, height: 14, borderRadius: 7, backgroundColor: C.surface, borderWidth: 2.5, borderColor: twin("#C4C4C4", "#9A9A9A") }} />)}
          </View>
          <Sub top={165}>{car.miles == null ? "Add your mileage and I’ll work out what’s next." : "Add your last service and I’ll work out what’s next."}</Sub>
          <View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Button h={44} label={car.miles == null ? "Add mileage" : "Update mileage"} onPress={miles} /></View>
        </Card>
        <Gap />
        <Card h={256} icon="tires" t="Tires and battery" v="Not checked" s={28} top={92} sub={`Connect your ${car.make}`} art={<Tread x={W - 163} y={34} empty />}><View style={{ position: "absolute", left: 20, right: 20, bottom: 20 }}><Button icon="plug" label={`Connect ${car.make}`} onPress={link} /></View></Card>
      </Wide>
      <Gap />
      <Row>{[odo, <None key="d" icon="dealer" t="Service center" v="Not set" sub="Pick your favorite" w={H} go={() => store.push({ k: "finder", for: car.id })} art={<Streets pin={false} style={{ position: "absolute", left: 20, right: 20, top: 122, height: 66, borderRadius: 18 }} />} />]}</Row>
      <Section t="History" />
      <Wide><Card icon="receipt" t="Spent in 2026" v="$0" sub="No receipts this year yet" art={<View pointerEvents="none" style={{ position: "absolute", left: 20, right: 20, top: 172, flexDirection: "row", justifyContent: "space-between" }}>{SPENT.map((_, i) => <View key={i} style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: C.track }} />)}</View>} /></Wide>
      <Gap />
      <Row>
        {[
          <None key="r" icon="service" t="Records" v="None yet" sub="Upload a receipt" w={H} go={a.receipt} art={<Receipts x={22} y={122} h={66} empty />} />,
          <None key="v" icon="priceTag" t="Trade-in" v="No price" sub="Add your mileage" w={H} go={() => (car.miles == null ? miles() : a.ask(`What is my ${car.name} worth?`))} art={<Price w={H} empty />} />,
        ]}
      </Row>
    </View>
  );
}

const c = styled(() => StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 36, borderCurve: "continuous", overflow: "hidden" },
  fix: { position: "absolute", left: 0, right: 0, top: 132, alignItems: "center" },
  fixDot: { width: 44, height: 44, borderRadius: 22, borderWidth: 4, borderColor: C.surface, backgroundColor: C.ink, alignItems: "center", justifyContent: "center" },
}));
