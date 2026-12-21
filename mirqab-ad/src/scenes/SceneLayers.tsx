import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CLAMP,
  COLORS,
  EASE_IN_OUT,
  EASE_OUT,
  FONT,
  IMAGES,
  SAFE,
} from "../theme";
import { Shadow, SoftYard, usePop, WeatherIcon, Words } from "../ui";

/* ------------------------------------------------------------------ */
/* المحتوى: عدّل النصوص والأرقام من هنا                                */
/* ------------------------------------------------------------------ */
type LayerCopy = {
  start: number;
  end: number;
  title: string;
  body: string;
  count: number;
  suffix: string;
  /** نص تحت العداد. الطبقة 3 تعرض أيقونات الطقس بدلًا منه */
  unit: string | null;
};

const LAYERS: LayerCopy[] = [
  {
    start: 34,
    end: 94,
    title: "هيكل حديد",
    body: "ثابت ويتحمّل",
    count: 3,
    suffix: "",
    unit: "أرفف تخزين",
  },
  {
    start: 94,
    end: 154,
    title: "قماش تايلندي",
    body: "متين ومرن",
    count: 360,
    suffix: "°",
    unit: "تغليف كامل",
  },
  {
    start: 154,
    end: 228,
    title: "طبقة PVC عازلة",
    body: "شمس وغبار ومطر",
    count: 3,
    suffix: "",
    unit: null,
  },
];

const CLOSE_AT = 214;

/* ------------------------------------------------------------------ */
/* مجسم CSS 3D: النسبة 200×200×70 سم                                   */
/* ------------------------------------------------------------------ */
const W = 500;
const H = 500;
const D = 175;
const GAP = 320;

const Face: React.FC<{
  w: number;
  h: number;
  transform: string;
  /** 1 = ظاهر بالكامل، 0 = إطار شفاف */
  solid: number;
  fill?: CSSProperties;
  children?: ReactNode;
  ghost?: boolean;
}> = ({ w, h, transform, solid, fill, children, ghost = false }) => (
  <div
    style={{
      position: "absolute",
      left: -w / 2,
      top: -h / 2,
      width: w,
      height: h,
      transform,
      backfaceVisibility: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        opacity: solid,
        ...fill,
      }}
    >
      {children}
    </div>
    {ghost ? (
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 1 - solid,
          border: `3px dashed ${COLORS.blue}`,
          backgroundColor: "rgba(2,48,187,0.05)",
        }}
      />
    ) : null}
  </div>
);

/** صندوق بثلاثة أوجه ظاهرة: أمامي، يمين، علوي */
const Box: React.FC<{
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  solid: number;
  front: CSSProperties;
  side: CSSProperties;
  top: CSSProperties;
  frontChildren?: ReactNode;
  ghost?: boolean;
}> = ({ x, y, z, w, h, d, solid, front, side, top, frontChildren, ghost }) => (
  <>
    <Face
      w={w}
      h={h}
      solid={solid}
      ghost={ghost}
      fill={front}
      transform={`translate3d(${x}px, ${y}px, ${z + d / 2}px)`}
    >
      {frontChildren}
    </Face>
    <Face
      w={d}
      h={h}
      solid={solid}
      ghost={ghost}
      fill={side}
      transform={`translate3d(${x + w / 2}px, ${y}px, ${z}px) rotateY(90deg)`}
    />
    <Face
      w={w}
      h={d}
      solid={solid}
      ghost={ghost}
      fill={top}
      transform={`translate3d(${x}px, ${y - h / 2}px, ${z}px) rotateX(90deg)`}
    />
  </>
);

/** الطبقة 1: هيكل حديد + كفرات */
const IronFrame: React.FC<{ z: number; solid: number }> = ({ z, solid }) => {
  const t = 15;
  const x = W / 2 - t / 2;
  const y = H / 2 - t / 2;
  const zz = D / 2 - t / 2;
  const levels = [-y, -H / 6, H / 6, y];
  const tubes: [number, number, number, number, number, number][] = [
    // أعمدة
    [-x, 0, -zz, t, H, t],
    [x, 0, -zz, t, H, t],
    [-W / 6, 0, -zz, t, H, t],
    [W / 6, 0, -zz, t, H, t],
    [-x, 0, zz, t, H, t],
    [x, 0, zz, t, H, t],
    // عوارض كل مستوى
    ...levels.flatMap(
      (ly): [number, number, number, number, number, number][] => [
        [0, ly, -zz, W, t, t],
        [-x, ly, 0, t, t, D],
        [x, ly, 0, t, t, D],
        [0, ly, zz, W, t, t],
      ],
    ),
  ];
  return (
    <>
      {tubes.map(([tx, ty, tz, w, h, d], i) => (
        <Box
          key={i}
          x={tx}
          y={ty}
          z={tz + z}
          w={w}
          h={h}
          d={d}
          solid={solid}
          front={{ backgroundColor: "#23262E" }}
          side={{ backgroundColor: "#3B404C" }}
          top={{ backgroundColor: "#5C6372" }}
        />
      ))}
      {[
        [-x, zz],
        [x, zz],
        [x, -zz],
      ].map(([wx, wz], i) => (
        <Face
          key={i}
          w={34}
          h={46}
          solid={solid}
          transform={`translate3d(${wx}px, ${H / 2 + 23}px, ${wz + z}px)`}
        >
          <svg width={34} height={46} viewBox="0 0 34 46">
            <rect x="8" y="0" width="18" height="22" fill="#B9BEC8" />
            <circle cx="17" cy="29" r="16" fill="#E2581F" />
            <circle cx="17" cy="29" r="6" fill="#23262E" />
          </svg>
        </Face>
      ))}
    </>
  );
};

