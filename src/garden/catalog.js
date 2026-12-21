// Was sich in Garten und Wohnung stellen lässt: [Kennung, Name, Breite, Länge in Metern]
export const OUTDOOR = [
  ['beet', 'Beet', 2, 1.2], ['hochbeet', 'Hochbeet', 2, 1], ['baum', 'Baum', 3, 3], ['strauch', 'Strauch', 1.4, 1.4], ['hecke', 'Hecke', 4, .8],
  ['teich', 'Teich', 2.6, 1.8], ['weg', 'Weg', 1, 4], ['terrasse', 'Terrasse', 3, 2.5], ['haus', 'Gartenhaus', 2.5, 2], ['gewaechs', 'Gewächshaus', 2, 3],
  ['bank', 'Bank', 1.6, .7], ['kompost', 'Kompost', 1, 1], ['tonne', 'Regentonne', .7, .7], ['zaun', 'Zaun', 4, .25]
];
export const INDOOR = [
  ['sofa', 'Sofa', 2.1, .9], ['couch', 'Couchtisch', 1, .6], ['tisch', 'Esstisch', 1.4, .9], ['stuhl', 'Stuhl', .45, .45], ['bett', 'Bett', 1.6, 2],
  ['nacht', 'Nachttisch', .45, .4], ['schrank', 'Schrank', 1.6, .6], ['regal', 'Regal', 1, .35], ['zeile', 'Küchenzeile', 2.4, .6], ['herd', 'Herd', .6, .6],
  ['spuele', 'Spüle', .8, .6], ['kuehl', 'Kühlschrank', .6, .65], ['wanne', 'Badewanne', .8, 1.7], ['dusche', 'Dusche', .9, .9], ['wc', 'WC', .4, .65],
  ['becken', 'Waschbecken', .6, .45], ['schreib', 'Schreibtisch', 1.2, .6], ['teppich', 'Teppich', 2, 1.4], ['garderobe', 'Garderobe', 1, .35]
];

const BY_KIND = Object.fromEntries([...OUTDOOR, ...INDOOR].map((entry) => [entry[0], entry]));
export const nameOfKind = (kind) => (BY_KIND[kind] ? BY_KIND[kind][1] : '');
export const sizeOfKind = (kind) => BY_KIND[kind].slice(2);
export const isBedKind = (kind) => kind === 'beet' || kind === 'hochbeet';

const FLAT = ['teich', 'weg', 'terrasse', 'teppich', 'beet', 'hochbeet', 'hecke', 'zaun'];
export const isFlat = (kind) => FLAT.includes(kind); // liegt am Boden, wird unter allem anderen gezeichnet
const UPRIGHT = ['baum', 'strauch', 'bank'];
export const isUpright = (kind) => UPRIGHT.includes(kind); // hat durchsichtige Ränder
