import React from 'react';

const COLORS = ['#6F8BFF', '#9A62FF', '#F255C4', '#FF8446', '#FFC04D'];

const PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = i * 0.349;
  const distance = 90 + (i % 4) * 34;
  return {
    '--x': `${Math.round(Math.cos(angle) * distance)}px`,
    '--y': `${Math.round(Math.sin(angle) * distance)}px`,
    '--turn': `${i * 67}deg`,
    background: COLORS[i % COLORS.length],
  } as React.CSSProperties;
});

/** One burst from the centre of the nearest positioned parent. */
const Confetti = () => (
  <>
    {PIECES.map((style, i) => (
      <span
        key={i} aria-hidden="true" style={style}
        className="confetti absolute left-1/2 top-1/2 w-2 h-[5px] rounded-sm opacity-0 pointer-events-none"
      />
    ))}
  </>
);

export default Confetti;