const weave = (a: string, b: string): CSSProperties => ({
  backgroundColor: a,
  backgroundImage: `repeating-linear-gradient(0deg, ${b} 0 2px, transparent 2px 6px), repeating-linear-gradient(90deg, ${b} 0 2px, transparent 2px 6px)`,
});

const Stage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const open = spring({
    frame: frame - 10,
    fps,
    config: { damping: 15, stiffness: 95, mass: 0.9 },
  });
  const close = interpolate(frame, [CLOSE_AT, CLOSE_AT + 12], [0, 1], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  const e = open * (1 - close);

  // الطبقات الأمامية تصير شفافة حتى يجي دورها
  const reveal = (at: number) =>
    1 -
    interpolate(frame, [18, 32, at - 4, at + 8], [0, 1, 1, 0], CLAMP) * 0.94;
  const fabricSolid = reveal(LAYERS[1].start);
  const pvcSolid = reveal(LAYERS[2].start);

  const spin = interpolate(frame, [0, 240], [-27, -39]);
  const sheen = interpolate(
    frame,
    [LAYERS[2].start + 6, LAYERS[2].start + 40],
    [-60, 160],
    CLAMP,
  );
  // كل طبقة تتقدم قليلًا عند دورها
  const lift = (i: number) =>
    interpolate(
      frame,
      [
        LAYERS[i].start,
        LAYERS[i].start + 12,
        LAYERS[i].end - 4,
        LAYERS[i].end + 6,
      ],
      [0, -26, -26, 0],
      { ...CLAMP, easing: EASE_OUT },
    ) * e;

  return (
    <div
      style={{
        position: "absolute",
        left: 540,
        top: 748,
        width: 0,
        height: 0,
        perspective: 3200,
        scale: String(interpolate(e, [0, 1], [1.2, 1.02])),
      }}
      dir="ltr"
    >
      <div
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(-13deg) rotateY(${spin}deg)`,
          width: 0,
          height: 0,
        }}
      >
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `translateY(${lift(0)}px)`,
          }}
        >
          <IronFrame z={-GAP * e} solid={1} />
        </div>
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `translateY(${lift(1)}px)`,
          }}
        >
          <Box
            x={0}
            y={0}
            z={0}
            w={W + 8}
            h={H + 8}
            d={D + 8}
            solid={fabricSolid}
            ghost
            front={weave(COLORS.fabric, "rgba(94,60,36,0.20)")}
            side={weave(COLORS.fabricDark, "rgba(60,36,20,0.20)")}
            top={weave("#D2AB89", "rgba(94,60,36,0.16)")}
            frontChildren={
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(105deg, rgba(0,0,0,0.20), rgba(255,255,255,0.18) 38%, rgba(0,0,0,0.06) 62%, rgba(255,255,255,0.12) 82%, rgba(0,0,0,0.16))",
                }}
              />
            }
          />
        </div>
        <div
          style={{
            transformStyle: "preserve-3d",
            transform: `translateY(${lift(2)}px)`,
          }}
        >
          <Box
            x={0}
            y={0}
            z={GAP * e}
            w={W + 18}
            h={H + 18}
            d={D + 18}
            solid={pvcSolid}
            ghost
            front={{ backgroundColor: COLORS.brown }}
            side={{
              background: `linear-gradient(90deg, ${COLORS.brownDark}, #6B3A2F 60%, ${COLORS.brownDark})`,
            }}
            top={{
              background: `linear-gradient(0deg, ${COLORS.brownLight}, #A56A5A)`,
            }}
            frontChildren={
              <>
                <Img
                  src={IMAGES.cabinetDoors}
                  style={{ width: "100%", height: "100%", display: "block" }}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "-20%",
                    bottom: "-20%",
                    width: "26%",
                    left: `${sheen}%`,
                    rotate: "14deg",
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.5), rgba(255,255,255,0))",
                  }}
                />
              </>
            }
          />
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* بطاقة SaaS UI مع عداد رقمي                                          */
/* ------------------------------------------------------------------ */
const LayerCard: React.FC<{ index: number }> = ({ index }) => {
  const frame = useCurrentFrame();
  const layer = LAYERS[index];
  const inP = usePop(layer.start, 17, 180);
  const isLast = index === LAYERS.length - 1;
  const out = isLast
    ? 0
    : interpolate(frame, [layer.end - 5, layer.end], [0, 1], CLAMP);
  const count = Math.round(
    interpolate(frame, [layer.start + 3, layer.start + 26], [0, layer.count], {
      ...CLAMP,
      easing: EASE_OUT,
    }),
  );
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity: Math.min(1, inP * 1.5) * (1 - out),
        translate: `${(1 - inP) * 90 - out * 60}px 0px`,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 44px 26px",
      }}
    >
      <div>
        <div style={{ fontWeight: 600, fontSize: 38, color: COLORS.blue }}>
          الطبقة {index + 1}
        </div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 68,
            lineHeight: 1.3,
            color: COLORS.ink,
            whiteSpace: "nowrap",
          }}
        >
          {layer.title}
        </div>
        <div style={{ fontWeight: 500, fontSize: 46, color: COLORS.muted }}>
          {layer.body}
        </div>
      </div>
      <div style={{ textAlign: "center", minWidth: 220 }}>
        <div
          dir="ltr"
          style={{
            fontWeight: 700,
            fontSize: 132,
            lineHeight: 1,
            color: COLORS.blue,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {count}
          {layer.suffix}
        </div>
        {layer.unit === null ? (
          <div
            style={{
              display: "flex",
              gap: 12,
              justifyContent: "center",
              marginTop: 14,
            }}
          >
            <WeatherIcon kind="sun" size={58} color={COLORS.ink} />
            <WeatherIcon kind="dust" size={58} color={COLORS.ink} />
            <WeatherIcon kind="rain" size={58} color={COLORS.ink} />
          </div>
        ) : (
          <div
            style={{
              fontWeight: 600,
              fontSize: 38,
              color: COLORS.ink,
              marginTop: 6,
            }}
          >
            {layer.unit}
          </div>
        )}
      </div>
    </div>
  );
};

