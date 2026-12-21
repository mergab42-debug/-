import { loadFont } from "@remotion/fonts";
import { Audio } from "@remotion/media";
import {
  createContext,
  Fragment,
  useContext,
  useLayoutEffect,
  useMemo,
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

/** مدة الفيديو كاملة. 600 فريم = 20 ثانية */
export const TOTAL_DURATION_IN_FRAMES = 600;

/** بعد التسجيل: ضع الملف في المسار أدناه وغيّر false إلى true */
const HAS_VOICEOVER: boolean = false;
const VOICEOVER_FILE = "audio/voiceover-exploded.mp3";

/** بعد تنزيل المؤثرات من ElevenLabs داخل public/audio/exploded غيّر إلى true */
const HAS_SFX: boolean = false;
const SFX_VOLUME = 0.5;

type CaptionId =
  | "hook"
  | "parts"
  | "iron"
  | "fabric"
  | "pvc"
  | "assemble"
  | "closure";

type Caption = {
  id: CaptionId;
  startSec: number;
  endSec: number;
  /** علامة \n تنزل إلى سطر جديد */
  text: string;
};

/**
 * عدّل startSec و endSec حسب تسجيلك.
 * الكتابة وحركة الأجزاء والكاميرا كلها تتبع هذه الأرقام تلقائيًا.
 * اترك ثانية على الأقل بين بداية كل جملة والتي بعدها، وحافظ على ترتيبها.
 */
const CAPTIONS: Caption[] = [
  { id: "hook", startSec: 0.3, endSec: 2.4, text: "شكله دولاب واحد" },
  {
    id: "parts",
    startSec: 2.9,
    endSec: 5.7,
    text: "بس يوصلك مفكّك\nكأجزاء منظمة",
  },
  { id: "iron", startSec: 6.2, endSec: 8.8, text: "هيكل حديد\nمتين وثابت" },
  {
    id: "fabric",
    startSec: 9.3,
    endSec: 11.8,
    text: "فوقه قماش\nتايلندي مدمج",
  },
  {
    id: "pvc",
    startSec: 12.3,
    endSec: 15.3,
    text: "وطبقة PVC عازلة\nللشمس والغبار والمطر",
  },
  {
    id: "assemble",
    startSec: 15.8,
    endSec: 17.4,
    text: "كل قطعة\nتركب بمكانها",
  },
  { id: "closure", startSec: 17.8, endSec: 19.5, text: "بتقفيل محكم" },
];

/**
 * خامات الأجزاء داخل public. الدرفتان وغطاء PVC مقصوصة من صورة المنتج.
 * استبدل أي مسار بصورة أخرى، أو ضع null ليُستخدم لون سادة.
 */
const PART_IMAGES: Record<
  | "doorLeft"
  | "doorRight"
  | "lidFront"
  | "pvcSide"
  | "pvcBack"
  | "pvcTop"
  | "fabricSide"
  | "fabricBack"
  | "fabricTop",
  string | null
> = {
  doorLeft: "images/parts/door-left.jpg",
  doorRight: "images/parts/door-right.jpg",
  lidFront: "images/parts/lid-front.jpg",
  pvcSide: "images/parts/pvc-side.jpg",
  pvcBack: "images/parts/pvc-back.jpg",
  pvcTop: "images/parts/pvc-top.jpg",
  fabricSide: "images/parts/fabric-side.jpg",
  fabricBack: "images/parts/fabric-back.jpg",
  fabricTop: "images/parts/fabric-top.jpg",
};

/* ================================================================== */
/* 2) الهوية البصرية: بني عاتم وبيج                                    */
/* ================================================================== */

const COLORS = {
  background: "#21160F",
  glow: "186, 136, 94",
  text: "#F4EBD8",
  iron: "#575049",
  fabric: "#C4A480",
  fabricEdge: "#977A5A",
  pvc: "#7E4C3C",
  pvcEdge: "#532F25",
};

const FONT_WEIGHT = 400;
const FONT_SIZE = 108;

for (const subset of ["latin", "arabic"]) {
  loadFont({
    family: `Naskh ${subset}`,
    url: staticFile(
      `fonts/noto-naskh-arabic-${subset}-${FONT_WEIGHT}-normal.woff2`,
    ),
    weight: String(FONT_WEIGHT),
  });
}
const FONT = '"Naskh latin", "Naskh arabic", serif';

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

/** الحركة تسبق أول كلمة بقليل حتى تصل القطعة مع نطق اسمها */
const CUE = {
  explode: sec(cap("parts").startSec) - 8,
  iron: sec(cap("iron").startSec) - 10,
  fabric: sec(cap("fabric").startSec) - 6,
  pvc: sec(cap("pvc").startSec) - 6,
  assemble: sec(cap("assemble").startSec) - 6,
  closure: sec(cap("closure").startSec) + 8,
};

const SFX: { file: string; at: number; gain: number }[] = [
  { file: "studio-air", at: 0, gain: 0.5 },
  { file: "explode-whoosh", at: CUE.explode, gain: 1 },
  { file: "frame-settle", at: CUE.iron + 8, gain: 1 },
  { file: "fabric-wrap", at: CUE.fabric, gain: 0.9 },
  { file: "cover-glide", at: CUE.pvc, gain: 0.9 },
  { file: "shelf-click", at: CUE.assemble + 12, gain: 0.8 },
  { file: "shelf-click", at: CUE.assemble + 19, gain: 0.8 },
  { file: "shelf-click", at: CUE.assemble + 26, gain: 0.8 },
  { file: "latch-close", at: CUE.closure, gain: 1.2 },
  ...CAPTIONS.map((c) => ({
    file: "soft-keyboard",
    at: sec(c.startSec),
    gain: 0.6,
  })),
];

/** حركة ثقيلة وموزونة بدون ارتداد */
const heavy = (frame: number, at: number, fps: number, stiffness: number) =>
  spring({
    frame: frame - at,
    fps,
    config: { damping: 30, stiffness, mass: 1.4 },
  });

/* ================================================================== */
/* 4) ألوان السماكات خلف الصور                                         */
/* ================================================================== */

type Material = { main: CSSProperties; edge: CSSProperties };

const PVC: Material = {
  main: { backgroundColor: COLORS.pvc },
  edge: { backgroundColor: COLORS.pvcEdge },
};
const FABRIC: Material = {
  main: { backgroundColor: COLORS.fabric },
  edge: { backgroundColor: COLORS.fabricEdge },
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

const LIGHT: Vec = [0.24, -0.6, 0.76];

/** طبقة ضوء أو ظل فوق السطح حسب ميله عن مصدر الإضاءة */
const shadeOf = (normal: Vec, cam: Camera) => {
  const n = rotX(rotY(normal, cam.yaw), cam.pitch);
  const lum =
    0.44 +
    0.86 * Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
  return lum < 1
    ? `rgba(16,8,4,${((1 - lum) * 0.92).toFixed(3)})`
    : `rgba(255,255,255,${((lum - 1) * 0.22).toFixed(3)})`;
};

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
  /** دالة ترسم شكلًا مفرّغًا بدون لون خلفي، مثل مواسير الحديد */
  children?: ReactNode | (() => ReactNode);
}> = ({ w, h, transform, center, normal, alpha, fill, image, children }) => {
  const cam = useContext(CameraContext);
  const n = rotX(rotY(normal, cam.yaw), cam.pitch);
  const c = rotX(rotY(center, cam.yaw), cam.pitch);
  const facing = -n[0] * c[0] - n[1] * c[1] + n[2] * (PERSPECTIVE - c[2]);
  if (facing <= 0) {
    return null;
  }
  const shade = shadeOf(normal, cam);
  const light = `linear-gradient(${shade}, ${shade})`;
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
          {cutout ? children() : children}
          {image ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: shade,
              }}
            />
          ) : null}
        </div>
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
  /** صورة خاصة بالوجه الأمامي فقط */
  frontImage?: string | null;
}> = ({
  pos: [x, y, z],
  size: [w, h, d],
  material,
  alpha,
  hinge,
  image,
  frontImage,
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
            image={
              side === "front" && frontImage ? frontImage : large ? image : null
            }
            transform={`${pre}translate3d(${local[0]}px,${local[1]}px,${local[2]}px) ${f.turn}`}
          />
        );
      })}
    </>
  );
};

