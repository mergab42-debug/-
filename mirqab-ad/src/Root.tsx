import { Composition } from "remotion";
import { MirqabAd } from "./MirqabAd";
import {
  EXPLODED_FPS,
  MirqabExplodedAd,
  TOTAL_DURATION_IN_FRAMES,
} from "./MirqabExplodedAd";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MirqabExplodedAd"
        component={MirqabExplodedAd}
        durationInFrames={TOTAL_DURATION_IN_FRAMES}
        fps={EXPLODED_FPS}
        width={1080}
        height={1920}
      />
      <Composition
        id="MirqabAd"
        component={MirqabAd}
        durationInFrames={600}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{
          voiceoverFile: "audio/voiceover.mp3",
          voiceoverVolume: 1,
          sfxVolume: 0.55,
          logoFile: "images/logo.png",
          messyYardFile: null,
        }}
      />
    </>
  );
};
