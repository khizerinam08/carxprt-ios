import { MODELS } from "./AddCarList";

/* Every brand in the list, what kind of car each model is and the years it was sold in the US, and the search over them.
   Typed in by hand for the prototype: a real list would come from a car database. */
export const ALL = ["Toyota", "Ford", "Chevrolet", "Honda", "Hyundai", "Nissan", "Kia", "GMC", "Subaru", "Jeep", "Tesla", "Ram", "Mazda", "BMW", "Lexus", "Volkswagen", "Mercedes-Benz", "Buick", "Cadillac", "Audi", "Acura", "Dodge", "Porsche"];
export const modelsOf = (make: string) => (make === "Porsche" ? ["Macan", "Cayenne", "911", "Taycan", "Panamera", "Cayenne Coupe", "718 Cayman", "718 Boxster", "Macan Electric", "Cayman", "Boxster"] : MODELS[make] ?? []);
export const KIND: Record<string, string> = Object.fromEntries(Object.entries({
  "Small SUV": "Macan, CR-V, HR-V, RAV4, Escape, Bronco, X3, Q5, GLC, Tucson, Kona, Sportage, Rogue, XC40, XC60, Forester, Crosstrek, Compass, Renegade, Cherokee, NX, UX, CX-5, CX-30, CX-50, Equinox, Terrain, Tiguan, Taos, Encore GX, Envista, Envision, XT4, XT5, RDX, ADX, Hornet",
  SUV: "Cayenne, Cayenne Coupe, Highlander, Pilot, Explorer, X5, Q7, GLE, Santa Fe, Sorento, Telluride, Pathfinder, XC90, Ascent, Wrangler, Wagoneer, RX, GX, CX-90, Tahoe, Traverse, Acadia, Yukon, Atlas, Enclave, Escalade, MDX, Durango",
  "Electric SUV": "Macan Electric, Model Y, Model X, iX, Q4 e-tron, Ioniq 5, EV6, Ariya, EX30, ID.4, Lyriq, ZDX, Bolt EUV", Electric: "Taycan, Model 3, Model S, Roadster, i4, e-tron GT, EQE", "Electric truck": "Cybertruck, Hummer EV",
  Sedan: "Panamera, Camry, Corolla, Civic, Accord, 3 Series, 5 Series, A4, A6, C-Class, E-Class, S-Class, Elantra, Sonata, Forte, K5, Altima, Sentra, S60, S90, WRX, ES, IS, Mazda3, Malibu, Jetta, CT4, CT5, TLX, Charger", "Sports car": "911, Mustang, Challenger", Coupe: "718 Cayman", Convertible: "718 Boxster, MX-5",
  Hatchback: "Impreza, Golf GTI, Integra", Hybrid: "Prius", Wagon: "Outback", Minivan: "Odyssey", Van: "ProMaster", Truck: "Tacoma, F-150, Maverick, Frontier, Gladiator, Silverado, Sierra, Canyon, 1500, 2500, 3500", "Before 2017": "Cayman, Boxster",
}).flatMap(([kind, l]) => l.split(", ").map((m) => [m, kind])));

