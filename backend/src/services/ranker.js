export const SLOT_WEIGHTS = {
  pages: 5,
  features: 5,
  deadline: 4,
  done: 4,
  content: 3,
  responsibilities: 3,
  budget: 3,
  design: 2,
  other: 1,
};

export function getStatusBonus(status) {
  if (status === 'missing') return 2;
  if (status === 'unclear') return 1;
  return 0;
}

/**
 * Calculates priority score:
 * slot weight + 2 if missing + 1 if unclear.
 */
export function scorePoint(point) {
  const slotWeight = SLOT_WEIGHTS[point?.slot] ?? SLOT_WEIGHTS.other;
  const bonus = getStatusBonus(point?.status);
  return slotWeight + bonus;
}

/**
 * Attaches numeric `score` to every point and sorts highest score first.
 */
export function rankPoints(points) {
  if (!Array.isArray(points)) {
    return [];
  }

  return points
    .map((point) => ({
      ...point,
      score: scorePoint(point),
    }))
    .sort((a, b) => b.score - a.score);
}
