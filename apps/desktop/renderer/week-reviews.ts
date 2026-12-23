import type { WeekReview } from './week-reviews/define.js';
import { WEEK_01_REVIEW } from './week-reviews/week-01.js';
import { WEEK_02_REVIEW } from './week-reviews/week-02.js';
import { WEEK_03_REVIEW } from './week-reviews/week-03.js';
import { WEEK_04_REVIEW } from './week-reviews/week-04.js';
import { WEEK_05_REVIEW } from './week-reviews/week-05.js';
import { WEEK_06_REVIEW } from './week-reviews/week-06.js';
import { WEEK_07_REVIEW } from './week-reviews/week-07.js';
import { WEEK_08_REVIEW } from './week-reviews/week-08.js';
import { WEEK_09_REVIEW } from './week-reviews/week-09.js';
import { WEEK_10_REVIEW } from './week-reviews/week-10.js';
import { WEEK_11_REVIEW } from './week-reviews/week-11.js';
import { WEEK_12_REVIEW } from './week-reviews/week-12.js';
import { WEEK_13_REVIEW } from './week-reviews/week-13.js';
import { WEEK_14_REVIEW } from './week-reviews/week-14.js';
import { WEEK_15_REVIEW } from './week-reviews/week-15.js';
import { WEEK_16_REVIEW } from './week-reviews/week-16.js';
import { WEEK_17_REVIEW } from './week-reviews/week-17.js';
import { WEEK_18_REVIEW } from './week-reviews/week-18.js';
import { WEEK_19_REVIEW } from './week-reviews/week-19.js';
import { WEEK_20_REVIEW } from './week-reviews/week-20.js';
import { WEEK_21_REVIEW } from './week-reviews/week-21.js';
import { WEEK_22_REVIEW } from './week-reviews/week-22.js';

export type { WeekReview, WeekReviewDay, WeekReviewQuestion } from './week-reviews/define.js';

/** The review that closes each week. */
export const WEEK_REVIEWS: Readonly<Record<number, WeekReview>> = {
  1: WEEK_01_REVIEW,
  2: WEEK_02_REVIEW,
  3: WEEK_03_REVIEW,
  4: WEEK_04_REVIEW,
  5: WEEK_05_REVIEW,
  6: WEEK_06_REVIEW,
  7: WEEK_07_REVIEW,
  8: WEEK_08_REVIEW,
  9: WEEK_09_REVIEW,
  10: WEEK_10_REVIEW,
  11: WEEK_11_REVIEW,
  12: WEEK_12_REVIEW,
  13: WEEK_13_REVIEW,
  14: WEEK_14_REVIEW,
  15: WEEK_15_REVIEW,
  16: WEEK_16_REVIEW,
  17: WEEK_17_REVIEW,
  18: WEEK_18_REVIEW,
  19: WEEK_19_REVIEW,
  20: WEEK_20_REVIEW,
  21: WEEK_21_REVIEW,
  22: WEEK_22_REVIEW,
};
