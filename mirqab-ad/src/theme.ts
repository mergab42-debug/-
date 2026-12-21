import { loadFont } from "@remotion/fonts";
import { Easing, staticFile } from "remotion";

/* ------------------------------------------------------------------ */
/* الخطوط: IBM Plex Sans Arabic (Google Fonts) محفوظة محليًا            */
/* ------------------------------------------------------------------ */
for (const weight of ["500", "600", "700"]) {
  loadFont({
    family: "Plex Latin",
    url: staticFile(`fonts/ibm-plex-sans-arabic-latin-${weight}-normal.woff2`),
    weight,
  });
  loadFont({
    family: "Plex Arabic",
    url: staticFile(`fonts/ibm-plex-sans-arabic-arabic-${weight}-normal.woff2`),
    weight,
  });
}

export const FONT = '"Plex Latin", "Plex Arabic", sans-serif';

/* ------------------------------------------------------------------ */
/* الصور: استبدل أي ملف داخل public/images بنفس الاسم                  */
/* ------------------------------------------------------------------ */
export const IMAGES = {
  yardWithCabinet: staticFile("images/courtyard-after.jpg"),
  yardEmpty: staticFile("images/courtyard-empty.jpg"),
  cabinetDoors: staticFile("images/cabinet-doors.jpg"),
  cabinetClosed: staticFile("images/cabinet-closed.png"),
  cabinetOpen: staticFile("images/cabinet-open.png"),
};

export const COLORS = {
  ink: "#0B1533",
  blue: "#0230BB", // لون متجر مرقاب
  blueSoft: "#E4EAFF",
  cream: "#F8F2E7",
  sand: "#E8DABF",
  brown: "#7A4538",
  brownDark: "#5A3027",
  brownLight: "#935748",
  fabric: "#B98E6B",
  fabricDark: "#94694A",
  white: "#FFFFFF",
  muted: "#4B5573",
  ok: "#0E9F6E",
  sun: "#FFC53D",
  dust: "#D2A56D",
  rain: "#8CC4FF",
};

/* توزيع المشاهد: 600 فريم = 20 ثانية */
export const SCENES = {
  hook: { from: 0, duration: 90 },
  layers: { from: 90, duration: 240 },
  weather: { from: 330, duration: 180 },
  cta: { from: 510, duration: 90 },
};

/* مناطق الأمان لواجهات TikTok و Reels و Snap */
export const SAFE = { top: 220, bottom: 420, side: 130 };

export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.76, 0, 0.24, 1);
export const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
