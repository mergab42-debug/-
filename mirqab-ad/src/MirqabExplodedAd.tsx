import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import {
  createContext,
  Fragment,
  useContext,
  useLayoutEffect,
  useRef,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* ================================================================== */
/* 1) الإعدادات: كل ما تحتاج تعديله بعد تسجيل صوتك موجود هنا            */
/* ================================================================== */

export const EXPLODED_FPS = 30;

/** مدة الفيديو كاملة. 660 فريم = 22 ثانية */
export const TOTAL_DURATION_IN_FRAMES = 660;

/** بعد التسجيل: ضع الملف في المسار أدناه وغيّر false إلى true */
const HAS_VOICEOVER: boolean = false;
const VOICEOVER_FILE = "audio/voiceover-exploded.mp3";

/** بعد تنزيل المؤثرات من ElevenLabs داخل public/audio/exploded غيّر إلى true */
const HAS_SFX: boolean = false;
const SFX_VOLUME = 0.55;

/** شعار بخلفية شفافة داخل public. عند null يُكتب الاسم نصًا */
const LOGO_FILE: string | null = "images/logo.png";

type CaptionId =
  | "hook"
  | "parts"
  | "iron"
  | "fabric"
  | "pvc"
  | "assemble"
  | "closure"
  | "cta";

type Caption = {
  id: CaptionId;
  startSec: number;
  endSec: number;
  text: string;
  highlight: string;
};

/**
 * عدّل startSec و endSec حسب تسجيلك.
 * حركة التفكيك والتجميع والبطاقات كلها تتبع هذه الأرقام تلقائيًا.
 * اترك ثانية على الأقل بين بداية كل جملة والتي بعدها، وحافظ على ترتيبها.
 */
const CAPTIONS: Caption[] = [
  {
    id: "hook",
    startSec: 0.2,
    endSec: 2.4,
    text: "شكله دولاب واحد",
    highlight: "واحد",
  },
  {
    id: "parts",
    startSec: 2.9,
    endSec: 5.7,
    text: "بس يوصلك مفكّك كأجزاء منظمة",
    highlight: "أجزاء منظمة",
  },
  {
    id: "iron",
    startSec: 6.2,
    endSec: 8.8,
    text: "هيكل حديد متين وثابت",
    highlight: "حديد",
  },
  {
    id: "fabric",
    startSec: 9.3,
    endSec: 11.8,
    text: "فوقه قماش تايلندي مدمج",
    highlight: "تايلندي",
  },
  {
    id: "pvc",
    startSec: 12.3,
    endSec: 15.3,
    text: "وطبقة PVC عازلة للشمس والغبار والمطر",
    highlight: "عازلة",
  },
  {
    id: "assemble",
    startSec: 15.8,
    endSec: 17.4,
    text: "كل قطعة تركب بمكانها",
    highlight: "بمكانها",
  },
  {
    id: "closure",
    startSec: 17.8,
    endSec: 19.3,
    text: "بتقفيل محكم",
    highlight: "محكم",
  },
  {
    id: "cta",
    startSec: 19.8,
    endSec: 22,
    text: "اطلبه الآن من مرقاب",
    highlight: "الآن",
  },
];

/**
 * صورك الحقيقية (اختياري): ضع مسار الصورة داخل public بدل null.
 * ما دام null يُرسم الجزء بـ CSS/SVG.
 */
const PART_IMAGES: Record<
  "doorLeft" | "doorRight" | "pvcSide" | "pvcTop" | "fabricSide" | "fabricTop",
  string | null
> = {
  doorLeft: null,
  doorRight: null,
  pvcSide: null,
  pvcTop: null,
  fabricSide: null,
  fabricTop: null,
};

type Layer = "iron" | "fabric" | "pvc";

const LAYER_CARDS: {
  id: Layer;
  material: string;
  role: string;
}[] = [
  { id: "iron", material: "حديد", role: "ثبات وتحمّل" },
  { id: "fabric", material: "قماش تايلندي مدمج", role: "متانة ومرونة" },
  { id: "pvc", material: "PVC عازل", role: "حماية من الجو" },
];

/* ================================================================== */
/* 2) الهوية البصرية                                                   */
/* ================================================================== */

const COLORS = {
  bgTop: "#1A222C",
  bgBottom: "#0F1419",
  white: "#F6F8FB",
  muted: "#AAB6C6",
  accent: "#7DA2FF", // درجة فاتحة من أزرق مرقاب تناسب الخلفية الداكنة
  brand: "#0230BB",
  ok: "#2BD49A",
  iron: "#77849A",
  fabric: "#BC9270",
  fabricEdge: "#8E674A",
  pvc: "#814D3E",
  pvcEdge: "#5A3329",
};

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
const FONT = '"Plex Latin", "Plex Arabic", sans-serif';

const HEAVY = Easing.bezier(0.22, 1, 0.36, 1);
const CLAMP = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

/* ================================================================== */
/* 3) التوقيت: محسوب من CAPTIONS                                       */
/* ================================================================== */

const sec = (s: number) => Math.round(s * EXPLODED_FPS);

const cap = (id: CaptionId): Caption => {
  const found = CAPTIONS.find((c) => c.id === id);
  if (!found) {
    throw new Error(`CAPTIONS ينقصها العنصر: ${id}`);
  }
  return found;
};

const CUE = {
  explode: sec(cap("parts").startSec) - 6,
  labels: sec(cap("parts").startSec) + 26,
  iron: sec(cap("iron").startSec) - 6,
  fabric: sec(cap("fabric").startSec) - 6,
  pvc: sec(cap("pvc").startSec) - 6,
  assemble: sec(cap("assemble").startSec) - 6,
  closure: sec(cap("closure").startSec) + 8,
  cta: sec(cap("cta").startSec) - 6,
};

const LAYER_WINDOW: Record<Layer, { from: number; to: number }> = {
  iron: { from: CUE.iron, to: CUE.fabric },
  fabric: { from: CUE.fabric, to: CUE.pvc },
  pvc: { from: CUE.pvc, to: CUE.assemble },
};

const SFX: { file: string; at: number; gain: number }[] = [
  { file: "studio-rise", at: 0, gain: 0.7 },
  { file: "explode-whoosh", at: CUE.explode, gain: 1 },
  { file: "suspend-hum", at: CUE.labels - 4, gain: 0.5 },
  { file: "label-tick", at: CUE.labels, gain: 0.7 },
  { file: "layer-shift", at: CUE.iron, gain: 0.8 },
  { file: "layer-shift", at: CUE.fabric, gain: 0.8 },
  { file: "layer-shift", at: CUE.pvc, gain: 0.8 },
  { file: "metal-assemble", at: CUE.assemble + 4, gain: 1 },
  { file: "fabric-wrap", at: CUE.assemble + 26, gain: 0.8 },
  { file: "latch-close", at: CUE.closure, gain: 1.2 },
  { file: "success-chime", at: CUE.closure + 5, gain: 0.9 },
  { file: "explode-whoosh", at: CUE.cta - 4, gain: 0.5 },
  { file: "button-tap", at: CUE.cta + 44, gain: 1 },
];

/** حركة ثقيلة وموزونة بدون ارتداد */
const useHeavy = (at: number, stiffness = 80) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return heavySpring(frame, at, fps, stiffness);
};

