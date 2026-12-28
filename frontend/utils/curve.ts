export type Point = [x: number, y: number];

/**
 * SVG path of a smooth curve through the points. It is monotone between neighbours,
 * so it never rises above or dips below the real figures.
 */
export const smoothPath = (points: Point[]) => {
  const last = points.length - 1;
  let path = `M${points[0].map(value => value.toFixed(1)).join(' ')}`;
  if (last === 0) return path;

  const slopes = points.slice(1).map(([x, y], i) => (y - points[i][1]) / (x - points[i][0]));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === last) return slopes[last - 1];
    const before = slopes[i - 1];
    const after = slopes[i];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });

  for (let i = 0; i < last; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const third = (x1 - x0) / 3;
    path += `C${[x0 + third, y0 + tangents[i] * third, x1 - third, y1 - tangents[i + 1] * third, x1, y1]
      .map(value => value.toFixed(1))
      .join(' ')}`;
  }
  return path;
};
