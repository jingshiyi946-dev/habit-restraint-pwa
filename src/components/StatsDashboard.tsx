import { CalendarCheck2, Flame, ShieldCheck, Sparkles } from 'lucide-react';
import type { HabitEvent } from '../types';
import type { HabitStats } from '../utils/stats';

interface StatsDashboardProps {
  event: HabitEvent;
  stats: HabitStats;
  onOpenStartDate: () => void;
}

export function StatsDashboard({
  event,
  stats,
  onOpenStartDate,
}: StatsDashboardProps) {
  const isZeroToday = stats.streakDays === 0 && stats.hasRecordToday;
  const isNoRecordYet = stats.totalCount === 0;

  return (
    <section
      aria-label="核心统计仪表盘"
      className="relative overflow-hidden rounded-[26px] border border-black/[0.06] bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.035)] dark:border-white/[0.07] dark:bg-[#14171A] dark:shadow-[0_10px_32px_rgba(0,0,0,0.35)]"
    >
      {/* Subtle atmospheric ambient corner glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-14 -right-14 h-44 w-44 rounded-full blur-3xl transition-colors duration-500 ${
          isZeroToday
            ? 'bg-rose-400/15 dark:bg-rose-500/15'
            : 'bg-emerald-400/15 dark:bg-emerald-500/15'
        }`}
      />

      {/* Top row: Label & status badge */}
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
            当前已坚持未发生
          </span>
        </div>

        {isZeroToday ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11.5px] font-medium text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
            <Flame className="h-3 w-3" />
            今日已记录
          </span>
        ) : stats.streakDays !== null ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            {isNoRecordYet ? '保持零破戒' : '持续克制中'}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11.5px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            <Sparkles className="h-3 w-3" />
            尚未破戒
          </span>
        )}
      </div>

      {/* Main Focal Point: Streak Days */}
      <div className="relative mt-4 mb-5">
        {stats.streakDays !== null ? (
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className={`text-[4.25rem] leading-none font-semibold tracking-tight tabular-nums ${
                  isZeroToday
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-zinc-950 dark:text-white'
                }`}
              >
                {stats.streakDays}
              </span>
              <span className="text-[18px] font-medium text-zinc-500 dark:text-zinc-400">
                天
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12.5px] text-zinc-500 dark:text-zinc-400">
                {stats.streakSource === 'record' ? (
                  isZeroToday ? (
                    '今天已发生，调整节奏重新开始'
                  ) : (
                    <>
                      上次发生：
                      <span className="font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                        {stats.latestRecordDate}
                      </span>
                    </>
                  )
                ) : (
                  <>
                    自{' '}
                    <span className="font-medium tabular-nums text-zinc-700 dark:text-zinc-300">
                      {event.startDate}
                    </span>{' '}
                    起暂未破戒
                  </>
                )}
              </p>

              {stats.streakSource === 'startDate' && (
                <button
                  type="button"
                  onClick={onOpenStartDate}
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[11.5px] font-medium text-zinc-600 transition active:scale-95 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                >
                  <CalendarCheck2 className="h-3 w-3" />
                  修改起始日
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-emerald-500/25 bg-emerald-50/45 px-4 py-4 dark:border-emerald-400/20 dark:bg-emerald-500/[0.06]">
            <p className="text-[15px] leading-relaxed font-medium text-zinc-800 dark:text-zinc-100">
              暂未破戒，点击开始记录或设置起始日
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenStartDate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-[12.5px] font-medium text-white shadow-xs transition active:scale-95 hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
              >
                <CalendarCheck2 className="h-3.5 w-3.5" />
                设置坚持起始日
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px w-full bg-zinc-100 dark:bg-white/[0.06]" />

      {/* 3 Secondary Core Metrics */}
      <div className="relative mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-[#F7F7F5] px-3 py-2.5 dark:bg-white/[0.035]">
          <div className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            本月发生
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-[20px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {stats.monthCount}
            </span>
            <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">次</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F7F7F5] px-3 py-2.5 dark:bg-white/[0.035]">
          <div className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            本年发生
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-[20px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {stats.yearCount}
            </span>
            <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">次</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F7F7F5] px-3 py-2.5 dark:bg-white/[0.035]">
          <div className="text-[11.5px] text-zinc-500 dark:text-zinc-400">
            平均间隔
          </div>
          <div className="mt-1 flex items-baseline">
            <span
              className={`font-semibold tabular-nums text-zinc-900 dark:text-zinc-100 ${
                stats.avgIntervalDisplay.length > 5 ? 'text-[17px]' : 'text-[20px]'
              }`}
            >
              {stats.avgIntervalDisplay}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