/* ================================================================== */
/* 6) أجزاء الدولاب وحركتها                                            */
/* ================================================================== */

const W = 520;
const H = 520;
const D = 190;
const T = 15; // سماكة ماسورة الحديد

const px = W / 2 - T / 2;
const py = H / 2 - T / 2;
const pz = D / 2 - T / 2;
const RAILS = [-py, -H / 6, H / 6, py];

type Layer = "iron" | "fabric" | "pvc" | "fittings";

type Part = {
  key: string;
  layer: Layer;
  pos: Vec;
  size: Vec;
  /** إزاحة الجزء وهو مفكك */
  explode: Vec;
  /** تأخير وصول الجزء بالفريم داخل طبقته */
  delay: number;
  material: Material;
  image: string | null;
  frontImage?: string | null;
};

const PARTS: Part[] = [
  // القماش التايلندي
  {
    key: "fabric-back",
    layer: "fabric",
    pos: [0, 0, -D / 2 - 5],
    size: [W + 6, H + 4, 6],
    explode: [0, 0, -170],
    delay: 0,
    material: FABRIC,
    image: PART_IMAGES.fabricBack,
  },
  {
    key: "fabric-left",
    layer: "fabric",
    pos: [-W / 2 - 5, 0, 0],
    size: [6, H + 4, D + 6],
    explode: [-120, 0, 0],
    delay: 7,
    material: FABRIC,
    image: PART_IMAGES.fabricSide,
  },
  {
    key: "fabric-right",
    layer: "fabric",
    pos: [W / 2 + 5, 0, 0],
    size: [6, H + 4, D + 6],
    explode: [120, 0, 0],
    delay: 13,
    material: FABRIC,
    image: PART_IMAGES.fabricSide,
  },
  {
    key: "fabric-top",
    layer: "fabric",
    pos: [0, -H / 2 - 5, 0],
    size: [W + 16, 6, D + 12],
    explode: [0, -92, 0],
    delay: 20,
    material: FABRIC,
    image: PART_IMAGES.fabricTop,
  },
  // غطاء PVC
  {
    key: "pvc-back",
    layer: "pvc",
    pos: [0, 0, -D / 2 - 13],
    size: [W + 22, H + 8, 8],
    explode: [0, 0, -330],
    delay: 0,
    material: PVC,
    image: PART_IMAGES.pvcBack,
  },
  {
    key: "pvc-left",
    layer: "pvc",
    pos: [-W / 2 - 14, 0, 0],
    size: [8, H + 8, D + 22],
    explode: [-250, 0, 0],
    delay: 7,
    material: PVC,
    image: PART_IMAGES.pvcSide,
  },
  {
    key: "pvc-right",
    layer: "pvc",
    pos: [W / 2 + 14, 0, 0],
    size: [8, H + 8, D + 22],
    explode: [250, 0, 0],
    delay: 13,
    material: PVC,
    image: PART_IMAGES.pvcSide,
  },
  {
    key: "pvc-top",
    layer: "pvc",
    pos: [0, -H / 2 - 17, 0],
    size: [W + 40, 18, D + 36],
    explode: [0, -188, 0],
    delay: 20,
    material: PVC,
    image: PART_IMAGES.pvcTop,
    frontImage: PART_IMAGES.lidFront,
  },
  // الأرفف الثلاثة
  ...[-H / 6, H / 6, py].map((y, i) => ({
    key: `shelf-${i}`,
    layer: "fittings" as const,
    pos: [0, y - T, 0] as Vec,
    size: [W - T * 2 - 4, 15, D - 8] as Vec,
    explode: [0, 0, 215] as Vec,
    delay: (2 - i) * 7,
    material: PVC,
    image: PART_IMAGES.pvcTop,
  })),
];

