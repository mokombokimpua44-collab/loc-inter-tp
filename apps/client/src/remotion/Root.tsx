import React from "react";
import { Composition } from "remotion";
import {
  BRAND_LOOP_META,
  LocintertpBrandLoop,
} from "./compositions/locintertp-brand-loop";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id={BRAND_LOOP_META.id}
        component={LocintertpBrandLoop}
        durationInFrames={BRAND_LOOP_META.durationInFrames}
        fps={BRAND_LOOP_META.fps}
        width={BRAND_LOOP_META.width}
        height={BRAND_LOOP_META.height}
      />
    </>
  );
};
