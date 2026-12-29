import type { ComponentType } from "react";
import { G, type GlyphName } from "./Glyph";
import { C } from "./theme";

/* The Figma icon sheet under the names the screens already use. Anything the sheet doesn't have stays an outline icon */
export type IconProps = { size?: number; color?: string; strokeWidth?: number; fill?: string };
export type LucideIcon = ComponentType<IconProps>;
const g = (n: GlyphName): LucideIcon => function SheetIcon({ size = 24, color = C.ink }) { return <G n={n} size={size} color={color} />; };

export const Check = g("check"), Plus = g("add"), X = g("close"), Plug = g("plug"), ChevronRight = g("next"), ChevronLeft = g("back"), ChevronDown = g("open"),
  Upload = g("upload"), Search = g("search"), Pencil = g("edit"), MapPin = g("place"), FileText = g("document"), Car = g("car"), Camera = g("camera"), Wrench = g("service"),
  Receipt = g("receipt"), Phone = g("call"), PhoneOff = g("endCall"), MessageCircle = g("chat"), MessageSquare = g("chat"), List = g("list"), Calendar = g("calendar"),
  CalendarCheck = g("bookedDate"), User = g("profile"), Settings = g("settings"), ScanLine = g("scan"), Focus = g("liveMode"), Navigation = g("myLocation"), Mic = g("mic"), MicOff = g("micOff"),
  Globe = g("website"), Volume2 = g("speaker"), Video = g("video"), Play = g("play"), Paperclip = g("attach"), Mail = g("email"), Image = g("photo"), Images = g("photo"), IdCard = g("idCard"),
  Gauge = g("mileage"), Eye = g("view"), ExternalLink = g("openLink"), Shield = g("insurance"), Clock = g("time"), CircleHelp = g("help"), CircleDot = g("tires"), Battery = g("battery"),
  SwitchCamera = g("rotate"), Sparkle = g("suggestion"), Building2 = g("dealer"), Warehouse = g("dealer"), Coffee = g("waitThere"), Landmark = g("dmv"), Road = g("highway");
export {
  Activity, ArrowUp, AudioLines, ChevronUp, Ellipsis, GripHorizontal, Keyboard, LifeBuoy, Menu, Minus, MoveDiagonal2, Share, ShoppingCart, Shuffle, SlidersHorizontal, Star, TriangleAlert, Zap,
} from "lucide-react-native";