const heavySpring = (frame: number, at: number, fps: number, stiffness = 80) =>
  spring({
    frame: frame - at,
    fps,
    config: { damping: 30, stiffness, mass: 1.4 },
  });

/* ================================================================== */
/* 4) خامات مرسومة بتدرجات CSS فقط (خفيفة ولا تسبب وميضًا في التصدير)   */
/* ================================================================== */

/** تموّجات ناعمة تشبه شد القماش على الهيكل */
const folds = (seed: string, strength: number) => {
  const layers = new Array(6).fill(0).map((_, i) => {
    const x = Math.round(random(`${seed}-x-${i}`) * 100);
    const y = Math.round(8 + i * 17 + random(`${seed}-y-${i}`) * 9);
    const w = Math.round(46 + random(`${seed}-w-${i}`) * 50);
    const h = Math.round(5 + random(`${seed}-h-${i}`) * 9);
    const tone = i % 2 === 0 ? "255,255,255" : "0,0,0";
    const alpha = (0.07 + random(`${seed}-a-${i}`) * 0.07) * strength;
    return `radial-gradient(${w}% ${h}% at ${x}% ${y}%, rgba(${tone},${alpha.toFixed(3)}), rgba(${tone},0))`;
  });
  return layers.join(", ");
};

const DRAPE =
  "linear-gradient(112deg, rgba(255,255,255,0.09), rgba(255,255,255,0) 24%, rgba(0,0,0,0.10) 46%, rgba(255,255,255,0.05) 68%, rgba(0,0,0,0.12))";

const WEAVE =
  "repeating-linear-gradient(0deg, rgba(70,42,22,0.20) 0 2px, rgba(0,0,0,0) 2px 6px), repeating-linear-gradient(90deg, rgba(70,42,22,0.20) 0 2px, rgba(0,0,0,0) 2px 6px)";

type Material = { main: CSSProperties; edge: CSSProperties };

const pvcMaterial = (seed: number): Material => ({
  main: {
    backgroundColor: COLORS.pvc,
    backgroundImage: `${folds(`pvc-${seed}`, 0.55)}, ${DRAPE}`,
  },
  edge: { backgroundColor: COLORS.pvcEdge },
});

const fabricMaterial = (seed: number): Material => ({
  main: {
    backgroundColor: COLORS.fabric,
    backgroundImage: `${WEAVE}, ${folds(`fabric-${seed}`, 0.5)}, ${DRAPE}`,
  },
  edge: { backgroundColor: COLORS.fabricEdge },
});

const SHELF: Material = {
  main: {
    backgroundImage: "linear-gradient(100deg, #7E4A3D, #9A6150 45%, #84503F)",
  },
  edge: { backgroundColor: "#6B3A2E" },
};

/* ================================================================== */
/* 5) محرك 3D بسيط: كاميرا + إضاءة + صناديق CSS                         */
/* ================================================================== */

type Vec = [number, number, number];
type Camera = {
  yaw: number;
  pitch: number;
  scale: number;
  cx: number;
  cy: number;
};

const PERSPECTIVE = 2600;
const CameraContext = createContext<Camera>({
  yaw: 0,
  pitch: 0,
  scale: 1,
  cx: 540,
  cy: 800,
});

const rad = (deg: number) => (deg * Math.PI) / 180;

const rotY = ([x, y, z]: Vec, deg: number): Vec => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [x * c + z * s, y, -x * s + z * c];
};

const rotX = ([x, y, z]: Vec, deg: number): Vec => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [x, y * c - z * s, y * s + z * c];
};

/** يحوّل نقطة من فضاء الدولاب إلى بكسل على الشاشة (لخطوط المؤشرات) */
const project = (p: Vec, cam: Camera): { x: number; y: number } => {
  const [x, y, z] = rotX(rotY(p, cam.yaw), cam.pitch);
  const k = (PERSPECTIVE / (PERSPECTIVE - z)) * cam.scale;
  return { x: cam.cx + x * k, y: cam.cy + y * k };
};

const LIGHT: Vec = [0.26, -0.62, 0.74];

