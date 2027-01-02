import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Layers,
  Plus,
  Settings2,
} from 'lucide-react';
import type { AppData, HabitEvent, SlipRecord } from './types';
import { formatTimelineDate } from './utils/date';
import {
  computeHabitStats,
  computeRecordGaps,
  sortRecordsDesc,
} from './utils/stats';
import {
  downloadBackupJson,
  generateId,
  loadAppData,
  saveAppData,
  type BackupParseResult,
} from './utils/storage';
import { useTheme } from './hooks/useTheme';
import { useToday } from './hooks/useToday';
import { usePwaInstall } from './hooks/usePwaInstall';
import { HabitSwitcher } from './components/HabitSwitcher';
import { StatsDashboard } from './components/StatsDashboard';
import { MonthCalendar } from './components/MonthCalendar';
import { Timeline } from './components/Timeline';
import { RecordSheet, type RecordSheetMode } from './components/RecordSheet';
import { StartDateSheet } from './components/StartDateSheet';
import { HabitManagerSheet } from './components/HabitManagerSheet';
import { SettingsSheet } from './components/SettingsSheet';
import { ConfirmDialog } from './components/ConfirmDialog';

type PendingConfirm =
  | {
      kind: 'delete-record';
      record: SlipRecord;
    }
  | {
      kind: 'delete-event';
      event: HabitEvent;
    }
  | {
      kind: 'clear-current';
      event: HabitEvent;
    }
  | {
      kind: 'import-backup';
      backup: Extract<BackupParseResult, { ok: true }>;
    };

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const todayYmd = useToday();
  const { themeMode, setThemeMode } = useTheme();
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();

  // Sheet states
  const [recordSheetOpen, setRecordSheetOpen] = useState(false);
  const [recordSheetMode, setRecordSheetMode] = useState<RecordSheetMode>('today');
  const [recordInitialDate, setRecordInitialDate] = useState<string | null>(null);
  const [editingRecord, setEditingRecord] = useState<SlipRecord | null>(null);

  const [habitManagerOpen, setHabitManagerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [startDateTarget, setStartDateTarget] = useState<HabitEvent | null>(null);

  // Confirm dialog state
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const activeEvent = useMemo<HabitEvent | null>(() => {
    if (data.events.length === 0) return null;
    return (
      data.events.find((e) => e.id === data.activeEventId) ?? data.events[0]
    );
  }, [data]);

  const sortedRecords = useMemo(() => {
    if (!activeEvent) return [];
    return sortRecordsDesc(activeEvent.records);
  }, [activeEvent]);

  const recordGaps = useMemo(
    () => computeRecordGaps(sortedRecords),
    [sortedRecords]
  );

  const stats = useMemo(() => {
    if (!activeEvent) return null;
    return computeHabitStats(activeEvent, todayYmd);
  }, [activeEvent, todayYmd]);

  const totalRecords = useMemo(
    () => data.events.reduce((sum, ev) => sum + ev.records.length, 0),
    [data.events]
  );

  const todayHeaderLabel = useMemo(() => {
    const { primary, weekday } = formatTimelineDate(todayYmd, todayYmd);
    return `${primary} · ${weekday}`;
  }, [todayYmd]);

  // Habit Event CRUD
  const handleSelectEvent = (id: string) => {
    setData((prev) => ({ ...prev, activeEventId: id }));
  };

  const handleCreateEvent = (name: string) => {
    const newEvent: HabitEvent = {
      id: generateId('habit'),
      name,
      createdAt: Date.now(),
      records: [],
    };
    setData((prev) => ({
      ...prev,
      activeEventId: newEvent.id,
      events: [...prev.events, newEvent],
    }));
    showToast(`已新建「${name}」`);
  };

  const handleRenameEvent = (id: string, newName: string) => {
    setData((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === id ? { ...ev, name: newName } : ev
      ),
    }));
    showToast(`已重命名为「${newName}」`);
  };

  const handleSaveStartDate = (startDate: string | undefined) => {
    if (!startDateTarget) return;
    const targetId = startDateTarget.id;
    setData((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === targetId
          ? startDate
            ? { ...ev, startDate }
            : { id: ev.id, name: ev.name, createdAt: ev.createdAt, records: ev.records }
          : ev
      ),
    }));
    setStartDateTarget(null);
    showToast(startDate ? `已设置起始日为 ${startDate}` : '已清除起始日');
  };

  // Record CRUD
  const openQuickRecord = (mode: 'today' | 'backfill', targetDate?: string) => {
    if (!activeEvent) {
      setHabitManagerOpen(true);
      return;
    }
    setEditingRecord(null);
    setRecordInitialDate(targetDate ?? null);
    setRecordSheetMode(mode);
    setRecordSheetOpen(true);
  };

  const openEditRecord = (record: SlipRecord) => {
    setEditingRecord(record);
    setRecordInitialDate(null);
    setRecordSheetMode('edit');
    setRecordSheetOpen(true);
  };

  const handleSubmitRecord = ({
    date,
    reason,
    recordId,
  }: {
    date: string;
    reason: string;
    recordId?: string;
  }) => {
    if (!activeEvent) return;
    const now = Date.now();

    if (recordId) {
      setData((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === activeEvent.id
            ? {
                ...ev,
                records: ev.records.map((r) =>
                  r.id === recordId ? { ...r, date, reason, updatedAt: now } : r
                ),
              }
            : ev
        ),
      }));
      setRecordSheetOpen(false);
      setEditingRecord(null);
      showToast('已保存修改');
      return;
    }

    const newRecord: SlipRecord = {
      id: generateId('rec'),
      date,
      reason,
      createdAt: now,
    };

    setData((prev) => ({
      ...prev,
      events: prev.events.map((ev) =>
        ev.id === activeEvent.id
          ? { ...ev, records: [newRecord, ...ev.records] }
          : ev
      ),
    }));
    setRecordSheetOpen(false);
    showToast(date === todayYmd ? '已记录今日发生' : `已补录 ${date} 记录`);
  };

  // Backup & Restore
  const handleExportBackup = () => {
    const filename = downloadBackupJson(data);
    showToast(`备份已导出：${filename}`);
  };

  const handleInstallPwa = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      showToast('正在添加到主屏幕');
    }
  };

  // Execute confirmed destructive action
  const executePendingConfirm = () => {
    if (!pendingConfirm) return;

    if (pendingConfirm.kind === 'delete-record' && activeEvent) {
      const targetId = pendingConfirm.record.id;
      setData((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === activeEvent.id
            ? { ...ev, records: ev.records.filter((r) => r.id !== targetId) }
            : ev
        ),
      }));
      showToast('已删除该条记录');
    } else if (pendingConfirm.kind === 'delete-event') {
      const target = pendingConfirm.event;
      setData((prev) => {
        const remaining = prev.events.filter((ev) => ev.id !== target.id);
        const nextActiveId =
          prev.activeEventId === target.id
            ? (remaining[0]?.id ?? '')
            : prev.activeEventId;
        return {
          ...prev,
          activeEventId: nextActiveId,
          events: remaining,
        };
      });
      showToast(`已删除「${target.name}」`);
    } else if (pendingConfirm.kind === 'clear-current') {
      const target = pendingConfirm.event;
      setData((prev) => ({
        ...prev,
        events: prev.events.map((ev) =>
          ev.id === target.id ? { ...ev, records: [] } : ev
        ),
      }));
      setSettingsOpen(false);
      showToast(`已清空「${target.name}」的全部记录`);
    } else if (pendingConfirm.kind === 'import-backup') {
      const { backup } = pendingConfirm;
      setData(backup.data);
      setSettingsOpen(false);
      showToast(`已恢复 ${backup.eventCount} 个事件、${backup.recordCount} 条记录`);
    }

    setPendingConfirm(null);
  };

  const confirmDialogProps = useMemo(() => {
    if (!pendingConfirm) return null;
    switch (pendingConfirm.kind) {
      case 'delete-record':
        return {
          title: '删除这条记录？',
          description: `将永久移除 ${pendingConfirm.record.date} 的记录，统计数据会随之重新计算。`,
          confirmLabel: '删除',
          tone: 'danger' as const,
        };
      case 'delete-event':
        return {
          title: `删除「${pendingConfirm.event.name}」？`,
          description:
            pendingConfirm.event.records.length > 0
              ? `该事件下的 ${pendingConfirm.event.records.length} 条历史记录将一并删除且不可撤销，建议先导出备份。`
              : '删除后不可撤销，确认移除该克制事件？',
          confirmLabel: '确认删除',
          tone: 'danger' as const,
        };
      case 'clear-current':
        return {
          title: `清空「${pendingConfirm.event.name}」的记录？`,
          description: `将清除全部 ${pendingConfirm.event.records.length} 条历史记录并重置统计（保留事件本身），此操作不可撤销。`,
          confirmLabel: '确认清空',
          tone: 'danger' as const,
        };
      case 'import-backup':
        return {
          title: '确认覆盖现有数据？',
          description: `即将恢复 ${pendingConfirm.backup.eventCount} 个习惯事件、共 ${pendingConfirm.backup.recordCount} 条历史记录。导入后将完整替换当前浏览器中的现有数据。`,
          confirmLabel: '确认恢复',
          tone: 'primary' as const,
        };
    }
  }, [pendingConfirm]);

  return (
    <div className="min-h-[100dvh] bg-[#ECECE7] dark:bg-[#050607]">
      {/* Mobile-first S23 Ultra proportioned app shell */}
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-[440px] flex-col bg-[#F7F7F5] shadow-[0_0_50px_rgba(0,0,0,0.06)] dark:bg-[#0B0D0E] dark:shadow-[0_0_60px_rgba(0,0,0,0.65)]">
        {/* Sticky Minimal Header */}
        <header className="safe-top sticky top-0 z-20 bg-[#F7F7F5]/88 backdrop-blur-md dark:bg-[#0B0D0E]/88">
          <div className="flex items-center justify-between px-4 pb-2">
            <div className="flex items-baseline gap-2">
              <h1 className="text-[19px] font-bold tracking-tight text-zinc-950 dark:text-white">
                克制
              </h1>
              <span className="text-[12px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
                {todayHeaderLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHabitManagerOpen(true)}
                aria-label="管理习惯事件"
                className="flex h-9 items-center gap-1.5 rounded-full border border-black/[0.06] bg-white px-3 text-[12.5px] font-medium text-zinc-700 transition active:scale-95 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#14171A] dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Layers className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
                <span>事件</span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="设置与数据备份"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.06] bg-white text-zinc-700 transition active:scale-95 hover:bg-zinc-50 dark:border-white/[0.08] dark:bg-[#14171A] dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Settings2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Horizontal Habit Switcher Pills */}
          {data.events.length > 0 && (
            <HabitSwitcher
              events={data.events}
              activeEventId={activeEvent?.id ?? ''}
              onSelect={handleSelectEvent}
              onOpenManager={() => setHabitManagerOpen(true)}
            />
          )}
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-2 pb-32">
          {activeEvent && stats ? (
            <>
              <StatsDashboard
                event={activeEvent}
                stats={stats}
                onOpenStartDate={() => setStartDateTarget(activeEvent)}
              />

              <MonthCalendar
                habitId={activeEvent.id}
                habitName={activeEvent.name}
                records={activeEvent.records}
                todayYmd={todayYmd}
                onAddForDate={(ymd) =>
                  openQuickRecord(ymd === todayYmd ? 'today' : 'backfill', ymd)
                }
                onEditRecord={openEditRecord}
                onDeleteRecord={(record) =>
                  setPendingConfirm({ kind: 'delete-record', record })
                }
              />

              <Timeline
                habitName={activeEvent.name}
                records={sortedRecords}
                gaps={recordGaps}
                todayYmd={todayYmd}
                onEdit={openEditRecord}
                onDelete={(record) =>
                  setPendingConfirm({ kind: 'delete-record', record })
                }
              />
            </>
          ) : (
            <div className="mt-10 flex flex-col items-center rounded-3xl border border-black/[0.06] bg-white px-6 py-12 text-center shadow-xs dark:border-white/[0.07] dark:bg-[#14171A]">
              <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                <Plus className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-[17px] font-semibold text-zinc-900 dark:text-zinc-100">
                暂无克制事件
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                创建一个你想克制的习惯（如喝饮料、熬夜、吃宵夜），开始记录与复盘。
              </p>
              <button
                type="button"
                onClick={() => setHabitManagerOpen(true)}
                className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-2xl bg-zinc-900 px-5 text-[14px] font-medium text-white transition active:scale-95 dark:bg-zinc-100 dark:text-zinc-950"
              >
                <Plus className="h-4 w-4" />
                新建克制事件
              </button>
            </div>
          )}
        </main>

        {/* Bottom Fixed One-Handed Thumb Action Bar (Optimized for S23 Ultra) */}
        {activeEvent && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center">
            <div className="safe-bottom pointer-events-auto w-full max-w-[440px] bg-gradient-to-t from-[#F7F7F5] via-[#F7F7F5]/95 to-transparent px-4 pt-6 dark:from-[#0B0D0E] dark:via-[#0B0D0E]/95">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openQuickRecord('backfill')}
                  aria-label="补录过去日期"
                  className="flex h-14 shrink-0 items-center justify-center gap-1.5 rounded-[20px] border border-black/[0.08] bg-white px-4 text-[14px] font-medium text-zinc-700 shadow-sm transition active:scale-[0.97] hover:bg-zinc-50 dark:border-white/[0.1] dark:bg-[#171B1F] dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <CalendarPlus className="h-4.5 w-4.5 text-zinc-500 dark:text-zinc-400" />
                  <span>补录</span>
                </button>

                <button
                  type="button"
                  onClick={() => openQuickRecord('today')}
                  className="flex h-14 flex-1 items-center justify-center gap-2 rounded-[20px] bg-zinc-900 px-5 text-[15.5px] font-semibold text-white shadow-[0_10px_24px_rgba(0,0,0,0.16)] transition active:scale-[0.98] hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:shadow-[0_10px_28px_rgba(0,0,0,0.5)] dark:hover:bg-white"
                >
                  <Plus className="h-5 w-5 stroke-[2.4]" />
                  <span className="truncate">
                    记录今日「{activeEvent.name}」
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast Pill Notification */}
        {toast && (
          <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4">
            <div className="animate-dialog-pop max-w-[340px] truncate rounded-full bg-zinc-900/92 px-4 py-2 text-[13px] font-medium text-white shadow-lg backdrop-blur-md dark:bg-zinc-100/95 dark:text-zinc-950">
              {toast}
            </div>
          </div>
        )}

        {/* Sheets & Confirmations */}
        <RecordSheet
          open={recordSheetOpen}
          mode={recordSheetMode}
          habitName={activeEvent?.name ?? ''}
          todayYmd={todayYmd}
          initialDate={recordInitialDate}
          editingRecord={editingRecord}
          onClose={() => {
            setRecordSheetOpen(false);
            setEditingRecord(null);
            setRecordInitialDate(null);
          }}
          onSubmit={handleSubmitRecord}
        />

        <StartDateSheet
          open={startDateTarget !== null}
          habitName={startDateTarget?.name ?? ''}
          currentStartDate={startDateTarget?.startDate}
          todayYmd={todayYmd}
          onClose={() => setStartDateTarget(null)}
          onSave={handleSaveStartDate}
        />

        <HabitManagerSheet
          open={habitManagerOpen}
          events={data.events}
          activeEventId={activeEvent?.id ?? ''}
          onClose={() => setHabitManagerOpen(false)}
          onSelect={handleSelectEvent}
          onCreate={handleCreateEvent}
          onRename={handleRenameEvent}
          onRequestDelete={(event) =>
            setPendingConfirm({ kind: 'delete-event', event })
          }
          onEditStartDate={(event) => {
            setHabitManagerOpen(false);
            setStartDateTarget(event);
          }}
        />

        <SettingsSheet
          open={settingsOpen}
          themeMode={themeMode}
          onChangeTheme={setThemeMode}
          totalEvents={data.events.length}
          totalRecords={totalRecords}
          activeEvent={activeEvent}
          canInstallPwa={canInstall}
          isStandalone={isStandalone}
          onInstallPwa={handleInstallPwa}
          onExportBackup={handleExportBackup}
          onSelectImportBackup={(backup) =>
            setPendingConfirm({ kind: 'import-backup', backup })
          }
          onRequestClearCurrent={() => {
            if (!activeEvent) return;
            setPendingConfirm({ kind: 'clear-current', event: activeEvent });
          }}
          onClose={() => setSettingsOpen(false)}
        />

        <ConfirmDialog
          open={confirmDialogProps !== null}
          title={confirmDialogProps?.title ?? ''}
          description={confirmDialogProps?.description ?? ''}
          confirmLabel={confirmDialogProps?.confirmLabel}
          tone={confirmDialogProps?.tone}
          onConfirm={executePendingConfirm}
          onCancel={() => setPendingConfirm(null)}
        />
      </div>
    </div>
  );
}

export default App;
