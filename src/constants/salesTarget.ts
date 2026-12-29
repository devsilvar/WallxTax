export const SALES_TARGET_MIN_AMOUNT = 0.01;
export const SALES_TARGET_MAX_AMOUNT = 999_999_999.99;

export const SALES_TARGET_ON_TRACK_RATIO = 0.95;
export const SALES_TARGET_BEHIND_RATIO = 0.70;

export const SALES_TARGET_STATUS = {
  REACHED: 'target_reached',
  ON_TRACK: 'on_track',
  BEHIND: 'behind',
  WAY_BEHIND: 'way_behind',
} as const;
