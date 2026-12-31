import { useEffect, useState, type FormEvent } from 'react';
import { CalendarCheck2, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { PRESET_HABIT_SUGGESTIONS, type HabitEvent } from '../types';
import { BottomSheet } from './BottomSheet';

interface HabitManagerSheetProps {
  open: boolean;
  events: HabitEvent[];
  activeEventId: string;
  onClose: () => void;
  onSelect: (id: string) => void;
  onCreate: (name: string) => void;
  onRename: (id: string, newName: string) => void;
  onRequestDelete: (event: HabitEvent) => void;
  onEditStartDate: (event: HabitEvent) => void;
}

export function HabitManagerSheet({
  open,
  events,
  activeEventId,
  onClose,
  onSelect,
  onCreate,
  onRename,
  onRequestDelete,
  onEditStartDate,
}: HabitManagerSheetProps) {
  const [newName, setNewName] = useState('');
  const [createError, setCreateError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [editError, setEditError] = useState('');

  useEffect(() => {
    if (!open) {
      setNewName('');
      setCreateError('');
      setEditingId(null);
      setEditingName('');
      setEditError('');
    }
  }, [open]);

  const existingNames = new Set(events.map((e) => e.name.trim()));
  const availablePresets = PRESET_HABIT_SUGGESTIONS.filter(
    (name) => !existingNames.has(name)
  );

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreateError('请输入习惯或事件名称');
      return;
    }
    if (existingNames.has(trimmed)) {
      setCreateError(`「${trimmed}」已存在，请换个名称`);
      return;
    }
    onCreate(trimmed);
    setNewName('');
    setCreateError('');
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      setEditError('名称不能为空');
      return;
    }
    const duplicate = events.some((ev) => ev.id !== id && ev.name.trim() === trimmed);
    if (duplicate) {
      setEditError(`「${trimmed}」已存在`);
      return;
    }
    onRename(id, trimmed);
    setEditingId(null);
    setEditingName('');
    setEditError('');
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="习惯与事件管理"
      subtitle="各事件记录与统计完全独立，随时可新增、重命名或切换"
    >
      <div className="space-y-5">
        {/* Create New Event */}
        <form onSubmit={handleCreate} className="space-y-2.5">
          <label
            htmlFor="new-habit-input"
            className="block text-[13px] font-medium text-zinc-700 dark:text-zinc-300"
          >
            新增克制事件
          </label>
          <div className="flex gap-2">
            <input
              id="new-habit-input"
              type="text"
              maxLength={24}
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setCreateError('');
              }}
              placeholder="例如：熬夜、吃宵夜、刷短视频"
              className="h-11 min-w-0 flex-1 rounded-2xl border border-black/[0.08] bg-[#F7F7F5] px-3.5 text-[14px] text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900/30 focus:bg-white focus:outline-none dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-white/25"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center gap-1 rounded-2xl bg-zinc-900 px-4 text-[13.5px] font-medium text-white transition active:scale-95 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-white"
            >
              <Plus className="h-4 w-4" />
              添加
            </button>
          </div>
          {createError && (
            <p className="text-[12px] text-rose-600 dark:text-rose-400">
              {createError}
            </p>
          )}

          {availablePresets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="mr-0.5 text-[11.5px] text-zinc-400 dark:text-zinc-500">
                快捷添加：
              </span>
              {availablePresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onCreate(preset)}
                  className="inline-flex items-center gap-0.5 rounded-full border border-black/[0.06] bg-white px-2.5 py-1 text-[12px] text-zinc-600 transition active:scale-95 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:bg-white/[0.07]"
                >
                  <Plus className="h-3 w-3 text-zinc-400" />
                  {preset}
                </button>
              ))}
            </div>
          )}
        </form>

        <div className="h-px w-full bg-zinc-100 dark:bg-white/[0.06]" />

        {/* Existing Events List */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              我的事件（{events.length}）
            </span>
            <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
              点击名称快速切换
            </span>
          </div>

          {events.length === 0 ? (
            <p className="rounded-2xl bg-[#F7F7F5] py-6 text-center text-[13px] text-zinc-500 dark:bg-white/[0.03] dark:text-zinc-400">
              当前还没有事件，请在上方新建一个吧
            </p>
          ) : (
            <ul className="space-y-2">
              {events.map((ev) => {
                const isActive = ev.id === activeEventId;
                const isEditing = editingId === ev.id;

                return (
                  <li
                    key={ev.id}
                    className={`rounded-2xl border p-3 transition ${
                      isActive
                        ? 'border-emerald-500/35 bg-emerald-50/45 dark:border-emerald-400/25 dark:bg-emerald-500/[0.07]'
                        : 'border-black/[0.06] bg-[#F7F7F5]/75 dark:border-white/[0.06] dark:bg-white/[0.03]'
                    }`}
                  >
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            autoFocus
                            maxLength={24}
                            value={editingName}
                            onChange={(e) => {
                              setEditingName(e.target.value);
                              setEditError('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                commitRename(ev.id);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                                setEditError('');
                              }
                            }}
                            className="h-9 min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-3 text-[14px] text-zinc-900 focus:outline-none dark:border-white/20 dark:bg-zinc-900 dark:text-zinc-100"
                          />
                          <button
                            type="button"
                            onClick={() => commitRename(ev.id)}
                            aria-label="保存名称"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white active:scale-95 dark:bg-emerald-500 dark:text-zinc-950"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditError('');
                            }}
                            aria-label="取消重命名"
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-200 text-zinc-600 active:scale-95 dark:bg-zinc-800 dark:text-zinc-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        {editError && (
                          <p className="px-1 text-[11.5px] text-rose-600 dark:text-rose-400">
                            {editError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(ev.id);
                            onClose();
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[14.5px] font-semibold text-zinc-900 dark:text-zinc-100">
                              {ev.name}
                            </span>
                            {isActive && (
                              <span className="shrink-0 rounded-md bg-emerald-600/12 px-1.5 py-0.5 text-[10.5px] font-medium text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                                当前
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
                            <span className="tabular-nums">
                              共 {ev.records.length} 条记录
                            </span>
                            {ev.startDate && ev.records.length === 0 && (
                              <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                                起始日 {ev.startDate}
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {ev.records.length === 0 && (
                            <button
                              type="button"
                              onClick={() => onEditStartDate(ev)}
                              aria-label={`设置 ${ev.name} 起始日`}
                              title="设置起始日"
                              className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-zinc-500 transition active:scale-90 hover:bg-black/5 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                            >
                              <CalendarCheck2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(ev.id);
                              setEditingName(ev.name);
                            }}
                            aria-label={`重命名 ${ev.name}`}
                            title="重命名"
                            className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-zinc-500 transition active:scale-90 hover:bg-black/5 hover:text-zinc-800 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRequestDelete(ev)}
                            aria-label={`删除 ${ev.name}`}
                            title="删除事件"
                            className="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-zinc-400 transition active:scale-90 hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
