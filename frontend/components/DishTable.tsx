import React from 'react';
import { Dish } from '../data/dishes';
import Confetti from './Confetti';
import DishPicture from './DishPicture';

interface DishTableProps {
  /** Eight plates around the table. */
  ring: Dish[];
  chosen: Dish;
  /** Total angle the table has turned, in degrees. */
  angle: number;
  isSpinning: boolean;
  /** Changes each time a dish is served. */
  serving: number;
  hasConfetti: boolean;
  onChoose: (dishId: string) => void;
}

/** A round table that turns slowly, with the chosen dish in the middle. */
const DishTable: React.FC<DishTableProps> = ({ ring, chosen, angle, isSpinning, serving, hasConfetti, onChoose }) => (
  <div className="table-ring relative w-full max-w-[560px] aspect-square mx-auto">
    <div aria-hidden="true" className="table-top absolute inset-0 rounded-full" />
    <div className="table-spin absolute inset-0" style={{ transform: `rotate(${angle}deg)` }}>
      <div className="table-idle absolute inset-0">
        {ring.map((dish, i) => {
          const direction = (i * 2 * Math.PI) / ring.length - Math.PI / 2;
          return (
            <button
              key={i} type="button" onClick={() => onChoose(dish.id)} disabled={isSpinning}
              aria-label={`Choose ${dish.name}`}
              className="seat absolute w-[19%] h-[19%] -ml-[9.5%] -mt-[9.5%] rounded-full"
              style={{ left: `${50 + Math.cos(direction) * 39.5}%`, top: `${50 + Math.sin(direction) * 39.5}%` }}
            >
              <span className="table-spin block w-full h-full" style={{ transform: `rotate(${-angle}deg)` }}>
                <span className="table-idle table-idle-back block w-full h-full rounded-full shadow-[0_10px_18px_-8px_rgba(60,30,120,.55)]">
                  <DishPicture picture={dish.picture} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
    <div className="absolute left-[27%] top-[27%] w-[46%] h-[46%]">
      <div key={isSpinning ? 'covered' : serving} className={`w-full h-full ${isSpinning ? '' : 'serve'}`}>
        <div className={`${isSpinning ? 'shake' : 'sway'} w-full h-full rounded-full shadow-[0_26px_44px_-18px_rgba(60,30,120,.6)]`}>
          <DishPicture picture={isSpinning ? 'plate' : chosen.picture} />
        </div>
      </div>
      {hasConfetti && <Confetti key={serving} />}
    </div>
  </div>
);

export default DishTable;
