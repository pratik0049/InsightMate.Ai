import React from 'react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

// Simple wrapper to play .lottie or JSON animations. Accepts src (url or imported), loop, autoplay, style
const LottieWrapper = ({ src, autoplay = true, loop = true, style = {}, onEvent }) => {
  return (
    <DotLottieReact
      src={src}
      autoplay={autoplay}
      loop={loop}
      style={style}
      onEvent={onEvent}
    />
  );
};

export default LottieWrapper;
