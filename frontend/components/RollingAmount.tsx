import React from 'react';
import { formatCurrency } from '../utils/currency';

const DIGITS = Array.from({ length: 10 }, (_, digit) => digit);

/** An amount whose digits roll into place like a counter whenever it changes. */
const RollingAmount: React.FC<{ value: number }> = ({ value }) => {
  const text = formatCurrency(value);
  const characters = text.slice(0, -1).split('');

  return (
    <span role="img" aria-label={text} className="inline-flex leading-[1.2] tabular-nums">
      {characters.map((character, i) => {
        // Counted from the right, so each place keeps its reel when a digit is added
        const key = characters.length - i;
        if (character < '0' || character > '9') return <span key={key}>{character}</span>;
        return (
          <span key={key} className="block h-[1.2em] mx-[-0.026em] tracking-normal overflow-hidden">
            <span
              className="reel block"
              style={{ transform: `translateY(-${Number(character) * 10}%)`, transitionDelay: `${i * 0.05}s` }}
            >
              {DIGITS.map(digit => <span key={digit} className="block h-[1.2em]">{digit}</span>)}
            </span>
          </span>
        );
      })}
      <span className="font-medium text-brand">đ</span>
    </span>
  );
};

export default RollingAmount;
