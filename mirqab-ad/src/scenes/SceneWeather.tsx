import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  useCurrentFrame,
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
import {
  CheckBadge,
  Shadow,
  usePop,
  WeatherIcon,
  type WeatherKind,
  Words,
} from "../ui";

/* مكان الدولاب داخل الإطار (بالبكسل) */
const CAB = { left: 140, top: 690, width: 800, height: 821 };
const EDGE = { left: 154, right: 921, top: 696, bottom: 1470 };
// نقاط الارتداد على حدود هالة الحماية
const RIM = { left: 138, right: 937, top: 680 };

const PHASES: {
  kind: WeatherKind;
  label: string;
  word: string;
  start: number;
  end: number;
}[] = [
  { kind: "sun", label: "شمس", word: "للشمس", start: 4, end: 40 },
  { kind: "dust", label: "غبار", word: "للغبار", start: 40, end: 74 },
  { kind: "rain", label: "مطر", word: "للمطر", start: 74, end: 108 },
];
const CLOSURE = 106; // بداية لقطة التقفيل المحكم
const SEALED = 135; // لحظة انطباق الدرفتين

const phaseOpacity = (frame: number, start: number, end: number) =>
  interpolate(
    frame,
    [start - 3, start + 4, end - 3, end + 5],
    [0, 1, 1, 0],
    CLAMP,
  );

/** جسيم يتجه لحافة الدولاب ثم يرتد عنها */
type Hit = {
  x0: number;
  y0: number;
  hx: number;
  hy: number;
  x1: number;
  y1: number;
  t: number;
  size: number;
};

const makeHits = (
  kind: WeatherKind,
  count: number,
  start: number,
  end: number,
): Hit[] =>
  new Array(count).fill(0).map((_, i) => {
    const r = (k: string) => random(`${kind}-${k}-${i}`);
    const t = start - 2 + r("t") * (end - start - 8);
    if (kind === "sun") {
      // أشعة من أعلى اليمين تصيب السطح والجانب الأيمن
      const top = r("side") < 0.55;
      const hx = top
        ? EDGE.left + 200 + r("x") * (EDGE.right - EDGE.left - 200)
        : RIM.right;
      const hy = top ? RIM.top : EDGE.top + r("y") * 520;
      return {
        x0: hx + 330,
        y0: hy - 430,
        hx,
        hy,
        x1: top ? hx - 200 : hx + 220,
        y1: top ? hy - 260 : hy + 250,
        t,
        size: 9 + r("s") * 9,
      };
    }
    if (kind === "dust") {
      const hy = EDGE.top + 20 + r("y") * (EDGE.bottom - EDGE.top - 40);
      const fromLeft = r("side") < 0.6;
      const hx = fromLeft ? RIM.left : RIM.right;
      const dir = fromLeft ? -1 : 1;
      return {
        x0: hx + dir * (260 + r("a") * 120),
        y0: hy - 40 + r("b") * 80,
        hx,
        hy,
        x1: hx + dir * (90 + r("c") * 130),
        y1: hy - 120 - r("d") * 150,
        t,
        size: 8 + r("s") * 15,
      };
    }
    const hx = EDGE.left + r("x") * (EDGE.right - EDGE.left);
    return {
      x0: hx + 70,
      y0: RIM.top - 560,
      hx,
      hy: RIM.top,
      x1: hx + (r("c") - 0.5) * 150,
      y1: RIM.top - 50 - r("d") * 90,
      t,
      size: 4 + r("s") * 3,
    };
  });

const HITS: Record<WeatherKind, Hit[]> = {
  sun: makeHits("sun", 34, 4, 40),
  dust: makeHits("dust", 110, 40, 74),
  rain: makeHits("rain", 90, 74, 108),
};

const HIT_COLOR: Record<WeatherKind, string> = {
  sun: "#FFD65C",
  dust: "#FFE9C4",
  rain: "#D9ECFF",
};

