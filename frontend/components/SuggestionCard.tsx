import React, { memo } from 'react';
import { describeOrders, Suggestion } from '../data/dishes';
import { useCarousel } from '../hooks/useCarousel';
import DishPicture from './DishPicture';

// Offset, size and opacity of each plate by its distance from the front one
const PLACES: Record<number, { x: number; scale: number; opacity: number }> = {
  [-1]: { x: -152, scale: 0.5, opacity: 1 },
  0: { x: 0, scale: 1, opacity: 1 },
  1: { x: 152, scale: 0.5, opacity: 1 },
};

interface SuggestionCardProps {
  suggestions: Suggestion[];
  onOpen: (dishId: string) => void;
}

const SuggestionCard: React.FC<SuggestionCardProps> = ({ suggestions, onOpen }) => {
  const count = suggestions.length;
  const { index, setIndex, setIsPaused } = useCarousel(count);
  const { dish, reason } = suggestions[index];

  return (
    <section
      onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)} onBlur={() => setIsPaused(false)}
      className="eat-card flex-[1_1_440px] min-w-0 relative overflow-hidden flex flex-col p-[26px] rounded-[22px]"
    >
      <h2 className="text-[22px] font-semibold tracking-[-0.02em]">What should we eat today?</h2>
      <div className="flex-1 relative min-h-[244px]">
        {suggestions.map((suggestion, i) => {
          // -2 .. count - 3, so plates enter from the right and leave to the left
          const distance = ((i - index + count + 2) % count) - 2;
          const place = PLACES[distance];
          const { x, scale, opacity } = place ?? { x: distance < 0 ? -230 : 230, scale: 0.25, opacity: 0 };
          const isFront = distance === 0;
          return (
            <button
              key={suggestion.dish.id} type="button" tabIndex={place ? 0 : -1}
              onClick={() => (isFront ? onOpen(suggestion.dish.id) : setIndex(i))}
              aria-label={`${isFront ? 'Open' : 'Show'} ${suggestion.dish.name}`}
              className={`orbit absolute left-1/2 top-1/2 w-[212px] h-[212px] -ml-[106px] -mt-[106px] rounded-full shadow-[0_22px_34px_-16px_rgba(70,30,110,.55)] ${isFront ? 'z-[2]' : 'z-[1]'} ${place ? '' : 'invisible'}`}
              style={{ transform: `translateX(${x}px) scale(${scale}) rotate(${distance * 38}deg)`, opacity }}
            >
              <DishPicture picture={suggestion.dish.picture} />
            </button>
          );
        })}
      </div>
      <div className="flex justify-between items-end gap-3.5">
        <div key={dish.id} className="swap min-w-0 leading-[1.4]">
          <div className="text-sm font-semibold text-[#6A2BC4]">{reason}</div>
          <div lang="vi" className="text-xl font-semibold tracking-[-0.01em]">{dish.name}</div>
          <div className="text-sm text-[#4A4468]">{describeOrders(dish)}</div>
        </div>
        <button
          type="button" onClick={() => setIndex((index + 1) % count)}
          className="pill pill-light flex-none bg-white shadow-[0_6px_16px_-6px_rgba(80,40,140,.35)]"
        >
          Next dish
        </button>
      </div>
    </section>
  );
};

export default memo(SuggestionCard);