const DOOR_DELAY = 12;

/** التفكيك من الخارج إلى الداخل: الدرفتان ثم الغطاء ثم القماش ثم الهيكل */
const OPEN_DELAY: Record<Layer | "doors", number> = {
  doors: 0,
  pvc: 1,
  fabric: 4,
  iron: 8,
  fittings: 9,
};

const ARRIVE_AT: Record<Layer | "doors", number> = {
  doors: CUE.assemble,
  iron: CUE.iron,
  fabric: CUE.fabric,
  pvc: CUE.pvc,
  fittings: CUE.assemble,
};

/**
 * 0 = راكب في مكانه، 1 = مفكك.
 * وقت شرح الحديد تبتعد بقية الطبقات قليلًا وتتلاشى، ثم ترجع كل طبقة مع جملتها.
 */
const offsetOf = (
  frame: number,
  fps: number,
  layer: Layer | "doors",
  delay: number,
) => {
  const open = heavy(
    frame,
    CUE.explode + OPEN_DELAY[layer] + delay * 0.15,
    fps,
    60,
  );
  const away = layer === "iron" ? 0 : heavy(frame, CUE.iron, fps, 50) * 0.45;
  const back = heavy(frame, ARRIVE_AT[layer] + delay, fps, 72);
  return (open + away) * (1 - back);
};

