// Default polygonal curve P — 5 vertices spread across the domain
export const defaultVertices: [number, number][] = [
  [2, 1],
  [4, 3],
  [3, 5],
  [5, 4],
  [6, 6],
];

// Color palette for each halfline / surface (distinct hues)
export const HALFLINE_COLORS = [
  '#e6194b', // red
  '#3cb44b', // green
  '#4363d8', // blue
  '#f58231', // orange
  '#911eb4', // purple
];

export const BOUNDS = {
  xMin: -1,
  xMax: 8,
  yMin: -0.5,
  yMax: 8,
};
