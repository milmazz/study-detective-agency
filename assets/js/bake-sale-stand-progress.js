/*
  Biscuit's Bake Sale Stand: what she has earned and owns, kept between visits.
  Pure functions over a plain save object; the engine reads and writes it to
  localStorage under one key. Every function returns a new save and leaves the
  old one alone. Money is in whole cents.

  save = {
    v: 1,
    tips,            // cents in the tip jar, never below 0
    owned: [id],     // shop items bought (the chef hat is free and not listed)
    worn: { slot: id },
    days,            // sale days finished
    missed: [job],   // job types missed, oldest first (see planDay)
    owed: [job],     // job types the last day never got to (see planDay and comeback)
    receipts: [],    // the last few days, newest first
    today,           // the day in progress, or null; today.gift = { at, id, opened } or null (see rollGift)
    muted,           // the Sound button
    lastGiftDay,     // the day number of the last gift day, -1 before the first
  }
*/
import TUNING from './bake-sale-stand-tuning.js';
import { JOB_IDS, int, pick } from './bake-sale-stand-problems.js';

export const SLOTS = {
  outfit: ['hat', 'neckwear', 'glasses', 'apron'],
  stall: ['awning', 'bunting', 'lights', 'tablecloth', 'sign'],
};

const item = (id, shelf, slot, name, gift = false) => ({ id, shelf, slot, name, price: gift ? 0 : TUNING.prices[id] || 0, gift, free: !gift && !TUNING.prices[id] });

export const CATALOG = [
  item('chef-hat', 'outfit', 'hat', 'Chef’s hat'),
  item('beret', 'outfit', 'hat', 'Strawberry beret'),
  item('bowtie', 'outfit', 'neckwear', 'Polka-dot bow tie'),
  item('stars', 'outfit', 'glasses', 'Star sunglasses'),
  item('rainbow-apron', 'outfit', 'apron', 'Rainbow apron'),
  item('hearts', 'stall', 'bunting', 'Heart bunting'),
  item('twinkle', 'stall', 'lights', 'Twinkle lights'),
  item('mint-awning', 'stall', 'awning', 'Mint striped awning'),
  item('glitter-sign', 'stall', 'sign', 'Glitter sign'),
  item('cupcake-hat', 'outfit', 'hat', 'Cupcake hat'),
  item('scarf', 'outfit', 'neckwear', 'Striped scarf'),
  item('round-specs', 'outfit', 'glasses', 'Round specs'),
  item('cherry-apron', 'outfit', 'apron', 'Cherry apron'),
  item('gingham-cloth', 'stall', 'tablecloth', 'Gingham tablecloth'),
  item('flag-bunting', 'stall', 'bunting', 'Rainbow flag bunting'),
  item('lanterns', 'stall', 'lights', 'Paper lanterns'),
  item('lemon-awning', 'stall', 'awning', 'Lemon striped awning'),
  // Gifts: only a mystery customer's gift box has these.
  item('crown', 'outfit', 'hat', 'Golden crown', true),
  item('medal', 'outfit', 'neckwear', 'Best Helper medal', true),
  item('sparkle-cloth', 'stall', 'tablecloth', 'Sparkle tablecloth', true),
  item('balloons', 'stall', 'bunting', 'Balloon garland', true),
];

export const GIFTS = CATALOG.filter((c) => c.gift).map((c) => c.id);

const byId = (id) => CATALOG.find((c) => c.id === id);
const HOWS = ['first', 'second', 'shown'];

export const newSave = () => ({
  v: 1, tips: 0, owned: [], worn: { hat: 'chef-hat' }, days: 0, missed: [], owed: [], receipts: [], today: null, muted: false, lastGiftDay: -1,
});

export const tipFor = (how) => (HOWS.includes(how) ? TUNING.tips[how] : 0);

/** Buy one item: the tips pay for it and a register tape shows the sum. `{ need }` says how much is missing (or that it can't be bought). */
export function buy(save, id){
  const it = byId(id);
  if (!it || it.gift) return { need: -1, reason: 'unknown' };   // a gift is never for sale
  if (!it.price || save.owned.includes(id)) return { need: 0, reason: 'owned' };
  if (save.tips < it.price) return { need: it.price - save.tips, reason: 'short' };
  const after = save.tips - it.price;
  return { save: { ...save, tips: after, owned: [...save.owned, id] }, tape: { before: save.tips, price: it.price, after } };
}

/** Put on (or hang up) an item she has. One per slot. */
export function wear(save, id){
  const it = byId(id);
  if (!it || (!it.free && !save.owned.includes(id))) return save;
  return { ...save, worn: { ...save.worn, [it.slot]: id } };
}