const visibilityOf = (frame: number, layer: Layer, delay: number) => {
  if (layer === "iron") {
    return 1;
  }
  const smooth = { ...CLAMP, easing: Easing.inOut(Easing.sin) };
  const out = interpolate(frame, [CUE.iron, CUE.iron + 22], [1, 0], smooth);
  const at = ARRIVE_AT[layer] + delay;
  const back = interpolate(frame, [at, at + 16], [0, 1], smooth);
  return Math.max(out, back);
};

type Bar = { x: number; y: number; w: number; h: number };

/**
 * مواسير حديد على لوح واحد مفرّغ. سماكة كل ماسورة (جانبها وسطحها)
 * تُحسب من زاوية الكاميرا وتُرسم على نفس اللوح، فيبقى الرسم سريعًا.
 */
const Tubes: React.FC<{
  w: number;
  h: number;
  bars: Bar[];
  facing: "front" | "right";
  /** أقصى امتداد للسماكة، حتى لا تتجاوز حافة القماش والدولاب مجمّع */
  reach?: number;
}> = ({ w, h, bars, facing, reach = T * 3 }) => {
  const cam = useContext(CameraContext);
  const view = rotY(rotX([0, 0, 1], -cam.pitch), -cam.yaw);
  const front = facing === "front";
  const k = T / Math.max(0.2, front ? view[2] : view[0]);
  const dx = front ? k * view[0] : -Math.min(reach, k * view[2]);
  const dy = k * view[1];
  const faceShade = shadeOf(front ? [0, 0, 1] : [1, 0, 0], cam);
  const sideShade = shadeOf(front ? [1, 0, 0] : [0, 0, 1], cam);
  const topShade = shadeOf([0, -1, 0], cam);

  const paint = (d: string, shade: string, key: string) => (
    <Fragment key={key}>
      <path d={d} fill={COLORS.iron} />
      <path d={d} fill={shade} stroke="#F4EBD8" strokeOpacity={0.22} />
    </Fragment>
  );

  return (
    <svg
      width={w}
      height={h}
      style={{ position: "absolute", inset: 0, overflow: "visible" }}
    >
      {bars.map((b, i) => {
        const edge = dx > 0 ? b.x + b.w : b.x;
        return (
          <Fragment key={i}>
            {paint(
              `M${edge} ${b.y}l${dx} ${dy}v${b.h}l${-dx} ${-dy}Z`,
              sideShade,
              "side",
            )}
            {paint(
              `M${b.x} ${b.y}l${dx} ${dy}h${b.w}l${-dx} ${-dy}Z`,
              topShade,
              "top",
            )}
          </Fragment>
        );
      })}
      {bars.map((b, i) =>
        paint(`M${b.x} ${b.y}h${b.w}v${b.h}h${-b.w}Z`, faceShade, `face-${i}`),
      )}
    </svg>
  );
};

