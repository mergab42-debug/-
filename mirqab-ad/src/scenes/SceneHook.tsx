import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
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
import { usePop, Words } from "../ui";
import { Clutter } from "./Clutter";

const HEADLINE = {
  fontWeight: 700,
  fontSize: 128,
  lineHeight: 1.2,
  color: COLORS.white,
  textAlign: "center" as const,
  textShadow: "0 4px 26px rgba(5,10,30,0.6)",
};

const SideTag: React.FC<{ label: string; x: number; blue?: boolean }> = ({
  label,
  x,
  blue = false,
}) => {
  const p = usePop(blue ? 19 : 15);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 700,
        translate: "-50% 0px",
        scale: String(p),
        padding: "10px 42px 16px",
        borderRadius: 999,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: 56,
        color: blue ? COLORS.white : COLORS.ink,
        backgroundColor: blue ? COLORS.blue : COLORS.white,
        boxShadow: "0 14px 34px rgba(8,14,40,0.32)",
      }}
    >
      {label}
    </div>
  );
};

/** المشهد 1 (0–90): الحوش قبل وبعد مع خط فاصل متحرك */
export const SceneHook: React.FC<{ messyYardFile: string | null }> = ({
  messyYardFile,
}) => {
  const frame = useCurrentFrame();

  // موضع الخط الفاصل بالبكسل: يدخل من اليمين، يثبت في المنتصف، ثم يكشف «بعد» كاملًا
  const divider = interpolate(frame, [3, 20, 50, 72], [1100, 548, 528, -90], {
    ...CLAMP,
    easing: (t) => EASE_IN_OUT(t),
  });
  const push = interpolate(frame, [0, 90], [1, 1.035], CLAMP);
  const tagsOut = interpolate(frame, [60, 67], [1, 0], CLAMP);
  const firstOut = interpolate(frame, [48, 55], [1, 0], {
    ...CLAMP,
    easing: EASE_OUT,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.ink }}>
      {/* يمين: بعد */}
      <AbsoluteFill
        style={{ clipPath: `inset(0 0 0 ${Math.max(0, divider)}px)` }}
      >
        <Img
          src={IMAGES.yardWithCabinet}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            scale: String(push),
          }}
        />
        <div style={{ opacity: tagsOut }}>
          <SideTag label="بعد" x={divider + 200} blue />
        </div>
      </AbsoluteFill>

      {/* يسار: قبل */}
      <AbsoluteFill
        style={{ clipPath: `inset(0 ${Math.max(0, 1080 - divider)}px 0 0)` }}
      >
        <AbsoluteFill style={{ scale: String(push) }}>
          <Img
            src={messyYardFile ? staticFile(messyYardFile) : IMAGES.yardEmpty}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          {messyYardFile ? null : <Clutter />}
        </AbsoluteFill>
        {/* شمس حارقة على الأغراض */}
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(900px 1100px at 78% 24%, rgba(255,196,84,0.34), rgba(255,150,40,0.12) 60%, rgba(120,60,10,0.22) 100%)",
            mixBlendMode: "hard-light",
          }}
        />
        <SideTag label="قبل" x={divider - 200} />
      </AbsoluteFill>

      {/* الخط الفاصل */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: divider - 5,
          width: 10,
          backgroundColor: COLORS.white,
          boxShadow: "0 0 40px rgba(5,10,30,0.5)",
        }}
      >
        <svg
          width={104}
          height={104}
          viewBox="0 0 104 104"
          style={{ position: "absolute", left: -47, top: 1080 }}
        >
          <circle cx="52" cy="52" r="50" fill={COLORS.white} />
          <path
            d="M40 34 L22 52 L40 70 M64 34 L82 52 L64 70"
            fill="none"
            stroke={COLORS.blue}
            strokeWidth="9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* العنوان */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(8,14,40,0.70) 0%, rgba(8,14,40,0.50) 24%, rgba(8,14,40,0) 38%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: SAFE.top - 20,
          left: 60,
          right: 60,
        }}
      >
        {frame < 55 ? (
          <div
            style={{
              opacity: firstOut,
              translate: `0px ${(1 - firstOut) * -40}px`,
            }}
          >
            <Words text="حوشك صار" delay={-4} stagger={2} style={HEADLINE} />
            <Words
              text="فوضى؟"
              delay={3}
              style={{
                ...HEADLINE,
                fontSize: 160,
                lineHeight: 1.1,
                color: COLORS.sun,
              }}
            />
          </div>
        ) : (
          <>
            <Words
              text="رتّبه"
              delay={55}
              style={{ ...HEADLINE, fontSize: 150, lineHeight: 1.1 }}
            />
            <Words text="بدولاب واحد" delay={58} style={HEADLINE} />
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};