/** يرسم الوجه فقط إذا كانت الكاميرا تراه، وهذا ما يحافظ على سرعة المعاينة */
const Face: React.FC<{
  w: number;
  h: number;
  transform: string;
  center: Vec;
  normal: Vec;
  alpha: number;
  fill: CSSProperties;
  image?: string | null;
  /** دالة تستقبل لون الإضاءة لرسم شكل مفرّغ مثل مواسير الحديد */
  children?: ReactNode | ((shade: string) => ReactNode);
}> = ({ w, h, transform, center, normal, alpha, fill, image, children }) => {
  const cam = useContext(CameraContext);
  const n = rotX(rotY(normal, cam.yaw), cam.pitch);
  const c = rotX(rotY(center, cam.yaw), cam.pitch);
  const facing = -n[0] * c[0] - n[1] * c[1] + n[2] * (PERSPECTIVE - c[2]);
  if (facing <= 0) {
    return null;
  }
  const lum =
    0.36 +
    0.84 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  const shade =
    lum < 1
      ? `rgba(6,9,14,${((1 - lum) * 0.92).toFixed(3)})`
      : `rgba(255,255,255,${((lum - 1) * 0.5).toFixed(3)})`;
  const light = `linear-gradient(${shade}, ${shade})`;
  const ghost = 1 - alpha;
  const box: CSSProperties = {
    position: "absolute",
    left: -w / 2,
    top: -h / 2,
    width: w,
    height: h,
    transform,
  };
  const cutout = typeof children === "function";
  return (
    <>
      {alpha > 0.01 ? (
        <div
          style={{
            ...box,
            ...fill,
            opacity: alpha,
            backgroundImage: cutout
              ? "none"
              : [light, fill.backgroundImage].filter(Boolean).join(", "),
          }}
        >
          {image ? (
            <Img
              src={staticFile(image)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : null}
          {cutout ? children(shade) : children}
        </div>
      ) : null}
      {ghost > 0.02 && !cutout && w > 60 && h > 60 ? (
        <div
          style={{
            ...box,
            opacity: ghost * 0.5,
            border: `2px solid ${COLORS.accent}`,
          }}
        />
      ) : null}
    </>
  );
};

type Side = "front" | "back" | "right" | "left" | "top" | "bottom";
const SIDES: Side[] = ["front", "back", "right", "left", "top", "bottom"];

const Box: React.FC<{
  pos: Vec;
  size: Vec;
  material: Material;
  alpha: number;
  /** مفصلة الدرفة: نقطة الدوران وزاويتها */
  hinge?: { at: Vec; yaw: number };
  image?: string | null;
  frontChildren?: ReactNode;
}> = ({
  pos: [x, y, z],
  size: [w, h, d],
  material,
  alpha,
  hinge,
  image,
  frontChildren,
}) => {
  const pre = hinge
    ? `translate3d(${hinge.at[0]}px,${hinge.at[1]}px,${hinge.at[2]}px) rotateY(${hinge.yaw}deg) `
    : "";
  const spec: Record<
    Side,
    { w: number; h: number; normal: Vec; offset: Vec; turn: string }
  > = {
    front: { w, h, normal: [0, 0, 1], offset: [0, 0, d / 2], turn: "" },
    back: {
      w,
      h,
      normal: [0, 0, -1],
      offset: [0, 0, -d / 2],
      turn: "rotateY(180deg)",
    },
    right: {
      w: d,
      h,
      normal: [1, 0, 0],
      offset: [w / 2, 0, 0],
      turn: "rotateY(90deg)",
    },
    left: {
      w: d,
      h,
      normal: [-1, 0, 0],
      offset: [-w / 2, 0, 0],
      turn: "rotateY(-90deg)",
    },
    top: {
      w,
      h: d,
      normal: [0, -1, 0],
      offset: [0, -h / 2, 0],
      turn: "rotateX(90deg)",
    },
    bottom: {
      w,
      h: d,
      normal: [0, 1, 0],
      offset: [0, h / 2, 0],
      turn: "rotateX(-90deg)",
    },
  };
  return (
    <>
      {SIDES.map((side) => {
        const f = spec[side];
        const local: Vec = [x + f.offset[0], y + f.offset[1], z + f.offset[2]];
        const turned = hinge ? rotY(local, hinge.yaw) : local;
        const center: Vec = hinge
          ? [
              turned[0] + hinge.at[0],
              turned[1] + hinge.at[1],
              turned[2] + hinge.at[2],
            ]
          : local;
        const large = f.w > 24 && f.h > 24;
        return (
          <Face
            key={side}
            w={f.w}
            h={f.h}
            alpha={alpha}
            center={center}
            normal={hinge ? rotY(f.normal, hinge.yaw) : f.normal}
            fill={large ? material.main : material.edge}
            image={large ? image : null}
            transform={`${pre}translate3d(${local[0]}px,${local[1]}px,${local[2]}px) ${f.turn}`}
          >
            {side === "front" ? frontChildren : null}
          </Face>
        );
      })}
    </>
  );
};

/* ================================================================== */
/* 6) أجزاء الدولاب                                                    */
/* ================================================================== */

const W = 520;
const H = 520;
const D = 190;
const T = 16; // سماكة ماسورة الحديد

type Part = {
  key: string;
  layer: Layer;
  pos: Vec;
  size: Vec;
  /** إزاحة الجزء وهو مفكك */
  explode: Vec;
  /** تأخير التجميع بالفريم: أرفف، قماش، PVC */
  order: number;
  material: Material;
  image?: string | null;
};

const px = W / 2 - T / 2;
const py = H / 2 - T / 2;
const pz = D / 2 - T / 2;
const RAILS = [-py, -H / 6, H / 6, py];

const PARTS: Part[] = [
  // الأرفف الثلاثة
  ...[-H / 6, H / 6, py].map((y, i) => ({
    key: `shelf-${i}`,
    layer: "iron" as const,
    pos: [0, y - T, 0] as Vec,
    size: [W - T * 2 - 4, 16, D - 8] as Vec,
    explode: [0, 0, 215] as Vec,
    order: 9 + i * 3,
    material: SHELF,
  })),
  // القماش التايلندي
  {
    key: "fabric-back",
    layer: "fabric",
    pos: [0, 0, -D / 2 - 6],
    size: [W + 8, H + 4, 6],
    explode: [0, 0, -170],
    order: 18,
    material: fabricMaterial(4),
    image: PART_IMAGES.fabricSide,
  },
  {
    key: "fabric-left",
    layer: "fabric",
    pos: [-W / 2 - 6, 0, 0],
    size: [6, H + 4, D + 8],
    explode: [-120, 0, 0],
    order: 21,
    material: fabricMaterial(8),
    image: PART_IMAGES.fabricSide,
  },
  {
    key: "fabric-right",
    layer: "fabric",
    pos: [W / 2 + 6, 0, 0],
    size: [6, H + 4, D + 8],
    explode: [120, 0, 0],
    order: 21,
    material: fabricMaterial(12),
    image: PART_IMAGES.fabricSide,
  },
  {
    key: "fabric-top",
    layer: "fabric",
    pos: [0, -H / 2 - 6, 0],
    size: [W + 16, 6, D + 12],
    explode: [0, -92, 0],
    order: 24,
    material: fabricMaterial(16),
    image: PART_IMAGES.fabricTop,
  },
  // غطاء PVC
  {
    key: "pvc-back",
    layer: "pvc",
    pos: [0, 0, -D / 2 - 14],
    size: [W + 22, H + 8, 8],
    explode: [0, 0, -330],
    order: 28,
    material: pvcMaterial(5),
    image: PART_IMAGES.pvcSide,
  },
  {
    key: "pvc-left",
    layer: "pvc",
    pos: [-W / 2 - 14, 0, 0],
    size: [8, H + 8, D + 22],
    explode: [-250, 0, 0],
    order: 31,
    material: pvcMaterial(9),
    image: PART_IMAGES.pvcSide,
  },
  {
    key: "pvc-right",
    layer: "pvc",
    pos: [W / 2 + 14, 0, 0],
    size: [8, H + 8, D + 22],
    explode: [250, 0, 0],
    order: 31,
    material: pvcMaterial(13),
    image: PART_IMAGES.pvcSide,
  },
  {
    key: "pvc-top",
    layer: "pvc",
    pos: [0, -H / 2 - 14, 0],
    size: [W + 38, 10, D + 34],
    explode: [0, -188, 0],
    order: 27,
    material: pvcMaterial(17),
    image: PART_IMAGES.pvcTop,
  },
];

const DOOR_ORDER = 30;

/** 0 = مجمّع، 1 = مفكك. order يحدد تأخير التجميع */
const explodeAmount = (frame: number, fps: number, order: number) => {
  const open = heavySpring(frame, CUE.explode + (31 - order) * 0.24, fps, 62);
  const close = heavySpring(frame, CUE.assemble + order, fps, 120);
  return open * (1 - close);
};

/** شفافية كل طبقة حسب الطبقة المشروحة الآن */
const layerAlpha = (frame: number, layer: Layer) => {
  const order: Layer[] = ["iron", "fabric", "pvc"];
  let alpha = 1;
  for (const active of order) {
    const { from, to } = LAYER_WINDOW[active];
    const on = interpolate(
      frame,
      [from, from + 14, to, to + 14],
      [0, 1, 1, 0],
      {
        ...CLAMP,
        easing: HEAVY,
      },
    );
    if (active !== layer) {
      alpha -= on;
    }
  }
  return Math.max(layer === "iron" ? 0.2 : 0, Math.min(1, alpha));
};

const Stitch: React.FC = () => (
  <div
    style={{
      position: "absolute",
      inset: 11,
      border: "2px dashed rgba(236,196,178,0.34)",
    }}
  />
);

const DoorFace: React.FC<{ side: "left" | "right" }> = ({ side }) => {
  const inner: CSSProperties = side === "left" ? { right: 30 } : { left: 30 };
  return (
    <>
      <Stitch />
      <div
        style={{
          position: "absolute",
          top: H * 0.38,
          width: 9,
          height: 78,
          borderRadius: 6,
          background: "linear-gradient(90deg, #8d96a3, #f3f6fa 45%, #79828f)",
          boxShadow: "-5px 6px 8px rgba(0,0,0,0.5)",
          ...inner,
        }}
      />
      {side === "right" ? (
        <div
          style={{
            position: "absolute",
            top: H * 0.38 + 96,
            left: 20,
            width: 28,
            height: 28,
            borderRadius: "50%",
            background:
              "radial-gradient(circle at 35% 30%, #ffffff, #a4adba 55%, #5d6673)",
            boxShadow: "-4px 5px 8px rgba(0,0,0,0.5)",
          }}
        />
      ) : null}
    </>
  );
};

/** مواسير حديد على لوح واحد مفرّغ */
const Tubes: React.FC<{
  w: number;
  h: number;
  shade: string;
  bars: { x: number; y: number; w: number; h: number }[];
}> = ({ w, h, shade, bars }) => (
  <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
    {bars.map((b, i) => (
      <g key={i}>
        <rect
          x={b.x + 0.75}
          y={b.y + 0.75}
          width={b.w - 1.5}
          height={b.h - 1.5}
          fill={COLORS.iron}
          stroke="#B9C7DA"
          strokeOpacity={0.5}
          strokeWidth={1.5}
        />
        <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={shade} />
      </g>
    ))}
  </svg>
);

/** هيكل الحديد: إطار أمامي وإطار خلفي وعوارض تربط بينهما */
const IronFrame: React.FC<{ alpha: number }> = ({ alpha }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eFrame = explodeAmount(frame, fps, 0);
  const eRail = explodeAmount(frame, fps, 5);
  // السماكات الجانبية تختفي تدريجيًا وقت شرح طبقة أخرى
  const depth = alpha * interpolate(alpha, [0.2, 0.6], [0, 1], CLAMP);
  const top = RAILS.map((y) => y + H / 2 - T / 2);

  return (
    <>
      {([-1, 1] as const).map((s) => {
        const z = s * (pz + 78 * eFrame);
        const posts = s < 0 ? [-px, -W / 6, W / 6, px] : [-px, px];
        const plate = z + T / 2;
        return (
          <Fragment key={s}>
            <Face
              w={W}
              h={H}
              center={[0, 0, plate]}
              normal={[0, 0, 1]}
              alpha={alpha}
              fill={{}}
              transform={`translate3d(0px,0px,${plate}px)`}
            >
              {(shade) => (
                <Tubes
                  w={W}
                  h={H}
                  shade={shade}
                  bars={[
                    ...top.map((y) => ({ x: T, y, w: W - T * 2, h: T })),
                    ...posts.map((x) => ({
                      x: x + W / 2 - T / 2,
                      y: 0,
                      w: T,
                      h: H,
                    })),
                  ]}
                />
              )}
            </Face>
            {posts.map((x) => (
              <Face
                key={`post-${x}`}
                w={T}
                h={H}
                center={[x + T / 2, 0, z]}
                normal={[1, 0, 0]}
                alpha={depth}
                fill={{ backgroundColor: COLORS.iron }}
                transform={`translate3d(${x + T / 2}px,0px,${z}px) rotateY(90deg)`}
              />
            ))}
            {RAILS.map((y) => (
              <Face
                key={`beam-${y}`}
                w={W - T * 2}
                h={T}
                center={[0, y - T / 2, z]}
                normal={[0, -1, 0]}
                alpha={depth}
                fill={{ backgroundColor: COLORS.iron }}
                transform={`translate3d(0px,${y - T / 2}px,${z}px) rotateX(90deg)`}
              />
            ))}
          </Fragment>
        );
      })}
      {([-1, 1] as const).map((s) => {
        const x = s * (px + 46 * eRail);
        const length = D - T * 2;
        return (
          <Fragment key={s}>
            <Face
              w={length}
              h={H}
              center={[x + T / 2, 0, 0]}
              normal={[1, 0, 0]}
              alpha={alpha}
              fill={{}}
              transform={`translate3d(${x + T / 2}px,0px,0px) rotateY(90deg)`}
            >
              {(shade) => (
                <Tubes
                  w={length}
                  h={H}
                  shade={shade}
                  bars={top.map((y) => ({ x: 0, y, w: length, h: T }))}
                />
              )}
            </Face>
            <Face
              w={T}
              h={H}
              center={[x, 0, length / 2]}
              normal={[0, 0, 1]}
              alpha={depth}
              fill={{}}
              transform={`translate3d(${x}px,0px,${length / 2}px)`}
            >
              {(shade) => (
                <Tubes
                  w={T}
                  h={H}
                  shade={shade}
                  bars={top.map((y) => ({ x: 0, y, w: T, h: T }))}
                />
              )}
            </Face>
            {RAILS.map((y) => (
              <Face
                key={y}
                w={T}
                h={length}
                center={[x, y - T / 2, 0]}
                normal={[0, -1, 0]}
                alpha={depth}
                fill={{ backgroundColor: COLORS.iron }}
                transform={`translate3d(${x}px,${y - T / 2}px,0px) rotateX(90deg)`}
              />
            ))}
          </Fragment>
        );
      })}
    </>
  );
};

const Cabinet: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const alpha: Record<Layer, number> = {
    iron: layerAlpha(frame, "iron"),
    fabric: layerAlpha(frame, "fabric"),
    pvc: layerAlpha(frame, "pvc"),
  };
  // الأرفف تشفّ قليلًا وقت شرح الهيكل حتى يبان الحديد خلفها
  const ironFocus = interpolate(
    frame,
    [CUE.iron, CUE.iron + 14, CUE.fabric, CUE.fabric + 14],
    [0, 1, 1, 0],
    CLAMP,
  );
  const doors = explodeAmount(frame, fps, DOOR_ORDER);
  // الدرفتان ترجعان لمكانهما مفتوحتين، ثم تنطبقان عند التقفيل المحكم
  const arrive = heavySpring(frame, CUE.assemble + DOOR_ORDER - 14, fps, 120);
  const shut = interpolate(frame, [CUE.closure - 20, CUE.closure], [0, 1], {
    ...CLAMP,
    easing: Easing.bezier(0.6, 0, 0.3, 1),
  });
  const swing = arrive * (1 - shut);

  // والدولاب مغلق تمامًا لا يظهر ما بداخله، فلا داعي لرسمه
  const sealed = swing < 0.001 && explodeAmount(frame, fps, 31) < 0.004;

  return (
    <>
      {sealed ? null : <IronFrame alpha={alpha.iron} />}
      {PARTS.map((part) => {
        if (sealed && part.layer !== "pvc") {
          return null;
        }
        const e = explodeAmount(frame, fps, part.order);
        return (
          <Box
            key={part.key}
            pos={[
              part.pos[0] + part.explode[0] * e,
              part.pos[1] + part.explode[1] * e,
              part.pos[2] + part.explode[2] * e,
            ]}
            size={part.size}
            material={part.material}
            image={part.image}
            alpha={
              part.key.startsWith("shelf")
                ? alpha[part.layer] * (1 - ironFocus * 0.42)
                : alpha[part.layer]
            }
          />
        );
      })}

      {/* العجلات */}
      {[
        [-px, pz],
        [px, pz],
        [-px, -pz],
        [px, -pz],
      ].map(([x, z], i) => {
        const e = explodeAmount(frame, fps, 12);
        return (
          <Face
            key={i}
            w={44}
            h={58}
            center={[x, H / 2 + 29, z]}
            normal={[0, 0, 1]}
            alpha={alpha.iron}
            fill={{}}
            transform={`translate3d(${x}px,${H / 2 + 29 + e * 62}px,${z + Math.sign(z) * 78 * e}px)`}
          >
            {() => (
              <svg width={44} height={58} viewBox="0 0 44 58">
                <path d="M8 0 H36 V10 L30 34 H14 L8 10 Z" fill="#C5CDD8" />
                <circle cx="22" cy="38" r="19" fill="#E8642A" />
                <circle cx="22" cy="38" r="8" fill="#2A3038" />
              </svg>
            )}
          </Face>
        );
      })}

      {/* الدرفتان */}
      {(["left", "right"] as const).map((side) => {
        const s = side === "left" ? -1 : 1;
        const angle = s * (68 * swing + 10 * doors);
        const width = W / 2 + 10;
        return (
          <Box
            key={side}
            hinge={{
              at: [
                s * (width + 262 * doors),
                26 * doors,
                D / 2 + 10 + 150 * doors,
              ],
              yaw: angle,
            }}
            pos={[(-s * width) / 2, 0, 0]}
            size={[width, H + 14, 10]}
            material={pvcMaterial(side === "left" ? 21 : 26)}
            image={
              side === "left" ? PART_IMAGES.doorLeft : PART_IMAGES.doorRight
            }
            alpha={alpha.pvc}
            frontChildren={<DoorFace side={side} />}
          />
        );
      })}
    </>
  );
};

/* ================================================================== */
/* 7) الاستوديو المعماري                                               */
/* ================================================================== */

const Studio: React.FC = () => {
  const frame = useCurrentFrame();
  const on = interpolate(frame, [0, 34], [0.45, 1], {
    ...CLAMP,
    easing: HEAVY,
  });
  const drift = interpolate(frame, [0, TOTAL_DURATION_IN_FRAMES], [0, -60]);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${COLORS.bgTop} 0%, #151C25 48%, ${COLORS.bgBottom} 100%)`,
        overflow: "hidden",
      }}
    >
      {/* شبكة هندسية */}
      <svg
        width={1080}
        height={2000}
        viewBox="0 0 1080 2000"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          translate: `0px ${drift}px`,
        }}
      >
        <defs>
          <pattern
            id="minor"
            width="60"
            height="60"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M60 0H0V60"
              fill="none"
              stroke="#9FB4D0"
              strokeOpacity="0.055"
              strokeWidth="1.5"
            />
          </pattern>
          <pattern
            id="major"
            width="240"
            height="240"
            patternUnits="userSpaceOnUse"
            x="60"
          >
            <path
              d="M240 0H0V240"
              fill="none"
              stroke="#9FB4D0"
              strokeOpacity="0.10"
              strokeWidth="2"
            />
            <path
              d="M-9 0H9M0 -9V9"
              stroke="#C9D8EE"
              strokeOpacity="0.38"
              strokeWidth="2.5"
            />
          </pattern>
        </defs>
        <rect width="1080" height="2000" fill="url(#minor)" />
        <rect width="1080" height="2000" fill="url(#major)" />
      </svg>

      {/* إضاءة علوية */}
      <AbsoluteFill
        style={{
          opacity: on,
          background:
            "radial-gradient(820px 1150px at 50% -4%, rgba(214,228,250,0.30), rgba(170,194,232,0.10) 52%, rgba(0,0,0,0) 78%)",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: on,
          background:
            "radial-gradient(620px 560px at 50% 42%, rgba(150,178,224,0.24), rgba(0,0,0,0) 100%)",
        }}
      />

      {/* ذرات ضوء هادئة */}
      <svg
        width={1080}
        height={1920}
        style={{ position: "absolute", inset: 0 }}
      >
        {new Array(24).fill(0).map((_, i) => {
          const y =
            ((random(`my${i}`) * 1500 -
              frame * (0.4 + random(`ms${i}`) * 0.5)) %
              1500) +
            120;
          return (
            <circle
              key={i}
              cx={150 + random(`mx${i}`) * 780 + Math.sin(frame / 50 + i) * 14}
              cy={y}
              r={1.6 + random(`mr${i}`) * 2.6}
              fill="#DCE8FB"
              opacity={0.1 + random(`mo${i}`) * 0.22}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** حبيبات خفيفة تمنع تدرّج الألوان في الخلفية الداكنة عند ضغط الفيديو */
const Grain: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) {
      return;
    }
    const image = ctx.createImageData(540, 960);
    let n = 1234567;
    for (let i = 0; i < image.data.length; i += 4) {
      n = (n * 1103515245 + 12345) % 2147483648;
      const v = (n >> 16) & 255;
      image.data[i] = v;
      image.data[i + 1] = v;
      image.data[i + 2] = v;
      image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
  }, []);
  return (
    <canvas
      ref={ref}
      width={540}
      height={960}
      style={{
        position: "absolute",
        width: "100%",
        height: "100%",
        opacity: 0.035,
        mixBlendMode: "screen",
      }}
    />
  );
};

const Finish: React.FC = () => (
  <>
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(900px 1300px at 50% 46%, rgba(0,0,0,0) 55%, rgba(6,9,13,0.55) 100%)",
      }}
    />
    <Grain />
  </>
);

