import { useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import type { HabitEvent } from '../types';

interface HabitSwitcherProps {
  events: HabitEvent[];
  activeEventId: string;
  onSelect: (id: string) => void;
  onOpenManager: () => void;
}

export function HabitSwitcher({
  events,
  activeEventId,
  onSelect,
  onOpenManager,
}: HabitSwitcherProps) {
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeEventId]);

  return (
    <div
      className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 pt-1 pb-2"
      role="tablist"
      aria-label="切换克制事件"
    >
      {events.map((ev) => {
        const isActive = ev.id === activeEventId;
        return (
          <button
            key={ev.id}
            ref={isActive ? activeRef : null}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(ev.id)}
            className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium transition-all active:scale-95 ${
              isActive
                ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-950'
                : 'border border-black/[0.06] bg-white text-zinc-600 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#14171A] dark:text-zinc-300 dark:hover:bg-zinc-800/80'
            }`}
          >
            <span className="max-w-[130px] truncate">{ev.name}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onOpenManager}
        className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-dashed border-zinc-300 bg-transparent px-3.5 text-[13px] font-medium text-zinc-500 transition active:scale-95 hover:border-zinc-400 hover:text-zinc-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-200"
      >
        <Plus className="h-3.5 w-3.5" />
        管理 / 新增
      </button>
    </div>
  );
}
