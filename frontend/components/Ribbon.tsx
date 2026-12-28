import React, { memo } from 'react';
import { View } from '../hooks/useView';

type Point = [x: number, y: number];

interface Silk {
  id: string;
  strands: number;
  /** The two edges, each as: start, two control points, middle, one control point, end. */
  from: Point[];
  to: Point[];
  width: number;
  /** The colours run from y = -40 to this. */
  bottom: number;
  /** Colours across the ribbon at its top, middle and bottom. */
  top: string[];
  middle: string[];
  low: string[];
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5]
    .map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0'))
    .join('')}`;

const colorAt = (colors: string[], t: number) => {
  const position = t * (colors.length - 1);
  const index = Math.min(colors.length - 2, Math.floor(position));
  return mix(colors[index], colors[index + 1], position - index);
};

/** A silk ribbon: many overlapping strands between two edges, each with its own colour run. */
const buildStrands = ({ id, strands, from, to, top, middle, low }: Silk) =>
  Array.from({ length: strands }, (_, i) => {
    const t = i / (strands - 1);
    const p = from.map(([x, y], k): Point => [lerp(x, to[k][0], t), lerp(y, to[k][1], t)]);
    // Light and dark strands take turns, which reads as folds
    const fold = 0.5 + 0.5 * Math.sin(t * 9.5 + 0.6);
    const shade = (color: string) =>
      fold > 0.5 ? mix(color, '#ffffff', (fold - 0.5) * 0.42) : mix(color, '#5a2bd8', (0.5 - fold) * 0.22);
    const at = ([x, y]: Point) => `${x.toFixed(0)} ${y.toFixed(0)}`;

    return {
      id: `${id}${i}`,
      colors: [top, middle, low].map(colors => shade(colorAt(colors, t))),
      // Runs 700px past both ends, so a cut edge never shows when the ribbon turns
      path: `M${at([p[0][0], p[0][1] - 700])}L${at(p[0])}C${at(p[1])} ${at(p[2])} ${at(p[3])}S${at(p[4])} ${at(p[5])}l-80 700`,
    };
  });

const FRONT: Silk = {
  id: 'silk-front', strands: 54, width: 15, bottom: 700,
  from: [[560, -60], [700, 110], [860, 210], [1010, 330], [1130, 520], [1060, 800]],
  to: [[1130, -60], [1160, 60], [1230, 170], [1290, 300], [1340, 560], [1210, 800]],
  top: ['#9CC4FF', '#7F9BFF', '#A77BFF', '#F58AE0'],
  middle: ['#6E7BFF', '#A565FF', '#F25CC8', '#FF7D8A'],
  low: ['#8A5BFF', '#F04FC0', '#FF7A59', '#FFB057'],
};

const BACK: Silk = {
  id: 'silk-back', strands: 76, width: 24, bottom: 620,
  from: [[1120, -60], [1190, 60], [1290, 160], [1360, 260], [1600, 500], [2700, 560]],
  to: [[2400, -60], [2380, 40], [2360, 120], [2380, 200], [2480, 260], [2900, 300]],
  top: ['#FF9AD5', '#FF9F7A', '#FFC46B', '#FFD98F', '#FFB59A'],
  middle: ['#FF6FB5', '#FF8A4C', '#FFC04D', '#FFCF7A', '#FF9F8A'],
  low: ['#FF5F8F', '#FF8E3C', '#FFD36B', '#FFC46B', '#FF8E7A'],
};

const Layer: React.FC<{ silk: Silk; side: 'front' | 'back' }> = ({ silk, side }) => {
  const strands = buildStrands(silk);
  return (
    <div className={`silk-turn silk-turn-${side}`}>
      <svg className={`silk-${side} block overflow-visible`} viewBox="0 0 1440 780" width="1440" height="780">
        <defs>
          {strands.map(({ id, colors }) => (
            <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2={silk.bottom}>
              {colors.map((color, i) => <stop key={i} offset={i / 2} stopColor={color} />)}
            </linearGradient>
          ))}
        </defs>
        <g fill="none" strokeWidth={silk.width}>
          {strands.map(({ id, path }) => <path key={id} d={path} stroke={`url(#${id})`} />)}
        </g>
      </svg>
    </div>
  );
};

const Strands = memo(() => (
  <>
    <Layer silk={BACK} side="back" />
    <Layer silk={FRONT} side="front" />
  </>
));

const POSITION: Record<View, string> = {
  overview: '',
  members: 'silk-swept',
  transactions: 'silk-swept',
  dishes: 'silk-deep',
};

/** The coloured ribbon behind the page. It swings to a new position on each view. */
const Ribbon: React.FC<{ view: View }> = ({ view }) => (
  <div aria-hidden="true" className={`silk ${POSITION[view]}`}>
    <Strands />
  </div>
);

export default Ribbon;
