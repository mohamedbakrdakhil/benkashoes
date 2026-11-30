/* Les offres s’appliquent à un panier entier de trois paires aux prix de campagne. */
const PRIX_TRIOS_BLACK_FRIDAY = {opus:699, as:799, oslo:799, mixte:749, 'oslo-as':799, 'oslo-mixte':749};
const COMPOSITIONS_BLACK_FRIDAY = [
  {pack:'opus',       opus:3, as:0, oslo:0},
  {pack:'as',         opus:0, as:3, oslo:0},
  {pack:'oslo',       opus:0, as:0, oslo:3},
  {pack:'mixte',      opus:1, as:2, oslo:0},
  {pack:'mixte',      opus:2, as:1, oslo:0},
  {pack:'oslo-as',    opus:0, as:2, oslo:1},
  {pack:'oslo-mixte', opus:1, as:1, oslo:1}
];

function prixBlackFriday(items, active = true) {
  const unitPrices = {opus:279, as:299, oslo:299};
  const counts = {opus:0, as:0, oslo:0};
  let quantity = 0;
  let gross = 0;
  let allEligible = true;
  for (const item of items) {
    quantity += item.q;
    gross += item.unit * item.q;
    if (Number.isInteger(item.q) && item.q > 0 && Object.prototype.hasOwnProperty.call(unitPrices, item.id) && unitPrices[item.id] === item.unit) {
      counts[item.id] += item.q;
    } else {
      allEligible = false;
    }
  }
  const {opus:opusCount, as:asCount, oslo:osloCount} = counts;
  const count = opusCount + asCount + osloCount;
  const offer = active && allEligible && quantity === 3 && COMPOSITIONS_BLACK_FRIDAY.find(
    trio => trio.opus === opusCount && trio.as === asCount && trio.oslo === osloCount
  );
  const pack = offer ? offer.pack : null;
  const packs = pack ? 1 : 0;
  const sub = pack ? PRIX_TRIOS_BLACK_FRIDAY[pack] : gross;
  let net = items.map(item => ({...item}));
  if (packs) {
    // Une ligne de trois AS peut devenir 2 × 266 + 1 × 267 : ni arrondi
    // perdu, ni paire ajoutée. Les références de stock restent identiques.
    const pairs = [];
    items.forEach((item, row) => {
      for (let n = 0; n < item.q; n++) pairs.push({row, unit:Math.floor(sub * item.unit / gross), remainder:(sub * item.unit) % gross});
    });
    const rest = sub - pairs.reduce((n, i) => n + i.unit, 0);
    [...pairs].sort((a, b) => b.remainder - a.remainder).slice(0, rest).forEach(i => i.unit++);
    net = [];
    items.forEach((item, row) => {
      const grouped = new Map();
      pairs.filter(i => i.row === row).forEach(i => grouped.set(i.unit, (grouped.get(i.unit) || 0) + 1));
      grouped.forEach((q, unit) => net.push({...item, q, unit}));
    });
  }
  return {items:net, count, quantity, opusCount, asCount, osloCount, packs, pack, gross, sub, discount:gross - sub};
}
if (typeof module !== 'undefined' && module.exports) module.exports = {prixBlackFriday};