/** هيكل الحديد: إطار أمامي وإطار خلفي وعوارض تربط بينهما */
const IronFrame: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eFrame = offsetOf(frame, fps, "iron", 0);
  const eRail = offsetOf(frame, fps, "iron", 6);
  const rows = RAILS.map((y) => y + H / 2 - T / 2);
  const length = D - T * 2;

  return (
    <>
      {([-1, 1] as const).map((s) => {
        const z = s * (pz + 78 * eFrame) + T / 2;
        const posts = s < 0 ? [-px, -W / 6, W / 6, px] : [-px, px];
        return (
          <Face
            key={`frame${s}`}
            w={W}
            h={H}
            center={[0, 0, z]}
            normal={[0, 0, 1]}
            alpha={1}
            fill={{}}
            transform={`translate3d(0px,0px,${z}px)`}
          >
            {() => (
              <Tubes
                w={W}
                h={H}
                facing="front"
                bars={[
                  ...rows.map((y) => ({ x: T, y, w: W - T * 2, h: T })),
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
        );
      })}
      {([-1, 1] as const).map((s) => {
        const x = s * (px + 46 * eRail) + T / 2;
        return (
          <Face
            key={`rails${s}`}
            w={length}
            h={H}
            center={[x, 0, 0]}
            normal={[1, 0, 0]}
            alpha={1}
            fill={{}}
            transform={`translate3d(${x}px,0px,0px) rotateY(90deg)`}
          >
            {() => (
              <Tubes
                w={length}
                h={H}
                facing="right"
                reach={T * (0.9 + eRail * 2)}
                bars={rows.map((y) => ({ x: 0, y, w: length, h: T }))}
              />
            )}
          </Face>
        );
      })}
    </>
  );
};

const Cabinet: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const doors = offsetOf(frame, fps, "doors", DOOR_DELAY);
  const doorsAlpha = visibilityOf(frame, "fittings", DOOR_DELAY);

  // الدرفتان تصلان مفتوحتين، ثم تنطبقان مع جملة التقفيل المحكم
  const arrived = heavy(frame, CUE.assemble, fps, 90);
  const shut = interpolate(frame, [CUE.closure - 24, CUE.closure], [0, 1], {
    ...CLAMP,
    easing: Easing.bezier(0.6, 0, 0.25, 1),
  });
  const swing = arrived * (1 - shut);
  const casters = offsetOf(frame, fps, "iron", 9);

  // والدولاب مغلق تمامًا لا يظهر ما بداخله، فلا داعي لرسمه
  const sealed = frame <= CUE.explode || frame > CUE.closure + 1;

  return (
    <>
      {sealed ? null : <IronFrame />}
      {PARTS.map((part) => {
        if (sealed && part.layer !== "pvc") {
          return null;
        }
        const e = offsetOf(frame, fps, part.layer, part.delay);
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
            frontImage={part.frontImage}
            alpha={visibilityOf(frame, part.layer, part.delay)}
          />
        );
      })}

      {/* العجلات */}
      {[
        [-px, pz],
        [px, pz],
        [-px, -pz],
        [px, -pz],
      ].map(([x, z], i) => (
        <Face
          key={i}
          w={40}
          h={54}
          center={[x, H / 2 + 27, z]}
          normal={[0, 0, 1]}
          alpha={1}
          fill={{}}
          transform={`translate3d(${x}px,${H / 2 + 29 + casters * 58}px,${z + Math.sign(z) * 78 * casters}px)`}
        >
          {() => (
            <svg width={40} height={54} viewBox="0 0 44 58">
              <defs>
                <linearGradient id={`fork-${i}`} x1="0" x2="1">
                  <stop offset="0" stopColor="#8E877E" />
                  <stop offset="0.45" stopColor="#E4DCCF" />
                  <stop offset="1" stopColor="#7A736A" />
                </linearGradient>
              </defs>
              <path
                d="M8 0 H36 V10 L30 34 H14 L8 10 Z"
                fill={`url(#fork-${i})`}
              />
              <circle cx="22" cy="38" r="19" fill="#B4532B" />
              <circle cx="22" cy="38" r="13.5" fill="#8F3F20" />
              <circle cx="22" cy="38" r="6" fill="#D8CFC1" />
            </svg>
          )}
        </Face>
      ))}

      {/* الدرفتان */}
      {(["left", "right"] as const).map((side) => {
        const s = side === "left" ? -1 : 1;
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
              yaw: s * (66 * swing + 10 * doors),
            }}
            pos={[(-s * width) / 2, 0, 0]}
            size={[width, H + 14, 10]}
            material={PVC}
            image={PART_IMAGES.pvcSide}
            frontImage={
              side === "left" ? PART_IMAGES.doorLeft : PART_IMAGES.doorRight
            }
            alpha={doorsAlpha}
          />
        );
      })}
    </>
  );
};