const Card: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePop(32, 16, 150);
  const out = interpolate(frame, [CLOSE_AT, CLOSE_AT + 10], [0, 1], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  return (
    <div
      dir="rtl"
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 1196,
        height: 304,
        borderRadius: 44,
        backgroundColor: "rgba(255,255,255,0.86)",
        border: "2px solid rgba(255,255,255,0.95)",
        boxShadow: "0 34px 80px rgba(60,38,18,0.24)",
        fontFamily: FONT,
        overflow: "hidden",
        opacity: Math.min(1, p * 1.4) * (1 - out),
        translate: `0px ${(1 - p) * 120 + out * 80}px`,
      }}
    >
      {LAYERS.map((layer, i) =>
        frame >= layer.start && frame < layer.end ? (
          <LayerCard key={layer.title} index={i} />
        ) : null,
      )}
      <div
        style={{
          position: "absolute",
          bottom: 24,
          left: 44,
          right: 44,
          display: "flex",
          gap: 14,
        }}
      >
        {LAYERS.map((layer) => (
          <div
            key={layer.title}
            style={{
              flex: 1,
              height: 10,
              borderRadius: 10,
              backgroundColor: "rgba(11,21,51,0.12)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                borderRadius: 10,
                backgroundColor: COLORS.blue,
                width: `${interpolate(frame, [layer.start, Math.min(layer.end, CLOSE_AT) - 6], [0, 100], CLAMP)}%`,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/** المشهد 2 (90–330): Exploded View بثلاث طبقات */
export const SceneLayers: React.FC = () => {
  return (
    <AbsoluteFill>
      <SoftYard />
      <Shadow
        style={{ left: 90, top: 1012, width: 900, height: 130, opacity: 0.6 }}
      />
      <Stage />
      <Words
        text="3 طبقات بدولاب واحد"
        delay={6}
        stagger={3}
        style={{
          position: "absolute",
          top: SAFE.top,
          left: 60,
          right: 60,
          textAlign: "center",
          fontWeight: 700,
          fontSize: 96,
          lineHeight: 1.3,
          color: COLORS.ink,
        }}
      />
      <Card />
    </AbsoluteFill>
  );
};