/* ================================================================== */
/* 8) الكتابة الحركية                                                  */
/* ================================================================== */

const Kinetic: React.FC<{ caption: Caption }> = ({ caption }) => {
  const frame = useCurrentFrame(); // نسبي لبداية الجملة
  const length = sec(caption.endSec) - sec(caption.startSec);
  const isCta = caption.id === "cta";
  const isClosure = caption.id === "closure";
  const words = caption.text.split(" ");

  // الكلمات تتوزع على أول 55% من زمن الجملة لتمشي مع سرعة النطق
  const step = Math.min(7, (length * 0.55) / Math.max(1, words.length));
  const out = isCta
    ? 0
    : interpolate(frame, [length, length + 9], [0, 1], {
        ...CLAMP,
        easing: Easing.bezier(0.6, 0, 0.8, 0.4),
      });

  const hStart = caption.text.indexOf(caption.highlight);
  const hEnd = hStart + caption.highlight.length;
  let cursor = 0;

  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        position: "absolute",
        top: isCta ? 1112 : 190,
        left: 80,
        right: 80,
        height: isCta ? 130 : 270,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: 1 - out,
        translate: `0px ${out * -46}px`,
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: isClosure ? 168 : isCta ? 84 : 94,
          lineHeight: 1.32,
          color: COLORS.white,
          textAlign: "center",
          textWrap: "balance",
        }}
      >
        {words.map((word, i) => {
          const start = cursor;
          cursor += word.length + 1;
          const strong =
            hStart >= 0 && start < hEnd && start + word.length > hStart;
          const p = interpolate(frame, [i * step, i * step + 18], [0, 1], {
            ...CLAMP,
            easing: HEAVY,
          });
          return (
            <span key={`${word}-${i}`}>
              <span
                style={{
                  display: "inline-block",
                  opacity: Math.min(1, p * 1.5),
                  translate: `0px ${(1 - p) * 64}px`,
                  color: strong ? COLORS.accent : undefined,
                }}
              >
                {word}
              </span>{" "}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ================================================================== */
/* 9) خطوط المؤشرات والبطاقات                                          */
/* ================================================================== */

const Callout: React.FC<{
  anchor: Vec;
  label: string;
  /** مكان النص على الشاشة */
  at: { x: number; y: number };
  side: "left" | "right";
  from: number;
  to: number;
}> = ({ anchor, label, at, side, from, to }) => {
  const frame = useCurrentFrame();
  const cam = useContext(CameraContext);
  const p = interpolate(frame, [from, from + 20], [0, 1], {
    ...CLAMP,
    easing: HEAVY,
  });
  const out = interpolate(frame, [to - 8, to], [1, 0], CLAMP);
  if (frame < from || frame > to) {
    return null;
  }
  const a = project(anchor, cam);
  const dir = side === "right" ? -1 : 1;
  const elbow = { x: at.x + dir * 46, y: at.y };
  return (
    <div style={{ opacity: out }}>
      <svg
        width={1080}
        height={1920}
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        <path
          d={`M${a.x} ${a.y} L${elbow.x} ${elbow.y} L${at.x} ${at.y}`}
          fill="none"
          stroke={COLORS.accent}
          strokeWidth={3}
          pathLength={1}
          strokeDasharray="1 1.1"
          strokeDashoffset={1 - p}
        />
        <circle
          cx={a.x}
          cy={a.y}
          r={8 + p * 10}
          fill="none"
          stroke={COLORS.accent}
          strokeWidth={2.5}
          opacity={0.7}
        />
        <circle cx={a.x} cy={a.y} r={7} fill={COLORS.white} />
      </svg>
      <div
        dir="rtl"
        style={{
          position: "absolute",
          top: at.y - 36,
          ...(side === "right" ? { left: at.x } : { right: 1080 - at.x }),
          height: 72,
          padding: "0 24px 6px",
          display: "flex",
          alignItems: "center",
          borderRadius: 18,
          border: "1.5px solid rgba(190,210,245,0.38)",
          backgroundColor: "rgba(24,33,45,0.82)",
          color: COLORS.white,
          fontFamily: FONT,
          fontWeight: 600,
          fontSize: 38,
          whiteSpace: "nowrap",
          opacity: interpolate(p, [0.55, 1], [0, 1], CLAMP),
          translate: `${(1 - p) * dir * -30}px 0px`,
        }}
      >
        {label}
      </div>
    </div>
  );
};

const Glyph: React.FC<{ kind: "sun" | "dust" | "rain"; size: number }> = ({
  kind,
  size,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    stroke={COLORS.accent}
    strokeWidth={7}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {kind === "sun" ? (
      <>
        <circle cx="50" cy="50" r="17" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M50 22V10" transform={`rotate(${a} 50 50)`} />
        ))}
      </>
    ) : null}
    {kind === "dust" ? (
      <>
        <path d="M12 36H60a12 12 0 1 0-12-12" />
        <path d="M12 54H78a12 12 0 1 1-12 12" />
        <path d="M12 72H42a10 10 0 1 1-10 10" />
      </>
    ) : null}
    {kind === "rain" ? (
      <>
        <path d="M30 58a18 18 0 0 1 2-36a23 23 0 0 1 43 7a15 15 0 0 1-3 29Z" />
        <path d="M34 72L29 86M52 72L47 86M70 72L65 86" />
      </>
    ) : null}
  </svg>
);

const Row: React.FC<{ label: string; delay: number; children: ReactNode }> = ({
  label,
  delay,
  children,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 18], [0, 1], {
    ...CLAMP,
    easing: HEAVY,
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: 84,
        opacity: p,
        translate: `0px ${(1 - p) * 34}px`,
      }}
    >
      <span style={{ fontWeight: 500, fontSize: 40, color: COLORS.muted }}>
        {label}
      </span>
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: 18,
          fontWeight: 700,
          fontSize: 52,
          color: COLORS.white,
        }}
      >
        {children}
      </span>
    </div>
  );
};