/* ================================================================== */
/* 7) الخلفية: بني عاتم بإضاءة استوديو ناعمة                            */
/* ================================================================== */

const Studio: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
    <AbsoluteFill
      style={{
        background: `radial-gradient(900px 860px at 50% 54%, rgba(${COLORS.glow},0.34), rgba(${COLORS.glow},0.13) 52%, rgba(${COLORS.glow},0) 100%)`,
      }}
    />
    <AbsoluteFill
      style={{
        background: `radial-gradient(760px 150px at 50% 71.5%, rgba(${COLORS.glow},0.26), rgba(${COLORS.glow},0) 100%)`,
      }}
    />
  </AbsoluteFill>
);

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

/* ================================================================== */
/* 8) الكتابة: كأن أحدًا يكتبها بلوحة مفاتيح هادئة                       */
/* ================================================================== */

/** يفصل الحروف ويُبقي التشكيل ملتصقًا بحرفه */
const splitLetters = (text: string) =>
  Array.from(
    new Intl.Segmenter("ar", { granularity: "grapheme" }).segment(text),
    (part) => part.segment,
  );

/** فريم ظهور كل حرف: إيقاع بشري غير منتظم ومع ذلك ثابت في كل تصدير */
const typingSchedule = (letters: string[], seed: string, frames: number) => {
  const gaps = letters.map((letter, i) => {
    if (i === 0) {
      return 0;
    }
    const before = letters[i - 1];
    const pause = before === "\n" ? 3.4 : before === " " ? 1.5 : 1;
    return letter === "\n" ? 0 : pause * (0.72 + random(`${seed}-${i}`) * 0.56);
  });
  const total = gaps.reduce((sum, gap) => sum + gap, 0);
  const unit = Math.min(2.5, frames / Math.max(1, total));
  let at = 0;
  return gaps.map((gap) => {
    at += gap * unit;
    return at;
  });
};

const LETTER_FADE = 3;

