import type { CSSProperties, ReactNode } from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CLAMP, COLORS, EASE_IN_OUT, FONT, IMAGES } from "./theme";

/** نبضة spring من 0 إلى 1 تبدأ عند فريم محدد */
export const usePop = (delay: number, damping = 14, stiffness = 170) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: frame - delay,
    fps,
    config: { damping, stiffness, mass: 0.7 },
  });
};

/** عنوان يظهر كلمة كلمة (لا نفصل الحروف حتى يبقى اتصال الخط العربي سليمًا) */
export const Words: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  style?: CSSProperties;
}> = ({ text, delay = 0, stagger = 3, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div dir="rtl" lang="ar" style={{ fontFamily: FONT, ...style }}>
      {text.split(" ").map((word, i) => {
        const p = spring({
          frame: frame - delay - i * stagger,
          fps,
          config: { damping: 16, stiffness: 190, mass: 0.6 },
        });
        return (
          <span key={`${word}-${i}`}>
            <span
              style={{
                display: "inline-block",
                opacity: Math.min(1, p * 1.6),
                translate: `0px ${(1 - p) * 60}px`,
              }}
            >
              {word}
            </span>{" "}
          </span>
        );
      })}
    </div>
  );
};

/** خلفية الحوش المموّهة بطبقة كريمية (المشهدان 2 و 4) */
export const SoftYard: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.cream, overflow: "hidden" }}>
      <Img
        src={IMAGES.yardEmpty}
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          objectFit: "cover",
          filter: "blur(14px)",
          scale: String(1.08 + frame * 0.0002),
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(248,242,231,0.97) 0%, rgba(248,242,231,0.90) 34%, rgba(248,242,231,0.62) 62%, rgba(248,242,231,0.86) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** انتقال Wipe من اليمين لليسار. يغطي الشاشة بالكامل عند الفريم 8 من 16 */
export const WipeTransition: React.FC = () => {
  const frame = useCurrentFrame();
  const x = interpolate(frame, [0, 16], [2050, -2050], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: -40,
          bottom: -40,
          left: -360,
          width: 1800,
          translate: `${x}px 0px`,
          transform: "skewX(-8deg)",
          backgroundColor: COLORS.blue,
          borderLeft: `46px solid ${COLORS.white}`,
          borderRight: `46px solid ${COLORS.sand}`,
        }}
      />
    </AbsoluteFill>
  );
};

/** علامة تحقق تُرسم تدريجيًا */
export const CheckBadge: React.FC<{
  delay: number;
  size: number;
  color?: string;
}> = ({ delay, size, color = COLORS.ok }) => {
  const frame = useCurrentFrame();
  const p = usePop(delay, 11, 200);
  const draw = interpolate(frame, [delay + 3, delay + 13], [1, 0], {
    ...CLAMP,
    easing: EASE_IN_OUT,
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      style={{ scale: String(p), display: "block", flexShrink: 0 }}
    >
      <circle cx="50" cy="50" r="48" fill={color} />
      <path
        d="M28 52 L44 68 L73 35"
        fill="none"
        stroke="#fff"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={draw}
      />
    </svg>
  );
};

export type WeatherKind = "sun" | "dust" | "rain";

export const WeatherIcon: React.FC<{
  kind: WeatherKind;
  size: number;
  color: string;
}> = ({ kind, size, color }) => {
  const common = {
    fill: "none",
    stroke: color,
    strokeWidth: 7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {kind === "sun" ? (
        <g {...common}>
          <circle cx="50" cy="50" r="17" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M50 22 V10" transform={`rotate(${a} 50 50)`} />
          ))}
        </g>
      ) : null}
      {kind === "dust" ? (
        <g {...common}>
          <path d="M12 36 H60 a12 12 0 1 0 -12 -12" />
          <path d="M12 54 H78 a12 12 0 1 1 -12 12" />
          <path d="M12 72 H42 a10 10 0 1 1 -10 10" />
        </g>
      ) : null}
      {kind === "rain" ? (
        <g {...common}>
          <path d="M30 58 a18 18 0 0 1 2 -36 a23 23 0 0 1 43 7 a15 15 0 0 1 -3 29 Z" />
          <path d="M34 72 L29 86 M52 72 L47 86 M70 72 L65 86" />
        </g>
      ) : null}
    </svg>
  );
};

/** شعار مرقاب: يعرض ملف الشعار إن وُجد، وإلا اسم العلامة نصًا */
export const BrandLogo: React.FC<{
  logoFile: string | null;
  height: number;
  color?: string;
}> = ({ logoFile, height, color = COLORS.blue }) => {
  if (logoFile) {
    return (
      <Img
        src={staticFile(logoFile)}
        style={{ height, width: "auto", objectFit: "contain" }}
      />
    );
  }
  return (
    <div
      lang="ar"
      style={{
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: height * 0.86,
        lineHeight: `${height}px`,
        color,
      }}
    >
      مرقاب
    </div>
  );
};

export const Shadow: React.FC<{
  style: CSSProperties;
  children?: ReactNode;
}> = ({ style }) => (
  <div
    style={{
      position: "absolute",
      borderRadius: "50%",
      background:
        "radial-gradient(closest-side, rgba(25,14,8,0.55), rgba(25,14,8,0))",
      ...style,
    }}
  />
);
