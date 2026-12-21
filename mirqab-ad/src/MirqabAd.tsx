import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { SceneCta } from "./scenes/SceneCta";
import { SceneHook } from "./scenes/SceneHook";
import { SceneLayers } from "./scenes/SceneLayers";
import { SceneWeather } from "./scenes/SceneWeather";
import { COLORS, SCENES } from "./theme";
import { WipeTransition } from "./ui";

export type MirqabAdProps = {
  /** ملف التعليق الصوتي داخل public (حاليًا ملف صامت مدته 20 ثانية) */
  voiceoverFile: string | null;
  voiceoverVolume: number;
  sfxVolume: number;
  /** شعار PNG/SVG شفاف داخل public، مثل "images/logo.png" */
  logoFile: string | null;
  /** صورة حقيقية لحوش غير مرتب (1080×1920). عند null تُستخدم الفوضى المرسومة */
  messyYardFile: string | null;
};

/** توقيت المؤثرات بالفريم المطلق (30 فريم = ثانية) */
const SFX: { name: string; file: string; at: number; gain: number }[] = [
  { name: "Divider in", file: "whoosh", at: 3, gain: 0.8 },
  { name: "Reveal sweep", file: "whoosh", at: 50, gain: 1 },
  { name: "Wipe 1", file: "whoosh", at: 80, gain: 0.7 },
  { name: "Layers open", file: "soft-thud", at: 102, gain: 0.8 },
  { name: "Layer 1 card", file: "pop", at: 124, gain: 1 },
  { name: "Layer 2 card", file: "pop", at: 184, gain: 1 },
  { name: "Layer 3 card", file: "pop", at: 244, gain: 1 },
  { name: "Layers close", file: "soft-thud", at: 312, gain: 1 },
  { name: "Wipe 2", file: "whoosh", at: 320, gain: 0.7 },
  { name: "Sun", file: "sun-shimmer", at: 336, gain: 0.9 },
  { name: "Dust", file: "wind-hit", at: 370, gain: 1 },
  { name: "Rain", file: "rain-hit", at: 404, gain: 1 },
  { name: "Zoom in", file: "whoosh", at: 434, gain: 0.8 },
  { name: "Tight closure", file: "latch-click", at: 465, gain: 1.3 },
  { name: "Success", file: "success-chime", at: 470, gain: 1 },
  { name: "Wipe 3", file: "whoosh", at: 500, gain: 0.7 },
  { name: "CTA button", file: "pop", at: 520, gain: 1 },
  { name: "CTA tap", file: "ui-click", at: 562, gain: 1.2 },
];

export const MirqabAd: React.FC<MirqabAdProps> = ({
  voiceoverFile,
  voiceoverVolume,
  sfxVolume,
  logoFile,
  messyYardFile,
}) => {
  return (
    <AbsoluteFill
      dir="rtl"
      lang="ar"
      style={{ backgroundColor: COLORS.cream, overflow: "hidden" }}
    >
      <Sequence
        name="1 · Hook قبل وبعد"
        from={SCENES.hook.from}
        durationInFrames={SCENES.hook.duration}
      >
        <SceneHook messyYardFile={messyYardFile} />
      </Sequence>

      <Sequence
        name="2 · تفكيك الطبقات"
        from={SCENES.layers.from}
        durationInFrames={SCENES.layers.duration}
      >
        <SceneLayers />
      </Sequence>

      <Sequence
        name="3 · الطقس والتقفيل المحكم"
        from={SCENES.weather.from}
        durationInFrames={SCENES.weather.duration}
      >
        <SceneWeather />
      </Sequence>

      <Sequence
        name="4 · اطلب الآن"
        from={SCENES.cta.from}
        durationInFrames={SCENES.cta.duration}
      >
        <SceneCta logoFile={logoFile} />
      </Sequence>

      {/* انتقالات Wipe متمركزة على نقاط القطع 90 و 330 و 510 */}
      {[SCENES.layers.from, SCENES.weather.from, SCENES.cta.from].map((cut) => (
        <Sequence
          key={cut}
          name={`Wipe @${cut}`}
          from={cut - 8}
          durationInFrames={16}
          layout="none"
        >
          <WipeTransition />
        </Sequence>
      ))}

      {/* التعليق الصوتي: استبدل public/audio/voiceover.mp3 بتسجيلك */}
      {voiceoverFile ? (
        <Audio
          name="Voiceover"
          src={staticFile(voiceoverFile)}
          volume={voiceoverVolume}
        />
      ) : null}

      {/* المؤثرات الصوتية: استبدل ملفات public/audio بنفس الأسماء */}
      {SFX.map((cue) => (
        <Sequence
          key={`${cue.file}-${cue.at}`}
          name={`SFX ${cue.name}`}
          from={cue.at}
          durationInFrames={Math.min(45, 600 - cue.at)}
          layout="none"
        >
          <Audio
            src={staticFile(`audio/${cue.file}.mp3`)}
            volume={sfxVolume * cue.gain}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