const Particles: React.FC<{ kind: WeatherKind }> = ({ kind }) => {
  const frame = useCurrentFrame();
  const travel = kind === "rain" ? 6 : 8;
  return (
    <>
      {HITS[kind].map((h, i) => {
        const a = (frame - h.t) / travel; // 0..1 قبل الاصطدام
        const b = (frame - h.t - travel) / 9; // 0..1 بعد الارتداد
        if (a < 0 || b > 1) {
          return null;
        }
        const color = HIT_COLOR[kind];
        if (b < 0) {
          const tail = Math.max(0, a - (kind === "sun" ? 0.6 : 0.16));
          const at = (p: number) => [
            h.x0 + (h.hx - h.x0) * p,
            h.y0 + (h.hy - h.y0) * p,
          ];
          const [x, y] = at(a);
          if (kind === "dust") {
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={h.size}
                fill={color}
                opacity={0.85}
              />
            );
          }
          const [tx, ty] = at(tail);
          return (
            <line
              key={i}
              x1={tx}
              y1={ty}
              x2={x}
              y2={y}
              stroke={color}
              strokeWidth={h.size}
              strokeLinecap="round"
            />
          );
        }
        const q = EASE_OUT(b);
        const x = h.hx + (h.x1 - h.hx) * q;
        const arc = kind === "sun" ? 0 : 80 * b * b;
        const y = h.hy + (h.y1 - h.hy) * q + arc;
        return (
          <g key={i} opacity={1 - b}>
            {kind === "sun" ? (
              <line
                x1={h.hx + (h.x1 - h.hx) * Math.max(0, q - 0.5)}
                y1={h.hy + (h.y1 - h.hy) * Math.max(0, q - 0.5)}
                x2={x}
                y2={y}
                stroke={color}
                strokeWidth={h.size * 0.8}
                strokeLinecap="round"
              />
            ) : (
              <circle
                cx={x}
                cy={y}
                r={h.size * (kind === "rain" ? 1.1 : 0.8)}
                fill={color}
              />
            )}
            <circle
              cx={h.hx}
              cy={h.hy}
              r={6 + b * 26}
              fill="none"
              stroke={COLORS.white}
              strokeWidth={4 * (1 - b)}
            />
          </g>
        );
      })}
    </>
  );
};

/** هالة حماية حول الدولاب توضّح أن الطقس يرتد عنه */
const Shield: React.FC = () => {
  const frame = useCurrentFrame();
  const on = interpolate(
    frame,
    [6, 14, CLOSURE - 6, CLOSURE],
    [0, 1, 1, 0],
    CLAMP,
  );
  const beat = 0.72 + Math.sin(frame / 2.6) * 0.18;
  return (
    <g fill="none" stroke={COLORS.white} opacity={on * beat}>
      <rect
        x={EDGE.left - 16}
        y={EDGE.top - 16}
        width={EDGE.right - EDGE.left + 32}
        height={EDGE.bottom - EDGE.top + 44}
        rx={30}
        strokeWidth={26}
        opacity={0.22}
      />
      <rect
        x={EDGE.left - 16}
        y={EDGE.top - 16}
        width={EDGE.right - EDGE.left + 32}
        height={EDGE.bottom - EDGE.top + 44}
        rx={30}
        strokeWidth={6}
      />
    </g>
  );
};

/** أجواء خلف الدولاب: سماء وإضاءة ومطر بعيد */
const Atmosphere: React.FC = () => {
  const frame = useCurrentFrame();
  const sun = phaseOpacity(frame, PHASES[0].start, PHASES[0].end);
  const dust = phaseOpacity(frame, PHASES[1].start, PHASES[1].end);
  const rain = phaseOpacity(frame, PHASES[2].start, PHASES[2].end + 6);
  return (
    <>
      <AbsoluteFill
        style={{
          opacity: sun,
          background:
            "radial-gradient(900px 900px at 92% 22%, rgba(255,226,130,0.95), rgba(255,178,60,0.42) 42%, rgba(255,150,40,0.10) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: dust,
          background:
            "linear-gradient(90deg, rgba(190,136,76,0.82), rgba(214,170,116,0.52) 50%, rgba(190,136,76,0.72))",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: rain,
          background:
            "linear-gradient(180deg, rgba(28,44,78,0.82), rgba(52,72,108,0.62) 60%, rgba(36,52,84,0.55))",
        }}
      />
      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        style={{ position: "absolute", inset: 0 }}
      >
        <g opacity={rain}>
          {new Array(70).fill(0).map((_, i) => {
            const x = random(`bx${i}`) * 1240 - 60;
            const y = ((random(`by${i}`) * 2000 + frame * 78) % 2000) - 60;
            return (
              <line
                key={i}
                x1={x + 8}
                y1={y - 74}
                x2={x}
                y2={y}
                stroke="#CFE4FF"
                strokeOpacity={0.5}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            );
          })}
        </g>
        <g opacity={dust}>
          {new Array(46).fill(0).map((_, i) => {
            const speed = 26 + random(`ds${i}`) * 26;
            const x = ((random(`dx${i}`) * 1300 + frame * speed) % 1300) - 100;
            const y =
              420 + random(`dy${i}`) * 1400 + Math.sin(frame / 6 + i) * 16;
            return (
              <ellipse
                key={i}
                cx={x}
                cy={y}
                rx={16 + random(`dr${i}`) * 44}
                ry={3 + random(`dq${i}`) * 4}
                fill="#F0D3A6"
                opacity={0.6}
              />
            );
          })}
        </g>
      </svg>
    </>
  );
};

