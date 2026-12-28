import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../utils/motion';

const STEP_MS = 4_500;

/** Moves to the next item every few seconds, unless paused or the person prefers less motion. */
export const useCarousel = (length: number) => {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused || prefersReducedMotion()) return;
    const timer = setTimeout(() => setIndex((index + 1) % length), STEP_MS);
    return () => clearTimeout(timer);
  }, [index, isPaused, length]);

  return { index: index % length, setIndex, setIsPaused };
};
