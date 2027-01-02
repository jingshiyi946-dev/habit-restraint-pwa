import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { SlipRecord } from '../types';
import {
  buildMonthGrid,
  formatTimelineDate,
  parseYmdParts,
} from '../utils/date';

interface MonthCalendarProps {
  habitId: string;
  habitName: string;
  records: SlipRecord[];
  todayYmd: string;
  onAddForDate: (ymd: string) => void;
  onEditRecord: (record: SlipRecord) => void;
  onDeleteRecord: (record: SlipRecord) => void;
}

const WEEKDAY_HEADERS = ['一', '二', '三', '四', '五', '六', '日'] as const;

export function MonthCalendar({
  habitId,
  habitName,
  records,
  todayYmd,
  onAddForDate,
  onEditRecord,
  onDeleteRecord,
}: MonthCalendarProps) {
  const todayParts = useMemo(() => parseYmdParts(todayYmd), [todayYmd]);

  const [viewYear, setViewYear] = useState<number>(todayParts.year);
  const [viewMonth, setViewMonth] = useState<number>(todayParts.month);
  const [selectedYmd, setSelectedYmd] = useState<string | null>(null);

  // Clear selected day when switching habits so details always match active habit
  useEffect(() => {
    setSelectedYmd(null);
  }, [habitId]);

  // Group records by YYYY-MM-DD (sorted newest-created first inside each day)
  const recordsByDate = useMemo(() => {
    const map = new Map<string, SlipRecord[]>();
    for (const r of records) {
      const existing = map.get(r.date);
      if (existing) {
        existing.push(r);
      } else {
        map.set(r.date, [r]);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => b.createdAt - a.createdAt);
    }
    return map;
  }, [records]);

  // Available selectable years: at least 5 years back and covering earliest record
  const yearOptions = useMemo(() => {
    let minYear = todayParts.year - 5;
    for (const r of records) {
      const y = Number(r.date.slice(0, 4));
      if (Number.isFinite(y) && y < minYear) {
        minYear = y;
      }
    }
    if (viewYear < minYear) {
      minYear = viewYear;
    }
    const years: number[] = [];
    for (let y = todayParts.year; y >= minYear; y--) {
      years.push(y);
    }
    return years;
  }, [records, todayParts.year, viewYear]);

  const monthOptions = useMemo(() => {
    return Array.from({ length: 12 }, (_, idx) => idx + 1);
  }, []);

  const gridCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const viewMonthPrefix = `${viewYear}-${String(viewMonth).padStart(2, '0')}`;
  const isCurrentMonth =
    viewYear === todayParts.year && viewMonth === todayParts.month;
  const isFutureMonth =
    viewYear > todayParts.year ||
    (viewYear === todayParts.year && viewMonth > todayParts.month);

  const monthSummary = useMemo(() => {
    let slipDays = 0;
    let slipTotal = 0;
    for (const [dateKey, list] of recordsByDate.entries()) {
      if (dateKey.startsWith(viewMonthPrefix)) {
        slipDays += 1;
        slipTotal += list.length;
      }
    }
    return { slipDays, slipTotal };
  }, [recordsByDate, viewMonthPrefix]);

  const minSelectableYear = yearOptions[yearOptions.length - 1] ?? todayParts.year - 5;
  const canGoPrev = !(viewYear <= minSelectableYear && viewMonth === 1);
  const canGoNext = !(viewYear >= todayParts.year && viewMonth === 12);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setSelectedYmd(null);
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    setSelectedYmd(null);
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    setViewYear(todayParts.year);
    setViewMonth(todayParts.month);
    setSelectedYmd(todayYmd);
  };

  const selectedRecords = selectedYmd ? (recordsByDate.get(selectedYmd) ?? []) : [];
  const selectedDateInfo = selectedYmd
    ? formatTimelineDate(selectedYmd, todayYmd)
    : null;

  return (
    <section
      aria-label="月度破戒日历"
      className="mt-4 rounded-[26px] border border-black/[0.06] bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.03)] dark:border-white/[0.07] dark:bg-[#14171A] dark:shadow-[0_10px_32px_rgba(0,0,0,0.3)]"
    >
      {/* Top Section Title & Month Summary Badge */}
      <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
          <h2 className="text-[14px] font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            破戒日历
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={handleJumpToday}
              className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11.5px] font-medium text-zinc-600 transition active:scale-95 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              回到本月
            </button>
          )}

          {isFutureMonth ? (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11.5px] font-medium text-zinc-400 dark:bg-zinc-800/80 dark:text-zinc-500">
              尚未到来
            </span>
          ) : monthSummary.slipTotal === 0 ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              当月零破戒
            </span>
          ) : (
            <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              {monthSummary.slipTotal === monthSummary.slipDays
                ? `破戒 ${monthSummary.slipDays} 天`
                : `破戒 ${monthSummary.slipDays} 天 · ${monthSummary.slipTotal} 次`}
            </span>
          )}
        </div>
      </div>

      {/* Year & Month Picker Controls */}
      <div className="mb-3.5 flex items-center justify-between gap-2 rounded-2xl bg-[#F7F7F5] p-1.5 dark:bg-white/[0.035]">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrev}
          aria-label="上个月"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition active:scale-90 enabled:hover:bg-white disabled:opacity-30 dark:text-zinc-300 dark:enabled:hover:bg-zinc-800"
        >
          <ChevronLeft className="h-4.5 w-4.5" />
        </button>

        <div className="flex items-center gap-1.5">
          {/* Year Select (styled pill with transparent native select overlay) */}
          <div className="relative inline-flex h-8.5 items-center gap-1 rounded-xl border border-black/[0.06] bg-white pr-2 pl-3 text-[13.5px] font-semibold tabular-nums text-zinc-900 shadow-2xs transition focus-within:border-zinc-900/30 dark:border-white/[0.08] dark:bg-[#1C2025] dark:text-zinc-100 dark:focus-within:border-white/25">
            <span>{viewYear}年</span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            <select
              aria-label="选择年份"
              value={viewYear}
              onChange={(e) => {
                setViewYear(Number(e.target.value));
                setSelectedYmd(null);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {yearOptions.map((y) => (
                <option
                  key={y}
                  value={y}
                  className="bg-white text-zinc-900 dark:bg-[#1C2025] dark:text-zinc-100"
                >
                  {y}年
                </option>
              ))}
            </select>
          </div>

          {/* Month Select (styled pill with transparent native select overlay) */}
          <div className="relative inline-flex h-8.5 items-center gap-1 rounded-xl border border-black/[0.06] bg-white pr-2 pl-3 text-[13.5px] font-semibold tabular-nums text-zinc-900 shadow-2xs transition focus-within:border-zinc-900/30 dark:border-white/[0.08] dark:bg-[#1C2025] dark:text-zinc-100 dark:focus-within:border-white/25">
            <span>{viewMonth}月</span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
            <select
              aria-label="选择月份"
              value={viewMonth}
              onChange={(e) => {
                setViewMonth(Number(e.target.value));
                setSelectedYmd(null);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            >
              {monthOptions.map((m) => (
                <option
                  key={m}
                  value={m}
                  className="bg-white text-zinc-900 dark:bg-[#1C2025] dark:text-zinc-100"
                >
                  {m}月
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          disabled={!canGoNext}
          aria-label="下个月"
          className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl text-zinc-600 transition active:scale-90 enabled:hover:bg-white disabled:opacity-30 dark:text-zinc-300 dark:enabled:hover:bg-zinc-800"
        >
          <ChevronRight className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Weekday Headers (Mon - Sun) */}
      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAY_HEADERS.map((wd, idx) => (
          <div
            key={wd}
            className={`py-1 text-[11.5px] font-medium ${
              idx >= 5
                ? 'text-zinc-400 dark:text-zinc-500'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1" role="grid" aria-label={`${viewYear}年${viewMonth}月日历`}>
        {gridCells.map((cell, index) => {
          if (!cell) {
            return <div key={`blank-${index}`} className="h-10.5" aria-hidden="true" />;
          }

          const dayRecords = recordsByDate.get(cell.ymd);
          const slipCount = dayRecords?.length ?? 0;
          const isToday = cell.ymd === todayYmd;
          const isFuture = cell.ymd > todayYmd;
          const isSelected = selectedYmd === cell.ymd;
          const dotCount = Math.min(slipCount, 3);

          let cellStyle =
            'text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.06]';

          if (isFuture) {
            cellStyle = 'text-zinc-300 dark:text-zinc-700 cursor-default';
          } else if (isSelected && slipCount > 0) {
            cellStyle =
              'bg-rose-600 text-white shadow-sm dark:bg-rose-500 dark:text-white';
          } else if (isSelected) {
            cellStyle =
              'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950';
          } else if (slipCount > 0) {
            cellStyle =
              'bg-rose-500/12 text-rose-700 font-semibold hover:bg-rose-500/20 dark:bg-rose-500/18 dark:text-rose-300 dark:hover:bg-rose-500/25';
          }

          const todayRing =
            isToday && !isSelected
              ? 'ring-[1.5px] ring-inset ring-zinc-900/75 font-semibold dark:ring-zinc-200/80'
              : '';

          return (
            <button
              key={cell.ymd}
              type="button"
              disabled={isFuture}
              aria-label={`${cell.ymd}${slipCount > 0 ? `，破戒 ${slipCount} 次` : '，无破戒记录'}`}
              aria-pressed={isSelected}
              onClick={() =>
                setSelectedYmd((prev) => (prev === cell.ymd ? null : cell.ymd))
              }
              className={`relative flex h-10.5 flex-col items-center justify-center rounded-[13px] text-[13.5px] tabular-nums transition active:scale-92 ${cellStyle} ${todayRing}`}
            >
              <span className="leading-none">{cell.day}</span>
              <span className="mt-1 flex h-1 items-center gap-[2.5px]">
                {dotCount > 0
                  ? Array.from({ length: dotCount }).map((_, dotIdx) => (
                      <span
                        key={dotIdx}
                        className={`h-1 w-1 rounded-full ${
                          isSelected
                            ? 'bg-white/95'
                            : 'bg-rose-500 dark:bg-rose-400'
                        }`}
                      />
                    ))
                  : isToday && !isSelected && (
                      <span className="h-1 w-1 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Subtle Legend */}
      <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-zinc-400 dark:text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[4px] bg-rose-500/20 ring-1 ring-rose-500/40 dark:bg-rose-500/30" />
            破戒日
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[4px] ring-[1.5px] ring-zinc-700/75 dark:ring-zinc-300/80" />
            今天
          </span>
        </div>
        <span>点击日期查看日程或补录</span>
      </div>

      {/* Selected Day Schedule Detail Panel */}
      {selectedYmd && selectedDateInfo && (
        <div className="animate-dialog-pop mt-3.5 rounded-2xl border border-black/[0.06] bg-[#F7F7F5] p-3.5 dark:border-white/[0.07] dark:bg-white/[0.035]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="text-[13.5px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                {selectedDateInfo.primary}
              </span>
              <span className="text-[12px] text-zinc-400 dark:text-zinc-500">
                {selectedDateInfo.weekday}
              </span>
              {selectedDateInfo.relativeLabel && (
                <span className="rounded-md bg-zinc-200/80 px-1.5 py-0.5 text-[10.5px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                  {selectedDateInfo.relativeLabel}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAddForDate(selectedYmd)}
                className="inline-flex h-7.5 items-center gap-1 rounded-xl bg-zinc-900 px-2.5 text-[11.5px] font-medium text-white transition active:scale-95 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
              >
                <Plus className="h-3 w-3" />
                {selectedYmd === todayYmd
                  ? selectedRecords.length > 0
                    ? '再记一条'
                    : '记录今日'
                  : selectedRecords.length > 0
                    ? '再补一条'
                    : '补录该日'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedYmd(null)}
                aria-label="收起当日日程"
                className="flex h-7.5 w-7.5 items-center justify-center rounded-xl text-zinc-400 transition hover:bg-black/5 hover:text-zinc-600 dark:hover:bg-white/10 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedRecords.length === 0 ? (
            <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-emerald-50/75 px-3 py-2.5 text-[12.5px] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>当日未发生「{habitName}」，克制保持良好</span>
            </div>
          ) : (
            <ul className="mt-2.5 space-y-2">
              {selectedRecords.map((rec, idx) => (
                <li
                  key={rec.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-black/[0.05] bg-white px-3 py-2.5 dark:border-white/[0.06] dark:bg-[#14171A]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                      <span className="text-[12px] font-medium text-rose-600 dark:text-rose-300">
                        第 {selectedRecords.length - idx} 次记录
                      </span>
                    </div>
                    <p className="mt-1 break-words text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                      {rec.reason || (
                        <span className="text-zinc-400 dark:text-zinc-500">
                          未填写原因备注
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onEditRecord(rec)}
                      aria-label="编辑该条记录"
                      className="flex h-7.5 w-7.5 items-center justify-center rounded-lg text-zinc-400 transition active:scale-90 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec)}
                      aria-label="删除该条记录"
                      className="flex h-7.5 w-7.5 items-center justify-center rounded-lg text-zinc-400 transition active:scale-90 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
