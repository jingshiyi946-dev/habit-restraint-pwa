import type { HabitEvent, SlipRecord } from '../types';
import { diffDays, isValidYmd } from './date';

export interface HabitStats {
  /** Number of days without occurrence, or null when no records and no startDate */
  streakDays: number | null;
  streakSource: 'record' | 'startDate' | 'none';
  latestRecordDate: string | null;
  earliestRecordDate: string | null;
  monthCount: number;
  yearCount: number;
  totalCount: number;
  avgIntervalDisplay: string;
  avgIntervalDays: number | null;
  hasRecordToday: boolean;
}

export function sortRecordsDesc(records: SlipRecord[]): SlipRecord[] {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date > b.date ? -1 : 1;
    }
    return b.createdAt - a.createdAt;
  });
}

export function computeHabitStats(event: HabitEvent, todayYmd: string): HabitStats {
  const records = event.records;
  const totalCount = records.length;
  const currentMonthPrefix = todayYmd.slice(0, 7);
  const currentYearPrefix = todayYmd.slice(0, 4);

  let monthCount = 0;
  let yearCount = 0;
  let earliestDate: string | null = null;
  let latestDate: string | null = null;

  for (const r of records) {
    if (r.date.startsWith(currentYearPrefix)) {
      yearCount += 1;
      if (r.date.startsWith(currentMonthPrefix)) {
        monthCount += 1;
      }
    }
    if (earliestDate === null || r.date < earliestDate) {
      earliestDate = r.date;
    }
    if (latestDate === null || r.date > latestDate) {
      latestDate = r.date;
    }
  }

  let streakDays: number | null = null;
  let streakSource: HabitStats['streakSource'] = 'none';
  let hasRecordToday = false;

  if (latestDate !== null) {
    const rawDiff = diffDays(latestDate, todayYmd);
    streakDays = Math.max(0, rawDiff);
    streakSource = 'record';
    hasRecordToday = latestDate === todayYmd;
  } else if (event.startDate && isValidYmd(event.startDate)) {
    streakDays = Math.max(0, diffDays(event.startDate, todayYmd));
    streakSource = 'startDate';
  }

  let avgIntervalDisplay = '--';
  let avgIntervalDays: number | null = null;

  if (totalCount >= 2 && earliestDate !== null && latestDate !== null) {
    const spanDays = Math.max(0, diffDays(earliestDate, latestDate));
    if (spanDays === 0) {
      avgIntervalDisplay = '< 1 天';
      avgIntervalDays = 0;
    } else {
      const avg = spanDays / (totalCount - 1);
      avgIntervalDays = avg;
      avgIntervalDisplay = avg < 0.1 ? '< 0.1 天' : `${avg.toFixed(1)} 天`;
    }
  }

  return {
    streakDays,
    streakSource,
    latestRecordDate: latestDate,
    earliestRecordDate: earliestDate,
    monthCount,
    yearCount,
    totalCount,
    avgIntervalDisplay,
    avgIntervalDays,
    hasRecordToday,
  };
}

export type RecordGap = number | 'same-day' | null;

/**
 * Given records already sorted in descending chronological order,
 * computes the interval between each record and the previous chronological record.
 */
export function computeRecordGaps(sortedDesc: SlipRecord[]): Map<string, RecordGap> {
  const gaps = new Map<string, RecordGap>();
  for (let i = 0; i < sortedDesc.length; i++) {
    const current = sortedDesc[i];
    const previous = sortedDesc[i + 1];
    if (!previous) {
      gaps.set(current.id, null);
    } else {
      const delta = diffDays(previous.date, current.date);
      gaps.set(current.id, delta <= 0 ? 'same-day' : delta);
    }
  }
  return gaps;
}