/** صف الشرائح: شمس / غبار / مطر مع علامة تحقق */
const Chips: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div
      dir="rtl"
      style={{
        position: "absolute",
        top: 520,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        gap: 22,
        fontFamily: FONT,
      }}
    >
      {PHASES.map((p) => {
        const active = frame >= p.start && frame < p.end;
        const done = frame >= p.start + 16;
        return (
          <div
            key={p.kind}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              height: 96,
              padding: "0 28px",
              borderRadius: 48,
              backgroundColor:
                active || done ? COLORS.white : "rgba(255,255,255,0.32)",
              color: active || done ? COLORS.ink : COLORS.white,
              fontWeight: 700,
              fontSize: 46,
              scale: String(active ? 1.06 : 1),
              boxShadow: active ? "0 16px 40px rgba(8,14,40,0.30)" : "none",
            }}
          >
            <div style={{ width: 58, height: 58 }}>
              {done ? (
                <CheckBadge delay={p.start + 16} size={58} />
              ) : (
                <WeatherIcon
                  kind={p.kind}
                  size={58}
                  color={active ? COLORS.blue : COLORS.white}
                />
              )}
            </div>
            <span style={{ paddingBottom: 6 }}>{p.label}</span>
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* لقطة التقفيل المحكم                                                 */
/* ------------------------------------------------------------------ */
const LENS = 640;
const ZOOM_W = 1900; // عرض صورة الدولاب داخل العدسة
const ZOOM_H = (ZOOM_W * 1021) / 995;
const FOCUS = { x: 0.4925 * ZOOM_W, y: 0.468 * ZOOM_H };
const SEAM = 0.4905 * ZOOM_W;

const DoorHalf: React.FC<{ side: "left" | "right"; gap: number }> = ({
  side,
  gap,
}) => (
  <div
    style={{
      position: "absolute",
      left: LENS / 2 - FOCUS.x + (side === "left" ? -gap : gap),
      top: LENS / 2 - FOCUS.y,
      width: ZOOM_W,
      height: ZOOM_H,
      clipPath:
        side === "left"
          ? `inset(0 ${ZOOM_W - SEAM}px 0 0)`
          : `inset(0 0 0 ${SEAM}px)`,
    }}
  >
    <Img src={IMAGES.cabinetClosed} style={{ width: "100%", height: "100%" }} />
  </div>
);

const ClosureCallout: React.FC = () => {
  const frame = useCurrentFrame();
  const lens = usePop(CLOSURE + 3, 15, 150);
  const gap = interpolate(frame, [CLOSURE + 12, SEALED], [70, 0], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  const ring = interpolate(frame, [CLOSURE + 12, SEALED], [1, 0], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  const pulse = interpolate(frame, [SEALED, SEALED + 16], [0, 1], {
    ...CLAMP,
    easing: EASE_OUT,
  });
  const card = usePop(SEALED + 6, 16, 170);
  const zoom = interpolate(frame, [CLOSURE, 180], [1, 1.07], CLAMP);
  const sealed = frame >= SEALED;

  return (
    <>
      <Words
        text="تقفيل محكم"
        delay={CLOSURE + 4}
        style={{
          position: "absolute",
          top: SAFE.top + 10,
          left: 60,
          right: 60,
          textAlign: "center",
          fontWeight: 700,
          fontSize: 164,
          lineHeight: 1.25,
          color: COLORS.white,
        }}
      />
      <div
        dir="ltr"
        style={{
          position: "absolute",
          left: 540 - LENS / 2,
          top: 520,
          width: LENS,
          height: LENS,
          scale: String(lens),
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: `6px solid ${COLORS.white}`,
            opacity: sealed ? 1 - pulse : 0,
            scale: String(1 + pulse * 0.28),
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            overflow: "hidden",
            backgroundColor: "#160C09",
            boxShadow: "0 40px 90px rgba(4,8,26,0.55)",
          }}
        >
          <div style={{ position: "absolute", inset: 0, scale: String(zoom) }}>
            <DoorHalf side="left" gap={gap} />
            <DoorHalf side="right" gap={gap} />
          </div>
        </div>
        {/* قوسان ينغلقان مع انطباق الدرفتين */}
        <svg
          viewBox="0 0 640 640"
          width={LENS + 44}
          height={LENS + 44}
          style={{ position: "absolute", left: -22, top: -22 }}
        >
          <circle
            cx="320"
            cy="320"
            r="308"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="16"
          />
          {[
            "M320 12 A308 308 0 0 1 320 628",
            "M320 12 A308 308 0 0 0 320 628",
          ].map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke={sealed ? "#19C48A" : COLORS.white}
              strokeWidth="16"
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="1 1.2"
              strokeDashoffset={ring}
              opacity={ring > 0.98 ? 0 : 1}
            />
          ))}
        </svg>
        <div style={{ position: "absolute", left: LENS / 2 - 75, bottom: -84 }}>
          <CheckBadge delay={SEALED + 2} size={150} />
        </div>
      </div>
      <div
        dir="rtl"
        style={{
          position: "absolute",
          top: 1290,
          left: 130,
          right: 130,
          padding: "26px 30px 34px",
          borderRadius: 40,
          backgroundColor: "rgba(255,255,255,0.94)",
          textAlign: "center",
          fontFamily: FONT,
          opacity: Math.min(1, card * 1.5),
          translate: `0px ${(1 - card) * 70}px`,
          boxShadow: "0 30px 70px rgba(4,8,26,0.4)",
        }}
      >
        <div
          style={{
            fontWeight: 700,
            fontSize: 62,
            lineHeight: 1.35,
            color: COLORS.ink,
          }}
        >
          أغراضك في أمان
        </div>
        <div
          style={{
            fontWeight: 500,
            fontSize: 46,
            lineHeight: 1.4,
            color: COLORS.muted,
          }}
        >
          إغلاق محكم للدرفتين
        </div>
      </div>
    </>
  );
};

/** المشهد 3 (330–510): الطقس يرتد عن الدولاب ثم التقفيل المحكم */
export const SceneWeather: React.FC = () => {
  const frame = useCurrentFrame();
  const toClosure = interpolate(frame, [CLOSURE - 4, CLOSURE + 12], [0, 1], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  const drift = interpolate(frame, [0, 110], [1, 1.04], CLAMP);
  const tint = {
    sun: phaseOpacity(frame, PHASES[0].start, PHASES[0].end),
    dust: phaseOpacity(frame, PHASES[1].start, PHASES[1].end),
    rain: phaseOpacity(frame, PHASES[2].start, PHASES[2].end + 6),
  };
  const phase = PHASES.find((p) => frame < p.end) ?? PHASES[2];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.ink, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          scale: String(drift + toClosure * 0.5),
          transformOrigin: "540px 1070px",
          filter: toClosure > 0 ? `blur(${toClosure * 16}px)` : undefined,
        }}
      >
        <Img
          src={IMAGES.yardEmpty}
          style={{
            position: "absolute",
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
        <Atmosphere />
        <Shadow
          style={{
            left: 60,
            top: 1432,
            width: 900,
            height: 120,
            opacity: 0.95,
          }}
        />
        <Img
          src={IMAGES.cabinetClosed}
          style={{
            position: "absolute",
            left: CAB.left,
            top: CAB.top,
            width: CAB.width,
            height: CAB.height,
            filter: `brightness(${1 + tint.sun * 0.1 - tint.rain * 0.14}) saturate(${1 - tint.rain * 0.12})`,
          }}
        />
        <svg
          width={1080}
          height={1920}
          viewBox="0 0 1080 1920"
          style={{ position: "absolute", inset: 0, overflow: "visible" }}
        >
          <Shield />
          <Particles kind="sun" />
          <Particles kind="dust" />
          <Particles kind="rain" />
        </svg>
      </AbsoluteFill>

      {/* تدرج داكن خلف النص */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(8,14,40,0.66) 0%, rgba(8,14,40,0.48) 24%, rgba(8,14,40,0) 37%)",
        }}
      />
      <AbsoluteFill
        style={{ backgroundColor: `rgba(8,14,40,${toClosure * 0.66})` }}
      />

      {frame < CLOSURE ? (
        <div style={{ opacity: 1 - toClosure }}>
          <div
            dir="rtl"
            style={{
              position: "absolute",
              top: SAFE.top + 20,
              left: 40,
              right: 40,
              display: "flex",
              justifyContent: "center",
              gap: 34,
              fontWeight: 700,
              fontSize: 152,
              lineHeight: 1.4,
              color: COLORS.white,
              fontFamily: FONT,
            }}
          >
            <Words text="مقاوم" delay={2} />
            <Words
              key={phase.kind}
              text={phase.word}
              delay={phase.start + 1}
              style={{ color: COLORS.sun }}
            />
          </div>
          <Chips />
        </div>
      ) : (
        <ClosureCallout />
      )}
    </AbsoluteFill>
  );
};
