// CarXprt app tokens (Figma: CarXprt Mobile App (Redesign) variables)
export const C = {
  bg: "#EEEEEE", // Surface/Subtle — the home screen
  surface: "#FFFFFF", // Surface/Default — cards, the menu
  ink: "#1A1A1A", // Text/Primary
  grey: "#5C5C5C", // Text/Secondary
  mute: "#8A8A8A",
  line: "#E0E0E0",
  lime: "#E7F852", // Brand/Primary
  avatar: "#FF6B1A",
};

// Helvetica Neue ships with iOS, so no font loading is needed
export const F = {
  regular: { fontFamily: "Helvetica Neue", fontWeight: "400" as const },
  medium: { fontFamily: "Helvetica Neue", fontWeight: "500" as const },
};

// one spring for every move, so the drawer, the tab pill and the presses feel alike
export const SPRING = { damping: 26, stiffness: 260, mass: 1 };

// the four tabs, left to right
export const HOME = 0, CHAT = 1, TASKS = 2, MORE = 3;
