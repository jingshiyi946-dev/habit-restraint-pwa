import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, Check, Eraser } from 'lucide-react';
import { QUICK_REASON_TAGS, type SlipRecord } from '../types';
import { formatFullChineseDate, shiftDays } from '../utils/date';
import { BottomSheet } from './BottomSheet';

export type RecordSheetMode = 'today' | 'backfill' | 'edit';

interface RecordSheetProps {
  open: boolean;
  mode: RecordSheetMode;
  habitName: string;
  todayYmd: string;
  initialDate?: string | null;
  editingRecord: SlipRecord | null;
  onClose: () => void;
  onSubmit: (payload: { date: string; reason: string; recordId?: string }) => void;
}

function splitReasonTokens(reason: string): string[] {
  return reason
    .split(/[、,，\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function isTagActive(reason: string, tag: string): boolean {
  return splitReasonTokens(reason).includes(tag);
}

function toggleTagInReason(reason: string, tag: string): string {
  const tokens = splitReasonTokens(reason);
  const exists = tokens.includes(tag);
  const next = exists ? tokens.filter((t) => t !== tag) : [...tokens, tag];
  return next.join('、');
}

export function RecordSheet({
  open,
  mode,
  habitName,
  todayYmd,
  initialDate,
  editingRecord,
  onClose,
  onSubmit,
}: RecordSheetProps) {
  const [date, setDate] = useState<string>(todayYmd);
  const [reason, setReason] = useState<string>('');
  const [dateError, setDateError] = useState<string>('');
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const yesterdayYmd = shiftDays(todayYmd, -1);
  const twoDaysAgoYmd = shiftDays(todayYmd, -2);

  useEffect(() => {
    if (!open) return;
    setDateError('');
    if (mode === 'edit' && editingRecord) {
      setDate(editingRecord.date);
      setReason(editingRecord.reason);
    } else if (initialDate) {
      setDate(initialDate);
      setReason('');
    } else if (mode === 'backfill') {
      setDate(yesterdayYmd);
      setReason('');
    } else {
      setDate(todayYmd);
      setReason('');
    }
  }, [open, mode, editingRecord, initialDate, todayYmd, yesterdayYmd]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!date) {
      setDateError('请选择发生日期');
      return;
    }
    if (date > todayYmd) {
      setDateError('发生日期不能晚于今天');
      return;
    }
    onSubmit({
      date,
      reason: reason.trim(),
      recordId: mode === 'edit' && editingRecord ? editingRecord.id : undefined,
    });
  };

  const title =
    mode === 'edit'
      ? `编辑「${habitName}」记录`
      : mode === 'backfill'
        ? `补录「${habitName}」`
        : `记录「${habitName}」`;

  const subtitle =
    mode === 'edit'
      ? '可修改发生日期或补充当时原因'
      : '记录一次发生并写下触发原因，方便日后复盘';

  const quickDates = [
    { label: '今天', value: todayYmd },
    { label: '昨天', value: yesterdayYmd },
    { label: '前天', value: twoDaysAgoYmd },
  ];

  return (
    <BottomSheet open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Date selection */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="record-date-input"
              className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
            >
              发生日期
            </label>
            <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
              可选择过去任意日期补录
            </span>
          </div>

          <div className="mb-2.5 grid grid-cols-3 gap-2">
            {quickDates.map((item) => {
              const selected = date === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setDate(item.value);
                    setDateError('');
                  }}
                  className={`h-9 rounded-xl text-[13px] font-medium transition active:scale-[0.97] ${
                    selected
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800/90 dark:text-zinc-300 dark:hover:bg-zinc-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div
            onClick={() => {
              if (dateInputRef.current?.showPicker) {
                try {
                  dateInputRef.current.showPicker();
                } catch {
                  dateInputRef.current.focus();
                }
              } else {
                dateInputRef.current?.focus();
              }
            }}
            className={`relative flex h-12 cursor-pointer items-center justify-between rounded-2xl border px-3.5 transition ${
              mode === 'backfill'
                ? 'border-zinc-900/25 bg-zinc-50 dark:border-white/20 dark:bg-white/[0.04]'
                : 'border-black/[0.08] bg-[#F7F7F5] dark:border-white/[0.08] dark:bg-white/[0.035]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
              <span className="text-[14px] font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                {date ? formatFullChineseDate(date) : '请选择日期'}
              </span>
            </div>
            <span className="text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
              更改
            </span>
            <input
              ref={dateInputRef}
              id="record-date-input"
              type="date"
              value={date}
              max={todayYmd}
              onChange={(e) => {
                setDate(e.target.value);
                setDateError('');
              }}
              aria-label="选择发生日期"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </div>

          {dateError && (
            <p className="mt-1.5 text-[12px] text-rose-600 dark:text-rose-400">
              {dateError}
            </p>
          )}
        </div>

        {/* Quick Reason Tags */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              快捷原因标签
            </span>
            <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
              一键点选（可多选）
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {QUICK_REASON_TAGS.map((tag) => {
              const active = isTagActive(reason, tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setReason((prev) => toggleTagInReason(prev, tag))}
                  className={`flex h-9.5 items-center justify-center gap-1 rounded-xl border text-[13px] font-medium transition active:scale-[0.97] ${
                    active
                      ? 'border-emerald-600/30 bg-emerald-50 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-white/[0.07] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Freeform Reason Note */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="record-reason-input"
              className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
            >
              当时想发生的原因（选填）
            </label>
            {reason.trim().length > 0 && (
              <button
                type="button"
                onClick={() => setReason('')}
                className="inline-flex items-center gap-1 text-[11.5px] text-zinc-400 hover:text-zinc-600 dark:text-zinc-500 dark:hover:text-zinc-300"
              >
                <Eraser className="h-3 w-3" />
                清空
              </button>
            )}
          </div>
          <textarea
            id="record-reason-input"
            rows={3}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={`例如：下午有点犯困、路过奶茶店忍不住…`}
            className="w-full resize-none rounded-2xl border border-black/[0.08] bg-[#F7F7F5] px-3.5 py-3 text-[14px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900/30 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.035] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25 dark:focus:bg-white/[0.06]"
          />
        </div>

        {/* Primary Submit Action */}
        <div className="pt-1">
          <button
            type="submit"
            className="flex h-13 w-full items-center justify-center rounded-2xl bg-zinc-900 text-[15px] font-semibold text-white shadow-sm transition active:scale-[0.985] hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
          >
            {mode === 'edit' ? '保存修改' : '确认记录'}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
