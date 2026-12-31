import { CalendarClock, Leaf, Pencil, Trash2 } from 'lucide-react';
import type { SlipRecord } from '../types';
import { formatTimelineDate } from '../utils/date';
import type { RecordGap } from '../utils/stats';

interface TimelineProps {
  habitName: string;
  records: SlipRecord[];
  gaps: Map<string, RecordGap>;
  todayYmd: string;
  onEdit: (record: SlipRecord) => void;
  onDelete: (record: SlipRecord) => void;
}

export function Timeline({
  habitName,
  records,
  gaps,
  todayYmd,
  onEdit,
  onDelete,
}: TimelineProps) {
  return (
    <section aria-label="历史记录时间轴" className="mt-6">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-[14.5px] font-semibold tracking-tight text-zinc-800 dark:text-zinc-200">
            历史记录
          </h2>
          <span className="rounded-full bg-zinc-200/75 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
            {records.length} 条
          </span>
        </div>
        {records.length > 0 && (
          <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
            按日期倒序
          </span>
        )}
      </div>

      {records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-black/[0.05] bg-white/75 px-6 py-11 text-center dark:border-white/[0.06] dark:bg-[#14171A]/75">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/12 dark:text-emerald-400">
            <Leaf className="h-5.5 w-5.5" />
          </div>
          <p className="mt-3.5 text-[14.5px] font-medium text-zinc-700 dark:text-zinc-200">
            还没有「{habitName}」的破戒记录
          </p>
          <p className="mt-1 text-[12.5px] text-zinc-400 dark:text-zinc-500">
            每一次克制都算数，若不慎发生可随时点击下方记录并复盘原因
          </p>
        </div>
      ) : (
        <div className="relative pl-4">
          {/* Vertical timeline spine */}
          <div
            aria-hidden="true"
            className="absolute top-3 bottom-3 left-[6px] w-[1.5px] bg-zinc-200/90 dark:bg-zinc-800"
          />

          <ul className="space-y-3">
            {records.map((record, index) => {
              const { primary, weekday, relativeLabel } = formatTimelineDate(
                record.date,
                todayYmd
              );
              const gap = gaps.get(record.id);
              const isLatest = index === 0;

              return (
                <li key={record.id} className="relative">
                  {/* Timeline node dot */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-4.5 -left-[14.5px] h-2.5 w-2.5 rounded-full ring-4 ring-[#F7F7F5] dark:ring-[#0B0D0E] ${
                      isLatest && record.date === todayYmd
                        ? 'bg-rose-500'
                        : isLatest
                          ? 'bg-zinc-800 dark:bg-zinc-200'
                          : 'bg-zinc-300 dark:bg-zinc-600'
                    }`}
                  />

                  <div className="rounded-2xl border border-black/[0.05] bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition dark:border-white/[0.06] dark:bg-[#14171A]">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14.5px] font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {primary}
                          </span>
                          <span className="text-[12px] text-zinc-400 dark:text-zinc-500">
                            {weekday}
                          </span>
                          {relativeLabel && (
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10.5px] font-medium ${
                                relativeLabel === '今天'
                                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
                                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
                              }`}
                            >
                              {relativeLabel}
                            </span>
                          )}
                          {gap === 'same-day' && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10.5px] font-medium text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                              同日多次
                            </span>
                          )}
                          {typeof gap === 'number' && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50/80 px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums text-emerald-700 dark:bg-emerald-500/12 dark:text-emerald-300">
                              <CalendarClock className="h-2.5 w-2.5" />
                              间隔 {gap} 天
                            </span>
                          )}
                        </div>

                        {record.reason ? (
                          <p className="mt-2 break-words text-[13.5px] leading-relaxed text-zinc-700 dark:text-zinc-300">
                            {record.reason}
                          </p>
                        ) : (
                          <p className="mt-1.5 text-[12.5px] text-zinc-400 dark:text-zinc-500">
                            未填写原因备注
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(record)}
                          aria-label={`编辑 ${record.date} 的记录`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition active:scale-90 hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(record)}
                          aria-label={`删除 ${record.date} 的记录`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition active:scale-90 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
