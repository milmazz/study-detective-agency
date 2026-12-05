/*
  Everything Biscuit's Bake Sale Stand (games/math/bake-sale-stand.html) hands
  its engine: the jobs and the day planner, the shop and the save, and the
  tuning numbers. One object, so the page's script is a single
  BakeSaleStand.start(BAKE_SALE_STAND) call. Importing it has no side effects.
*/
import TUNING from './bake-sale-stand-tuning.js';
import {
  JOBS, JOB_IDS, SKILLS, NAMES, PIECES, PIECE_NAME, pieceWords, money, dec, readCents, gradeChange, gradeOrder,
  planDay, comeback, noteJob, levelFor, makeProblem, makeMenu, rng,
} from './bake-sale-stand-problems.js';
import { CATALOG, SLOTS, GIFTS, newSave, loadSave, tipFor, buy, wear, takeOff, finishDay, rollGift, takeGift } from './bake-sale-stand-progress.js';

const BAKE_SALE_STAND = {
  key: 'bake-sale-stand-v1',
  TUNING,
  JOBS, JOB_IDS, SKILLS, NAMES, PIECES, PIECE_NAME, pieceWords, money, dec, readCents, gradeChange, gradeOrder,
  planDay, comeback, noteJob, levelFor, makeProblem, makeMenu, rng,
  CATALOG, SLOTS, GIFTS, newSave, loadSave, tipFor, buy, wear, takeOff, finishDay, rollGift, takeGift,
};

export default BAKE_SALE_STAND;
