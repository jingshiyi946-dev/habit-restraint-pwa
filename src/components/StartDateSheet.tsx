import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, RotateCcw } from 'lucide-react';
import { formatFullChineseDate, shiftDays } from '../utils/date';
import { BottomSheet } from './BottomSheet';

interface StartDateSheetProps {
  open: boolean;
  habitName: string;
  currentStartDate?: string;
  todayYmd: string;
  onClose: () => void;
  onSave: (startDate: string | undefined) => void;
}

export function StartDateSheet({
  open,
  habitName,
  currentStartDate,
  todayYmd,
  onClose,
  onSave,
}: StartDateSheetProps) {
  const [date, setDate] = useState<string>(currentStartDate ?? todayYmd);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setDate(currentStartDate ?? todayYmd);
    }
  }, [open, currentStartDate, todayYmd]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!date || date > todayYmd) return;
    onSave(date);
  };

  const quickPresets = [
    { label: '今天开始', value: todayYmd },
    { label: '7 天前', value: shiftDays(todayYmd, -7) },
    { label: '30 天前', value: shiftDays(todayYmd, -30) },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`设置「${habitName}」起始日`}
      subtitle="在尚未产生破戒记录前，将从该日期起计算已坚持天数"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {quickPresets.map((preset) => {
            const active = date === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setDate(preset.value)}
                className={`h-9 rounded-xl text-[13px] font-medium transition active:scale-[0.97] ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div
          onClick={() => {
            if (inputRef.current?.showPicker) {
              try {
                inputRef.current.showPicker();
              } catch {
                inputRef.current.focus();
              }
            } else {
              inputRef.current?.focus();
            }
          }}
          className="relative flex h-12 cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-[#F7F7F5] px-3.5 dark:border-white/[0.08] dark:bg-white/[0.035]"
        >
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            <span className="text-[14px] font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
              {date ? formatFullChineseDate(date) : '选择起始日期'}
            </span>
          </div>
          <span className="text-[12px] font-medium text-emerald-600 dark:text-emerald-400">
            选择
          </span>
          <input
            ref={inputRef}
            type="date"
            value={date}
            max={todayYmd}
            onChange={(e) => setDate(e.target.value)}
            aria-label="选择坚持起始日"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        <div className="flex gap-2.5 pt-1">
          {currentStartDate && (
            <button
              type="button"
              onClick={() => onSave(undefined)}
              className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-zinc-100 px-4 text-[13.5px] font-medium text-zinc-600 transition active:scale-[0.98] hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              清除
            </button>
          )}
          <button
            type="submit"
            className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-emerald-600 text-[14.5px] font-semibold text-white transition active:scale-[0.985] hover:bg-emerald-700 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400"
          >
            保存起始日
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
