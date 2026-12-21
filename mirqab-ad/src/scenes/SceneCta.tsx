import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { CLAMP, COLORS, EASE_OUT, FONT, IMAGES, SAFE } from "../theme";
import { BrandLogo, Shadow, SoftYard, usePop } from "../ui";

const POINTS = ["مقاسات متنوعة", "شحن", "تركيب"];
const TAP = 52; // لحظة الضغط على الزر

const Point: React.FC<{ label: string; delay: number }> = ({
  label,
  delay,
}) => {
  const p = usePop(delay, 13, 190);
  return (
    <div
      style={{
        scale: String(p),
        padding: "12px 36px 20px",
        borderRadius: 999,
        backgroundColor: COLORS.white,
        color: COLORS.ink,
        fontWeight: 700,
        fontSize: 48,
        whiteSpace: "nowrap",
        boxShadow: "0 14px 34px rgba(60,38,18,0.16)",
      }}
    >
      {label}
    </div>
  );
};

/** المشهد 4 (510–600): دعوة الشراء */
export const SceneCta: React.FC<{ logoFile: string | null }> = ({
  logoFile,
}) => {
  const frame = useCurrentFrame();
  const logo = usePop(-3, 14, 170);
  const cabinet = usePop(-3, 16, 120);
  const button = usePop(9, 15, 170);
  const breathe = 1 + Math.sin(Math.max(0, frame - 30) / 5) * 0.012;
  const press = interpolate(
    frame,
    [TAP - 3, TAP, TAP + 7],
    [1, 0.94, 1],
    CLAMP,
  );
  const ripple = interpolate(frame, [TAP, TAP + 18], [0, 1], {
    ...CLAMP,
    easing: EASE_OUT,
  });
  const finger = interpolate(frame, [32, TAP - 2], [0, 1], {
    ...CLAMP,
    easing: EASE_OUT,
  });
  const fingerOut = interpolate(frame, [TAP + 12, TAP + 20], [1, 0], CLAMP);

  return (
    <AbsoluteFill dir="rtl" style={{ fontFamily: FONT }}>
      <SoftYard />

      <div
        style={{
          position: "absolute",
          top: SAFE.top + 10,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          scale: String(logo),
        }}
      >
        <BrandLogo logoFile={logoFile} height={170} />
      </div>

      <Shadow
        style={{
          left: 60,
          top: 950,
          width: 960,
          height: 110,
          opacity: cabinet * 0.8,
        }}
      />
      <Img
        src={IMAGES.cabinetOpen}
        style={{
          position: "absolute",
          left: 50,
          top: 452,
          width: 980,
          opacity: Math.min(1, cabinet * 1.4),
          translate: `0px ${(1 - cabinet) * 120}px`,
          scale: String(0.94 + cabinet * 0.06),
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 1078,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          gap: 20,
        }}
      >
        {POINTS.map((label, i) => (
          <Point key={label} label={label} delay={5 + i * 3} />
        ))}
      </div>

      <div
        style={{
          position: "absolute",
          top: 1236,
          left: 90,
          right: 90,
          height: 190,
          scale: String(button * breathe * press),
          borderRadius: 60,
          backgroundColor: COLORS.blue,
          boxShadow: "0 30px 70px rgba(2,48,187,0.42)",
          overflow: "hidden",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: COLORS.white,
          fontWeight: 700,
          fontSize: 62,
          paddingBottom: 8,
          whiteSpace: "nowrap",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 1100,
            height: 1100,
            marginLeft: -550,
            marginTop: -550,
            borderRadius: "50%",
            backgroundColor: COLORS.white,
            opacity: ripple > 0 ? 0.35 * (1 - ripple) : 0,
            scale: String(ripple),
          }}
        />
        <span style={{ position: "relative" }}>
          اطلب الآن من <bdi dir="ltr">mergabsa.com</bdi>
        </span>
      </div>

      {/* مؤشر الضغط */}
      <svg
        width={130}
        height={150}
        viewBox="0 0 130 150"
        style={{
          position: "absolute",
          left: 500,
          top: 1392,
          opacity: finger * fingerOut,
          translate: `${(1 - finger) * 120}px ${(1 - finger) * 160}px`,
          scale: String(press),
        }}
      >
        <path
          d="M46 14 a13 13 0 0 1 26 0 V62 l34 9 a16 16 0 0 1 12 18 l-6 34 a24 24 0 0 1 -24 20 H60 a24 24 0 0 1 -20 -11 L14 96 a12 12 0 0 1 19 -15 l13 13 Z"
          fill={COLORS.white}
          stroke={COLORS.ink}
          strokeWidth={7}
          strokeLinejoin="round"
        />
      </svg>
    </AbsoluteFill>
  );
};
