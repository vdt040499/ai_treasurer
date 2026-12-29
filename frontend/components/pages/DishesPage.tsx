import React, { useEffect, useMemo, useRef, useState } from 'react';
import { compareLastDate, describeOrders, Dish, getOrderUrl, getPictureUrl } from '../../data/dishes';
import { prefersReducedMotion } from '../../utils/motion';
import { formatDate } from '../../utils/time';
import DishPicture from '../DishPicture';
import DishTable from '../DishTable';

const SEATS = 8;
const SPIN_MS = 2_700;
// Two full turns and one seat
const SPIN_DEGREES = 765;

const SORTS = ['Most ordered', 'Not for a while'];

/** Eight dishes spread over the whole list, so the table mixes favourites and rare ones. */
const pickRing = (choices: Dish[], chosenId: string) => {
  const others = choices.filter(({ id }) => id !== chosenId);
  return Array.from({ length: SEATS }, (_, i) => others[Math.floor((i * others.length) / SEATS)].id);
};

interface DishesPageProps {
  /** Every dish ordered so far, most ordered first. */
  dishes: Dish[];
  /** The same, filled up with known dishes when there are only a few. */
  choices: Dish[];
  /** Dish that was opened from another page. */
  openedId: string | null;
}

const DishesPage: React.FC<DishesPageProps> = ({ dishes, choices, openedId }) => {
  const [chosenId, setChosenId] = useState(openedId ?? choices[0].id);
  const [ringIds, setRingIds] = useState(() => pickRing(choices, chosenId));
  const [angle, setAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isSurprise, setIsSurprise] = useState(false);
  const [serving, setServing] = useState(0);
  const [sort, setSort] = useState(0);
  const spinTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // Ready before the first spin needs it
    new Image().src = getPictureUrl('plate');
    return () => clearTimeout(spinTimer.current);
  }, []);

  const byId = useMemo(() => new Map(choices.map(dish => [dish.id, dish])), [choices]);
  // A refresh can remove a dish, for example when an expense is corrected
  const chosen = byId.get(chosenId) ?? choices[0];
  const ring = ringIds.map((id, i) => byId.get(id) ?? choices[i + 1]);
  const sorted = useMemo(() => (sort === 0 ? dishes : [...dishes].sort(compareLastDate)), [dishes, sort]);

  const serve = (dishId: string, surprise: boolean) => {
    // The previous dish takes the empty seat
    setRingIds(ids => ids.map(id => (id === dishId ? chosen.id : id)));
    setChosenId(dishId);
    setIsSurprise(surprise);
    setServing(count => count + 1);
  };

  const choose = (dishId: string) => {
    if (!isSpinning && dishId !== chosen.id) serve(dishId, false);
  };

  const surprise = () => {
    const winner = ring[Math.floor(Math.random() * ring.length)].id;
    if (prefersReducedMotion()) {
      serve(winner, true);
      return;
    }
    setIsSpinning(true);
    setAngle(angle + SPIN_DEGREES);
    spinTimer.current = setTimeout(() => {
      setIsSpinning(false);
      serve(winner, true);
    }, SPIN_MS);
  };

  const showOnTable = (dishId: string) => {
    choose(dishId);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const titleClass = 'text-[64px] max-[860px]:text-[clamp(38px,11vw,64px)] font-semibold tracking-[-0.045em] leading-[1.12]';

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-12 gap-y-[34px] pt-[30px] pb-[60px]">
        <div className="rise flex-[1_1_420px] min-w-0">
          <p className="mb-2.5 text-[17px] font-semibold text-sub">
            {isSpinning ? 'Picking a dish' : isSurprise ? 'Today we eat' : 'How about'}
          </p>
          <div aria-live="polite">
            {isSpinning ? (
              <div aria-hidden="true" className={`${titleClass} flex items-center gap-3 min-h-[72px]`}>
                {[0, 0.15, 0.3].map(delay => (
                  <span key={delay} className="waiting-dot" style={{ animationDelay: `${delay}s` }} />
                ))}
              </div>
            ) : (
              <h1 key={serving} lang="vi" className={`${titleClass} swap text-balance`}>{chosen.name}</h1>
            )}
          </div>
          <p className={`mt-4 min-h-[51px] text-[17px] text-sub transition-opacity ${isSpinning ? 'opacity-0' : ''}`}>
            {describeOrders(chosen)}
            {chosen.shop && <><br />From <span lang="vi" className="font-semibold text-ink">{chosen.shop}</span></>}
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <button
              type="button" onClick={surprise} disabled={isSpinning}
              className="pill pill-dark h-[52px] px-7 rounded-[26px] text-base"
            >
              {isSpinning ? 'Picking' : isSurprise ? 'Pick again' : 'Surprise me'}
            </button>
            <a
              href={getOrderUrl(chosen)} target="_blank" rel="noopener noreferrer"
              className="pill pill-light grid place-items-center h-[52px] px-7 rounded-[26px] text-base bg-white shadow-[0_0_0_1px_#D6DAEA]"
            >
              {chosen.url ? 'Open on ShopeeFood' : 'Find on ShopeeFood'}
            </a>
          </div>
        </div>
        <div className="rise flex-[1_1_480px] min-w-0 [animation-delay:.1s]">
          <DishTable
            ring={ring} chosen={chosen} angle={angle} isSpinning={isSpinning}
            serving={serving} hasConfetti={isSurprise && !isSpinning} onChoose={choose}
          />
        </div>
      </div>

      {dishes.length > 0 && (
        <section className="pb-[72px]">
          <div className="flex flex-wrap justify-between items-center gap-3.5 mb-[26px]">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em]">
              Everything we ordered
              <span className="ml-2 max-[860px]:block max-[860px]:ml-0 max-[860px]:mt-0.5 text-[15px] font-normal tracking-normal text-sub">
                {dishes.length} {dishes.length === 1 ? 'dish' : 'dishes'}
              </span>
            </h2>
            <div role="group" aria-label="Sort" className="flex gap-2">
              {SORTS.map((label, i) => (
                <button
                  key={label} type="button" aria-pressed={sort === i} onClick={() => setSort(i)}
                  className={`pill transition-colors ${sort === i ? 'bg-ink text-white' : 'bg-mist text-sub'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div key={sort} className="grid items-start grid-cols-[repeat(auto-fill,minmax(165px,1fr))] gap-x-[18px] gap-y-[34px] max-[860px]:grid-cols-[repeat(3,minmax(0,1fr))] max-[860px]:gap-x-2.5 max-[860px]:gap-y-[26px]">
            {sorted.map((dish, i) => (
              <button
                key={dish.id} type="button" aria-pressed={dish.id === chosen.id} onClick={() => showOnTable(dish.id)}
                className="dish rise text-center" style={{ animationDelay: `${Math.min(i, 18) * 0.025}s` }}
              >
                <span className="disc block w-[140px] max-w-full aspect-square mx-auto mb-4 rounded-full">
                  <DishPicture picture={dish.picture} isLazy />
                </span>
                <span lang="vi" className="block text-[15px] font-semibold leading-[1.35] text-balance">{dish.name}</span>
                <span className="block mt-0.5 text-sm text-sub tabular-nums">
                  {dish.count === 1 ? '1 time' : `${dish.count} times`}
                  {dish.lastDate && (
                    <>
                      <span className="max-[480px]:hidden"> · </span>
                      <span className="whitespace-nowrap max-[480px]:block">{formatDate(dish.lastDate)}</span>
                    </>
                  )}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default DishesPage;