const GlassCard: React.FC = () => {
  const frame = useCurrentFrame();
  const p = useHeavy(CUE.iron + 6);
  const out = interpolate(
    frame,
    [CUE.assemble - 4, CUE.assemble + 10],
    [0, 1],
    {
      ...CLAMP,
      easing: HEAVY,
    },
  );
  if (frame < CUE.iron || frame > CUE.assemble + 12) {
    return null;
  }
  const index = frame < CUE.fabric + 4 ? 0 : frame < CUE.pvc + 4 ? 1 : 2;
  const card = LAYER_CARDS[index];
  const cardStart =
    index === 0 ? CUE.iron + 12 : LAYER_WINDOW[card.id].from + 4;

  return (
    <div
      dir="rtl"
      style={{
        position: "absolute",
        left: 96,
        right: 96,
        top: 1196,
        height: 300,
        padding: "30px 46px 0",
        borderRadius: 40,
        border: "1.5px solid rgba(196,214,246,0.34)",
        background:
          "linear-gradient(160deg, rgba(92,112,146,0.80), rgba(44,57,77,0.86) 42%, rgba(25,33,45,0.90))",
        boxShadow: "0 40px 90px rgba(0,0,0,0.42)",
        fontFamily: FONT,
        opacity: p * (1 - out),
        translate: `0px ${(1 - p) * 90 + out * 60}px`,
      }}
    >
      <div
        style={{ display: "flex", alignItems: "center", gap: 24, height: 58 }}
      >
        <span
          style={{
            fontWeight: 600,
            fontSize: 38,
            color: COLORS.accent,
            whiteSpace: "nowrap",
          }}
        >
          الطبقة {index + 1} من 3
        </span>
        <div style={{ flex: 1, display: "flex", gap: 10 }}>
          {LAYER_CARDS.map((l) => (
            <div
              key={l.id}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 8,
                overflow: "hidden",
                backgroundColor: "rgba(196,214,246,0.20)",
              }}
            >
              <div
                style={{
                  height: "100%",
                  borderRadius: 8,
                  backgroundColor: COLORS.accent,
                  width: `${interpolate(
                    frame,
                    [LAYER_WINDOW[l.id].from + 6, LAYER_WINDOW[l.id].to],
                    [0, 100],
                    CLAMP,
                  )}%`,
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <Row key={`m-${card.id}`} label="الخامة" delay={cardStart}>
        {card.material}
      </Row>
      <div style={{ height: 1.5, backgroundColor: "rgba(196,214,246,0.18)" }} />
      <Row key={`r-${card.id}`} label="الدور" delay={cardStart + 5}>
        {card.role}
        {card.id === "pvc" ? (
          <span style={{ display: "flex", gap: 10 }}>
            <Glyph kind="sun" size={50} />
            <Glyph kind="dust" size={50} />
            <Glyph kind="rain" size={50} />
          </span>
        ) : null}
      </Row>
    </div>
  );
};

/* ================================================================== */
/* 10) لحظة التقفيل المحكم وخاتمة الطلب                                 */
/* ================================================================== */

const ClosureBadge: React.FC = () => {
  const frame = useCurrentFrame();
  const at = CUE.closure;
  const p = useHeavy(at + 3, 170);
  const out = interpolate(frame, [CUE.cta - 8, CUE.cta], [1, 0], CLAMP);
  const ring = interpolate(frame, [at, at + 26], [0, 1], {
    ...CLAMP,
    easing: HEAVY,
  });
  const draw = interpolate(frame, [at + 7, at + 20], [1, 0], {
    ...CLAMP,
    easing: HEAVY,
  });
  if (frame < at || frame > CUE.cta) {
    return null;
  }
  return (
    <svg
      width={1080}
      height={1920}
      style={{ position: "absolute", inset: 0, opacity: out }}
    >
      <circle
        cx={540}
        cy={1370}
        r={80 + ring * 150}
        fill="none"
        stroke={COLORS.ok}
        strokeWidth={6 * (1 - ring)}
      />
      <g transform={`translate(540 1370) scale(${p})`}>
        <circle r={82} fill={COLORS.ok} />
        <path
          d="M-36 4L-10 30L38 -24"
          fill="none"
          stroke="#0C1C18"
          strokeWidth={17}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={draw}
        />
      </g>
    </svg>
  );
};

const CtaBlock: React.FC = () => {
  const frame = useCurrentFrame();
  const logo = useHeavy(CUE.cta + 4);
  const button = useHeavy(CUE.cta + 14);
  const tap = CUE.cta + 44;
  const press = interpolate(frame, [tap - 4, tap, tap + 10], [1, 0.95, 1], {
    ...CLAMP,
    easing: HEAVY,
  });
  const shine = interpolate(frame, [tap, tap + 22], [-30, 130], CLAMP);
  if (frame < CUE.cta) {
    return null;
  }
  return (
    <>
      <div
        style={{
          position: "absolute",
          top: 226,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: logo,
          translate: `0px ${(1 - logo) * 50}px`,
        }}
      >
        {LOGO_FILE ? (
          <Img
            src={staticFile(LOGO_FILE)}
            style={{ height: 170, filter: "brightness(0) invert(1)" }}
          />
        ) : (
          <span
            lang="ar"
            style={{
              fontFamily: FONT,
              fontWeight: 700,
              fontSize: 150,
              lineHeight: 1.1,
              color: COLORS.white,
            }}
          >
            مرقاب
          </span>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1284,
          left: 150,
          right: 150,
          height: 164,
          borderRadius: 48,
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 8,
          backgroundColor: COLORS.brand,
          border: "2px solid rgba(150,180,255,0.55)",
          boxShadow: "0 26px 90px rgba(36,92,255,0.45)",
          color: "#FFFFFF",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 78,
          opacity: button,
          translate: `0px ${(1 - button) * 80}px`,
          scale: String(press),
        }}
      >
        <span dir="ltr">mergabsa.com</span>
        <div
          style={{
            position: "absolute",
            top: -40,
            bottom: -40,
            width: 150,
            left: `${shine}%`,
            rotate: "16deg",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.45), rgba(255,255,255,0))",
          }}
        />
      </div>
    </>
  );
};

/* ================================================================== */
/* 11) المسرح: الكاميرا + الدولاب + المؤشرات                            */
/* ================================================================== */

const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const go = (at: number, stiffness = 60) =>
    heavySpring(frame, at, fps, stiffness);

  const intro = go(-14, 40);
  const exploded = go(CUE.explode, 60) * (1 - go(CUE.assemble + 34, 70));
  const focusIron = go(CUE.iron) * (1 - go(CUE.fabric));
  const closing = go(CUE.closure - 22, 70) * (1 - go(CUE.cta, 80));
  const cta = go(CUE.cta, 80);

  const cam: Camera = {
    yaw:
      -46 +
      intro * 16 +
      interpolate(frame, [CUE.explode, CUE.assemble], [0, 6], CLAMP) +
      closing * 12 +
      cta * 2,
    pitch: -13 - exploded * 7 + closing * 5,
    scale:
      1.12 +
      intro * 0.14 -
      exploded * 0.5 +
      focusIron * 0.07 +
      closing * 0.08 -
      cta * 0.33,
    cx: 540 + exploded * 32,
    cy: 866 - exploded * 14 - focusIron * 14 - cta * 134,
  };

  const floor = 1 - exploded * 0.72;
  const partsTo = CUE.iron + 6;

  return (
    <CameraContext.Provider value={cam}>
      {/* ظل ومنصة */}
      <div
        style={{
          position: "absolute",
          left: 540 - 470,
          top: cam.cy + 262 * cam.scale,
          width: 940,
          height: 190,
          borderRadius: "50%",
          opacity: floor,
          background:
            "radial-gradient(closest-side, rgba(3,5,8,0.92), rgba(3,5,8,0.5) 46%, rgba(3,5,8,0))",
        }}
      />

      <div
        dir="ltr"
        style={{
          position: "absolute",
          left: cam.cx,
          top: cam.cy,
          width: 0,
          height: 0,
          perspective: PERSPECTIVE,
          scale: String(cam.scale),
        }}
      >
        <div
          style={{
            width: 0,
            height: 0,
            transformStyle: "preserve-3d",
            transform: `rotateX(${cam.pitch}deg) rotateY(${cam.yaw}deg)`,
          }}
        >
          <Cabinet />
        </div>
      </div>

      {/* مؤشرات لقطة التفكيك الكاملة */}
      <Callout
        anchor={[150, -H / 2 - 206, 20]}
        label="غطاء PVC"
        at={{ x: 830, y: 540 }}
        side="right"
        from={CUE.labels}
        to={partsTo}
      />
      <Callout
        anchor={[-190, -H / 2 - 100, 40]}
        label="قماش تايلندي"
        at={{ x: 336, y: 540 }}
        side="left"
        from={CUE.labels + 5}
        to={partsTo}
      />
      <Callout
        anchor={[110, -py, D / 2 + 70]}
        label="هيكل حديد"
        at={{ x: 800, y: 632 }}
        side="right"
        from={CUE.labels + 10}
        to={partsTo}
      />
      <Callout
        anchor={[20, H / 2 - 32, D / 2 + 210]}
        label="أرفف"
        at={{ x: 520, y: 1262 }}
        side="left"
        from={CUE.labels + 15}
        to={partsTo}
      />
      <Callout
        anchor={[-W / 2 - 130, 170, D / 2 + 180]}
        label="درفتين"
        at={{ x: 262, y: 1230 }}
        side="left"
        from={CUE.labels + 20}
        to={partsTo}
      />

      {/* مؤشرات كل طبقة */}
      <Callout
        anchor={[W / 2 - T / 2, -140, D / 2 + 78]}
        label="أعمدة"
        at={{ x: 880, y: 610 }}
        side="right"
        from={CUE.iron + 12}
        to={CUE.fabric + 4}
      />
      <Callout
        anchor={[-170, -H / 6 - T, D / 2 + 206]}
        label="أرفف"
        at={{ x: 196, y: 640 }}
        side="left"
        from={CUE.iron + 18}
        to={CUE.fabric + 4}
      />
      <Callout
        anchor={[-px, H / 2 + 100, pz + 78]}
        label="عجلات"
        at={{ x: 226, y: 1100 }}
        side="left"
        from={CUE.iron + 24}
        to={CUE.fabric + 4}
      />
      <Callout
        anchor={[170, -H / 2 - 100, 30]}
        label="سقف"
        at={{ x: 880, y: 560 }}
        side="right"
        from={CUE.fabric + 12}
        to={CUE.pvc + 4}
      />
      <Callout
        anchor={[-W / 2 - 126, 120, 40]}
        label="جوانب"
        at={{ x: 220, y: 1120 }}
        side="left"
        from={CUE.fabric + 18}
        to={CUE.pvc + 4}
      />
      <Callout
        anchor={[170, -H / 2 - 206, 20]}
        label="سقف"
        at={{ x: 880, y: 530 }}
        side="right"
        from={CUE.pvc + 12}
        to={CUE.assemble + 2}
      />
      <Callout
        anchor={[-W / 2 - 130, 170, D / 2 + 180]}
        label="درفتين"
        at={{ x: 240, y: 1130 }}
        side="left"
        from={CUE.pvc + 18}
        to={CUE.assemble + 2}
      />
      <Callout
        anchor={[W / 2 + 266, 90, -30]}
        label="جوانب"
        at={{ x: 880, y: 1130 }}
        side="right"
        from={CUE.pvc + 24}
        to={CUE.assemble + 2}
      />
    </CameraContext.Provider>
  );
};