const NOW = 2026;
// first year, or first-last; + where it came back later. 1981 is as far back as today's 17-character VINs go
export const SOLD: Record<string, string> = Object.fromEntries(`Macan 2015, Cayenne 2003, 911 1981, Taycan 2020, Panamera 2010, Cayenne Coupe 2020, 718 Cayman 2017-2025, 718 Boxster 2017-2025, Macan Electric 2024, Cayman 2006-2016, Boxster 1997-2016,
Model 3 2017, Model Y 2020, Model S 2012, Model X 2016, Cybertruck 2024, Roadster 2008-2011, Highlander 2001, Camry 1983, RAV4 1996, Corolla 1981, Prius 2001, Tacoma 1995,
Civic 1981, Accord 1981, CR-V 1997, HR-V 2016, Pilot 2003, Odyssey 1995, F-150 1981, Mustang 1981, Explorer 1991, Escape 2001, Bronco 1981-1996+2021, Maverick 2022,
3 Series 1981, 5 Series 1981, X3 2004, X5 2000, i4 2022, iX 2022, A4 1996-2025, A6 1995, Q5 2009, Q7 2007, Q4 e-tron 2022, e-tron GT 2022,
C-Class 1994, E-Class 1994, S-Class 1981, GLC 2016, GLE 2016, EQE 2023, Elantra 1992, Sonata 1989, Tucson 2005, Santa Fe 2001, Kona 2018, Ioniq 5 2022,
Forte 2010-2024, K5 2021, Sportage 1995-2002+2005, Sorento 2003, Telluride 2020, EV6 2022, Altima 1993, Sentra 1982, Rogue 2008, Pathfinder 1987, Frontier 1998, Ariya 2023-2025,
S60 2001, S90 2017, XC40 2019, XC60 2010, XC90 2003, EX30 2025, Outback 1995, Forester 1998, Crosstrek 2013, Impreza 1993, Ascent 2019, WRX 2002,
Wrangler 1987, Cherokee 1984-2001+2014-2023+2026, Compass 2007, Gladiator 2020, Renegade 2015-2023, Wagoneer 2022, RX 1999, NX 2015, ES 1990, IS 2001, GX 2003, UX 2019,
Mazda3 2004, CX-5 2013, CX-30 2020, CX-50 2023, CX-90 2024, MX-5 1990, Silverado 1999, Equinox 2005, Malibu 1997-2025, Tahoe 1995, Traverse 2009, Bolt EUV 2022-2023,
Sierra 1988, Terrain 2010, Acadia 2007, Yukon 1992, Canyon 2004-2012+2015, Hummer EV 2022, 1500 2011, 2500 2011, 3500 2011, ProMaster 2014,
Jetta 1981, Golf GTI 1983, Tiguan 2009, Atlas 2018, Taos 2022, ID.4 2021-2025, Encore GX 2020, Envista 2024, Envision 2016, Enclave 2008,
CT4 2020, CT5 2020, XT4 2019-2025, XT5 2017, Escalade 1999, Lyriq 2023, Integra 1986-2001+2023, TLX 2015-2025, RDX 2007, MDX 2001, ADX 2025, ZDX 2010-2013+2024,
Charger 1981-1987+2006, Challenger 2008-2023, Durango 1998-2009+2011, Hornet 2023-2025`.split(/,\s*/).map((x) => { const i = x.lastIndexOf(" "); return [x.slice(0, i), x.slice(i + 1)]; }));
const spans = (model: string) => (SOLD[model] ?? "2010").split("+").map((x) => { const [a, b] = x.split("-").map(Number); return [a, b ?? NOW]; });
export const yearsOf = (model: string) => spans(model).flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)).sort((a, b) => b - a).map(String); // newest first
export const menuYears = (make: string) => [...new Set(modelsOf(make).flatMap(yearsOf))].sort().reverse(); // before a model is picked
export const soldIn = (model: string) => spans(model).map(([a, b]) => (a === b ? `${a}` : `${a} to ${b}`)).join(", ");

// the Taycan's badges, and the first year each one came
const TRIMS: [string, string, number][] = [["Taycan", "Sedan", 2021], ["4", "Sedan", 2025], ["4S", "Sedan", 2020], ["GTS", "Sedan", 2022], ["Turbo", "Sedan", 2020], ["Turbo S", "Sedan", 2020], ["Turbo GT", "Sedan", 2025], ["4", "Cross Turismo", 2021], ["4S", "Cross Turismo", 2021], ["Turbo", "Cross Turismo", 2021], ["Turbo S", "Cross Turismo", 2021], ["GTS", "Sport Turismo", 2022]];
export const trimOf = (t: string, body: string) => (body === "Sedan" ? (t === "Taycan" ? "Base" : t) : `${t} ${body}`);
export const badge = (trim: string) => trim.replace(/ (Cross|Sport) Turismo$/, ""); // where the whole name won’t fit
export const trimsIn = (year: string) => TRIMS.filter((t) => t[2] <= Number(year));

export const trimFits = (trim: string | null, year: string) => !trim || trimsIn(year).some(([t, body]) => trimOf(t, body) === trim); // was this one made that year?

export type Hit = { make: string; model: string; trim: string; year: string };
/* What you typed, with the year anywhere in it. With a year you get the cars of that year; without one, or with a year
   the car wasn't sold in (`off`), you get the models, and pick the year next. */
export function search(q: string, make?: string, model?: string, was?: string) {
  const all = q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const typed = all.find((w) => /^(19|20)\d\d$/.test(w)), year = typed ?? was;
  // half a year is still being typed: it mustn't empty the list
  const words = all.filter((w) => w !== typed && !/^(19|20)\d?$/.test(w) && !(all.length > 1 && /^[12]$/.test(w)));
  const fits = (name: string) => { const n = name.toLowerCase(), parts = n.split(/[\s-]/); return words.every((w) => parts.some((x) => x.startsWith(w)) || n.split(" ").some((x) => x.startsWith(w))); };
  const badges = (m: string, y?: string) => (m === "Taycan" ? (y ? trimsIn(y) : TRIMS).map(([t, body]) => trimOf(t, body)) : [""]);
  const hits = words.length || make ? (make ? [make] : ALL).flatMap((mk) => (model ? [model] : modelsOf(mk)).filter((m) => badges(m).some((t) => fits(`${mk} ${m} ${t}`))).map((m) => ({ make: mk, model: m }))) : [];
  const cars: Hit[] = year ? hits.filter((h) => yearsOf(h.model).includes(year)).flatMap((h) => badges(h.model, year).filter((t) => fits(`${h.make} ${h.model} ${t}`)).map((trim) => ({ ...h, trim, year }))) : [];
  return { typed, words, brands: !make && words.length ? ALL.filter(fits) : !make && !typed ? ALL : [], cars: cars.slice(0, 16), models: cars.length ? [] : hits.slice(0, 12), off: !!typed && !cars.length && hits.length > 0 };
}
