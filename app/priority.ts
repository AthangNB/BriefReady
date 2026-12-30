import type { Item } from "./review";
export const factors = ["Scope", "Cost", "Dependencies", "Urgency"] as const;
export const defaults = [35, 25, 25, 15];
export function valid(values: unknown): values is number[] {
  return (
    Array.isArray(values) &&
    values.length === 4 &&
    values.every((v) => Number.isInteger(v) && v >= 0 && v <= 5)
  );
}
// Relative weights are normalised, so any positive total works.
export function score(values: number[], weights = defaults) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (
    !valid(values) ||
    weights.length !== 4 ||
    weights.some((w) => !Number.isFinite(w) || w < 0) ||
    !total
  )
    throw Error("Invalid priority inputs");
  return Math.round(
    (100 * values.reduce((sum, v, i) => sum + v * weights[i], 0)) / (5 * total),
  );
}
function estimate(item: Item) {
  const text = item.text + " " + item.question;
  if (/budget|spend|price|cost cap/i.test(text)) return [4, 5, 4, 5];
  if (
    /scope|page count|pages|first release|payment|conflict|contradict/i.test(
      text,
    )
  )
    return [5, 4, 5, 4];
  if (/deadline|asap|delivery date|timeframe|timeline|milestone/i.test(text))
    return [3, 4, 4, 5];
  if (/content|acceptance|approval|sign.off|supply/i.test(text))
    return [3, 2, 4, 3];
  if (/visual style|colour|color|font|design reference/i.test(text))
    return [2, 1, 2, 1];
  return [3, 2, 2, 2];
}
export function rank(items: Item[], weights = defaults) {
  return items
    .filter((i) => i.status !== "Confirmed" && i.question.trim())
    .map((item) => {
      const values = valid(item.ratings) ? item.ratings : estimate(item);
      const points = score(values, weights);
      return {
        item,
        values,
        points,
        level: points >= 70 ? "High" : points >= 40 ? "Medium" : "Low",
      };
    })
    .sort((a, b) => b.points - a.points);
}