const Typed: React.FC<{ caption: Caption }> = ({ caption }) => {
  const frame = useCurrentFrame(); // نسبي لبداية الجملة
  const length = sec(caption.endSec) - sec(caption.startSec);
  const { letters, times } = useMemo(() => {
    const split = splitLetters(caption.text);
    return {
      letters: split,
      times: typingSchedule(split, caption.id, length * 0.62),
    };
  }, [caption, length]);

  const typed = times.filter((t) => t <= frame).length;
  const last = times[Math.max(0, typed - 1)];
  const fade = interpolate(frame, [last, last + LETTER_FADE], [0.25, 1], CLAMP);
  const doneAt = times[times.length - 1];

  const out = interpolate(frame, [length, length + 12], [0, 1], {
    ...CLAMP,
    easing: Easing.inOut(Easing.sin),
  });
  // المؤشر ثابت أثناء الكتابة، ثم ينبض مرة أو مرتين بهدوء
  const caret =
    frame < doneAt + 6 ? 1 : 0.5 + 0.5 * Math.cos((frame - doneAt - 6) / 5);

  let cursor = 0;
  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        position: "absolute",
        top: 236,
        left: 60,
        right: 60,
        height: 380,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        opacity: 1 - out,
        color: COLORS.text,
        fontFamily: FONT,
        fontWeight: FONT_WEIGHT,
        fontSize: FONT_SIZE,
        lineHeight: 1.62,
        whiteSpace: "pre",
      }}
    >
      {caption.text.split("\n").map((line) => {
        const size = splitLetters(line).length;
        const start = cursor;
        cursor += size + 1;
        const shown = Math.max(0, Math.min(size, typed - start));
        const own = letters.slice(start, start + size);
        const active =
          typed > start && (typed <= start + size || cursor > letters.length);
        const landing = fade < 1 && typed === start + shown && shown > 0;
        return (
          <div key={line} style={{ position: "relative" }}>
            {/* السطر كاملًا ومخفيًا: يحجز المكان فلا يتحرك النص أثناء الكتابة */}
            <span style={{ visibility: "hidden" }}>{line}</span>
            <span style={{ position: "absolute", right: 0, top: 0 }}>
              {own.slice(0, landing ? shown - 1 : shown).join("")}
            </span>
            {landing ? (
              <span
                style={{
                  position: "absolute",
                  right: 0,
                  top: 0,
                  opacity: fade,
                }}
              >
                {own.slice(0, shown).join("")}
              </span>
            ) : null}
            {active ? (
              <span style={{ position: "absolute", right: 0, top: 0 }}>
                <span style={{ visibility: "hidden" }}>
                  {own.slice(0, shown).join("")}
                </span>
                <span
                  style={{
                    display: "inline-block",
                    width: 3,
                    height: FONT_SIZE * 0.86,
                    marginRight: 12,
                    verticalAlign: "-0.2em",
                    borderRadius: 2,
                    backgroundColor: COLORS.text,
                    opacity: caret * 0.8,
                  }}
                />
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

/* ================================================================== */
/* 9) الكاميرا: لقطة واحدة متصلة بدون قطع                               */
/* ================================================================== */

/** أول لقطة وآخر لقطة متطابقتان، فيتكرر المقطع بسلاسة بدون مشهد ختامي */
const HOME: Omit<Camera, "cx"> = {
  yaw: -33,
  pitch: -12,
  scale: 1.24,
  cy: 1056,
};

const SHOTS: ({ at: number } & Omit<Camera, "cx">)[] = [
  { at: CUE.explode, yaw: -29, pitch: -19, scale: 0.86, cy: 1080 },
  { at: CUE.iron, yaw: -39, pitch: -14, scale: 1.2, cy: 1050 },
  { at: CUE.fabric, yaw: -30, pitch: -15, scale: 1.17, cy: 1062 },
  { at: CUE.pvc, yaw: -40, pitch: -14, scale: 1.17, cy: 1062 },
  { at: CUE.assemble, yaw: -27, pitch: -12, scale: 1.1, cy: 1050 },
  { at: CUE.closure - 20, ...HOME },
];

const useCamera = (): Camera => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = { ...HOME };
  let from = HOME;
  for (const shot of SHOTS) {
    const p = heavy(frame, shot.at, fps, 34);
    cam.yaw += (shot.yaw - from.yaw) * p;
    cam.pitch += (shot.pitch - from.pitch) * p;
    cam.scale += (shot.scale - from.scale) * p;
    cam.cy += (shot.cy - from.cy) * p;
    from = shot;
  }
  // انجراف بطيء دائم يُبقي اللقطة حيّة ويرجع لنقطة البداية في النهاية
  const turn = (frame / TOTAL_DURATION_IN_FRAMES) * Math.PI * 2;
  return { ...cam, cx: 540, yaw: cam.yaw + Math.sin(turn * 3) * 1.8 };
};

const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = useCamera();
  const lifted = offsetOf(frame, fps, "iron", 0);

  return (
    <CameraContext.Provider value={cam}>
      <div
        style={{
          position: "absolute",
          left: 540 - 480,
          top: cam.cy + 250 * cam.scale,
          width: 960,
          height: 200,
          borderRadius: "50%",
          opacity: 1 - lifted * 0.7,
          background:
            "radial-gradient(closest-side, rgba(6,3,1,0.9), rgba(6,3,1,0.48) 46%, rgba(6,3,1,0))",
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
    </CameraContext.Provider>
  );
};

/* ================================================================== */
/* 10) التركيبة الرئيسية                                               */
/* ================================================================== */

export const MirqabExplodedAd: React.FC = () => {
  return (
    <AbsoluteFill
      style={{ backgroundColor: COLORS.background, overflow: "hidden" }}
    >
      <Studio />
      <Stage />
      <Grain />

      {CAPTIONS.map((caption) => (
        <Sequence
          key={caption.id}
          name={`نص · ${caption.id}`}
          from={sec(caption.startSec)}
          durationInFrames={sec(caption.endSec) - sec(caption.startSec) + 13}
        >
          <Typed caption={caption} />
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
