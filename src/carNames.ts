/* What each car is called across the app: the shortest name that still tells your cars apart.
   A name you typed wins. Otherwise it's the model (with the make when the model is only a number), and when you have
   two of the same model, what sets this one apart: its trim, else its year, else its color. */
export type Named = { id: number; own?: string; make: string; model: string; trim: string; year: string; color: string };

const base = (c: Named) => (/^\d+$/.test(c.model) ? `${c.make} ${c.model}` : c.model);
const trimWords = (c: Named) => (c.trim === c.model || /^(base|not sure)$/i.test(c.trim) ? [] : c.trim.split(/\s+/).filter(Boolean));

export function carName(c: Named, cars: Named[]): string {
  if (c.own) return c.own;
  const b = base(c);
  // a car you named yourself is already told apart, unless you gave it this very name
  const same = cars.filter((o) => o.id !== c.id && base(o) === b && (!o.own || o.own.toLowerCase() === b.toLowerCase()));
  if (!same.length) return b;
  const mine = trimWords(c), key = mine.join(" ");
  const twins = same.filter((o) => trimWords(o).join(" ") === key);
  if (!twins.length) {
    // as few words as it takes, from the start: Turbo RS next to Sport is "Turbo", Turbo S next to Turbo is "Turbo S"
    const n = mine.findIndex((_, i) => same.every((o) => trimWords(o).slice(0, i + 1).join(" ") !== mine.slice(0, i + 1).join(" ")));
    return [b, ...(n < 0 ? mine : mine.slice(0, n + 1))].join(" ");
  }
  const sameYear = twins.filter((o) => o.year === c.year);
  const what = sameYear.length && c.color && sameYear.every((o) => o.color !== c.color) ? c.color : c.year;
  return `${b} ${what}`.trim();
}