/* ================================================================== */
/* 12) التركيبة الرئيسية                                               */
/* ================================================================== */

export const MirqabExplodedAd: React.FC = () => {
  return (
    <AbsoluteFill
      style={{ backgroundColor: COLORS.bgBottom, overflow: "hidden" }}
    >
      <Studio />
      <Stage />
      <Finish />
      <GlassCard />
      <ClosureBadge />
      <CtaBlock />

      {CAPTIONS.map((caption) => (
        <Sequence
          key={caption.id}
          name={`نص · ${caption.id}`}
          from={sec(caption.startSec)}
          durationInFrames={
            caption.id === "cta"
              ? Math.max(1, TOTAL_DURATION_IN_FRAMES - sec(caption.startSec))
              : sec(caption.endSec) - sec(caption.startSec) + 10
          }
        >
          <Kinetic caption={caption} />
        </Sequence>
      ))}

      {HAS_VOICEOVER ? (
        <Audio name="Voiceover" src={staticFile(VOICEOVER_FILE)} />
      ) : null}

      {HAS_SFX
        ? SFX.map((cue, i) => (
            <Sequence
              key={`${cue.file}-${i}`}
              name={`SFX ${cue.file}`}
              from={Math.max(0, cue.at)}
              layout="none"
            >
              <Audio
                src={staticFile(`audio/exploded/${cue.file}.mp3`)}
                volume={SFX_VOLUME * cue.gain}
              />
            </Sequence>
          ))
        : null}
    </AbsoluteFill>
  );
};
