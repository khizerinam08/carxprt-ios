import Svg, { G, Line, Path, Rect, Text as SvgText } from "react-native-svg";
import { twin } from "./theme";

/* The city map behind the service-center finder and the ZIP code screen (Figma 1099:8355, 800 x 1000) */

const DOWN = [[-125.3, -4, 1200], [-44.3, 226.1, 960], [-44.3, -16.9, 778], [1.1, -24.1, 1200], [76.2, 207, 960], [84.1, -37.2, 1200], [121.6, -43.1, 778], [204.6, 186.7, 960], [208.5, -56.9, 1200], [250, -63.5, 1200], [333, 166.4, 538], [333, -76.6, 1200], [378.4, -83.8, 1200], [457.4, 146.7, 960], [467.3, -97.9, 778], [506.8, -104.1, 1200], [591.8, 125.4, 960], [595.7, -118.2, 1200], [641.1, -125.4, 778], [722.1, 104.7, 960], [724.1, -138.6, 1200]];
const ACROSS = [[-152.3, 81.2, 980], [-143.2, 138.5, 980], [29.9, 157.7, 812], [-127.3, 239.3, 550], [-119.5, 288.7, 980], [55.5, 319.7, 812], [-102.6, 395.3, 980], [-94.1, 448.7, 980], [80.9, 479.7, 382], [-77.5, 553.4, 980], [-68.8, 608.7, 980], [105.9, 637.7, 812], [-52.2, 713.4, 980], [-43.1, 770.7, 550], [130.3, 791.8, 812], [-26.8, 873.4, 980], [-18.1, 928.7, 980], [156, 953.8, 812], [-2.1, 1029.4, 550]];
const PARKS: [number, number, string][] = [[60, 98, "M0 22L120 0L146 116L32 142Z"], [372, 588, "M0 22L128 0L148 112L24 136Z"], [150, 742, "M0 18L112 0L130 108L20 126Z"], [470, 48, "M0 12L78 0L90 142L22 152Z"]];
const MAIN: [number, number, string][] = [[-20, 372, "M0 98C180 68 380 48 612 0"], [-20, 548, "M0 92C200 52 400 32 620 0"], [300, -20, "M0 0C20 240 72 440 100 640C116 780 140 900 150 1040"], [110, -20, "M0 0C20 260 70 500 80 720C90 860 120 940 130 1040"]];
const BELT = "M0 160C180 130 320 30 460 10C580 -6 720 20 840 0";
const NAMES: [string, number, number, number, number][] = [["King St", 300, 440, -7, 12], ["Duke St", 420, 586, -6, 12], ["Old Town", 462, 504, 0, 15], ["Del Ray", 310, 284, 0, 15], ["Potomac River", 644, 470, 86, 14], ["Capital Beltway", 540, 771, 0, 11]];

export function CityMap() {
  return (
    <Svg width={800} height={1000} viewBox="0 0 800 1000">
      <Rect width={800} height={1000} fill={twin("#EAEAE8", "#333333")} />
      {PARKS.map(([x, y, d]) => <Path key={x} d={d} transform={`translate(${x} ${y})`} fill={twin("#DFE8C4", "#3B3B3B")} />)}
      {DOWN.map(([x, y, l], i) => <Line key={i} x1={0} y1={0} x2={0} y2={l} transform={`translate(${x} ${y}) rotate(-9)`} stroke={twin("#FFF", "#262626")} strokeWidth={5} />)}
      {ACROSS.map(([x, y, l], i) => <Line key={i} x1={0} y1={0} x2={l} y2={0} transform={`translate(${x} ${y}) rotate(-9)`} stroke={twin("#FFF", "#262626")} strokeWidth={5} />)}
      <Path transform="translate(555.2 -20)" d="M4.7 0C-15.2 110 34.7 190 19.7 300C6.7 400 54.7 470 40.7 580C28.7 680 84.7 760 64.7 860C54.7 920 84.7 980 74.7 1060L264.7 1060L264.7 0Z" fill={twin("#D3DEE3", "#1C1C1C")} />
      {MAIN.map(([x, y, d]) => <Path key={d} d={d} transform={`translate(${x} ${y})`} stroke={twin("#FFF", "#262626")} strokeWidth={12} fill="none" />)}
      <G transform="translate(-20 770)">
        {([[twin("#CFCFCC", "#484848"), 20], [twin("#FFF", "#262626"), 15], [twin("#DADAD6", "#5C5C5C"), 1.5]] as const).map(([c, w]) => <Path key={c} d={BELT} stroke={c} strokeWidth={w} fill="none" />)}
      </G>
      {NAMES.map(([t, x, y, r, s]) => <SvgText key={t} transform={`translate(${x} ${y}) rotate(${r})`} fontSize={s} fontFamily="Helvetica Neue" fill={twin("#80807E", "#B0B0B0")}>{t}</SvgText>)}
    </Svg>
  );
}
