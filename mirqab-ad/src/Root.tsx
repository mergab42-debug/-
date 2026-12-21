import { Composition } from "remotion";
import { MirqabAd } from "./MirqabAd";

export const RemotionRoot: React.FC = () => {
  return (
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
  );
};