/**
 * Does today have a mystery customer? Rolled once, when the day opens:
 * { at, id } (a customer from the 2nd to the 7th, and a gift she hasn't got)
 * or null. Never the day after a gift day, never once all four are hers.
 */
export function rollGift(save, r = Math.random){
  const left = GIFTS.filter((id) => !save.owned.includes(id));
  if (save.lastGiftDay === save.days || !left.length || r() >= TUNING.gift.chance) return null;
  return { at: int(r, 1, TUNING.customersPerDay - 2), id: pick(left, r) };
}

/** A mystery customer's gift: hers at once, free, and only one of each. */
export function takeGift(save, id){
  if (!GIFTS.includes(id) || save.owned.includes(id)) return save;
  return { ...save, owned: [...save.owned, id] };
}

export function takeOff(save, slot){
  const worn = { ...save.worn };
  delete worn[slot];
  return { ...save, worn };
}

/** The day is done: the thank-you bonus, the receipt on top, the day in progress cleared. Jobs no customer brought today are owed tomorrow. */
export function finishDay(save, receipt){
  const bonus = TUNING.dayBonus;
  return {
    ...save,
    tips: save.tips + bonus,
    days: save.days + 1,
    owed: JOB_IDS.filter((j) => !receipt.rows.some((r) => r.job === j)),
    lastGiftDay: save.today && save.today.gift ? save.days + 1 : save.lastGiftDay,
    receipts: [{ ...receipt, bonus }, ...save.receipts].slice(0, TUNING.receiptsKept),
    today: null,
  };
}

/* ---------- reading a save safely ---------- */

const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const cents = (x) => (Number.isInteger(x) && x >= 0 ? x : 0);

/* A gift box still closed holds something she doesn't own yet: one that would hold an owned item is dropped, so no box opens on nothing. */
const readGift = (g, owned) => (isObj(g) && Number.isInteger(g.at) && g.at >= 0 && g.at < TUNING.customersPerDay && GIFTS.includes(g.id)
  && (g.opened === true || !owned.includes(g.id))
  ? { at: g.at, id: g.id, opened: g.opened === true } : null);
function readToday(t, owned){
  if (!isObj(t) || !Array.isArray(t.plan) || t.plan.length !== TUNING.customersPerDay || !Array.isArray(t.log)) return null;
  if (!t.plan.every((s) => isObj(s) && JOB_IDS.includes(s.job))) return null;
  if (t.log.length > t.plan.length || !t.log.every((l) => isObj(l) && JOB_IDS.includes(l.job) && HOWS.includes(l.how))) return null;
  return { ...t, tips: cents(t.tips), sold: cents(t.sold), ...('gift' in t ? { gift: readGift(t.gift, owned) } : {}) };
}

/* A kept receipt, newest first: only rows the page can draw, and a day number it can print. */
const readRow = (r) => (isObj(r) && JOB_IDS.includes(r.job) && HOWS.includes(r.how) ? { ...r, who: typeof r.who === 'string' ? r.who : 'A customer' } : null);
const readReceipt = ({ gift, ...x }, day) => ({ ...x, day: Number.isInteger(x.day) && x.day >= 1 ? x.day : Math.max(1, day), rows: x.rows.map(readRow).filter(Boolean), tips: cents(x.tips), bonus: cents(x.bonus), ...(GIFTS.includes(gift) ? { gift } : {}) });

/** Never throws: anything it can't read falls back to a fresh start for that part. */
export function loadSave(raw){
  let s;
  try { s = JSON.parse(raw); } catch { s = null; }
  if (!isObj(s)) return newSave();
  const owned = Array.isArray(s.owned) ? [...new Set(s.owned.filter((id) => byId(id) && !byId(id).free))] : [];
  const worn = {};
  if (isObj(s.worn)) {
    for (const [slot, id] of Object.entries(s.worn)) {
      const it = byId(id);
      if (it && it.slot === slot && (it.free || owned.includes(id))) worn[slot] = id;
    }
  } else worn.hat = 'chef-hat';
  return {
    v: 1,
    tips: cents(s.tips),
    owned,
    worn,
    days: cents(s.days),
    missed: Array.isArray(s.missed) ? [...new Set(s.missed.filter((j) => JOB_IDS.includes(j)))] : [],
    owed: Array.isArray(s.owed) ? [...new Set(s.owed.filter((j) => JOB_IDS.includes(j)))] : [],
    receipts: Array.isArray(s.receipts) ? s.receipts.filter((x) => isObj(x) && Array.isArray(x.rows)).slice(0, TUNING.receiptsKept).map((x, k) => readReceipt(x, cents(s.days) - k)) : [],
    today: readToday(s.today, owned),
    muted: s.muted === true,
    lastGiftDay: Number.isInteger(s.lastGiftDay) && s.lastGiftDay >= -1 ? s.lastGiftDay : -1,
  };
}
