const WEEKDAYS_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayYmd(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function isValidYmd(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

export function parseYmdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

/**
 * Exact calendar day difference: toYmd - fromYmd.
 * Uses UTC midnight math so DST never causes off-by-one errors.
 */
export function diffDays(fromYmd: string, toYmd: string): number {
  return Math.round((parseYmdToUtcMs(toYmd) - parseYmdToUtcMs(fromYmd)) / 86_400_000);
}

export function shiftDays(ymd: string, deltaDays: number): string {
  const shifted = new Date(parseYmdToUtcMs(ymd) + deltaDays * 86_400_000);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

export function getWeekdayZh(ymd: string): string {
  const dayIdx = new Date(parseYmdToUtcMs(ymd)).getUTCDay();
  return WEEKDAYS_ZH[dayIdx] ?? '';
}

export function formatTimelineDate(
  ymd: string,
  todayYmd: string
): { primary: string; weekday: string; relativeLabel: string | null } {
  const [y, m, d] = ymd.split('-').map(Number);
  const todayYear = Number(todayYmd.slice(0, 4));
  const primary = y === todayYear ? `${m}月${d}日` : `${y}年${m}月${d}日`;
  const weekday = getWeekdayZh(ymd);

  const delta = diffDays(ymd, todayYmd);
  let relativeLabel: string | null = null;
  if (delta === 0) relativeLabel = '今天';
  else if (delta === 1) relativeLabel = '昨天';
  else if (delta === 2) relativeLabel = '前天';

  return { primary, weekday, relativeLabel };
}

export function formatFullChineseDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${y}年${m}月${d}日 ${getWeekdayZh(ymd)}`;
}
