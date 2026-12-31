import { useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { HabitEvent, ThemeMode } from '../types';
import { parseAndValidateBackup, type BackupParseResult } from '../utils/storage';
import { BottomSheet } from './BottomSheet';

interface SettingsSheetProps {
  open: boolean;
  themeMode: ThemeMode;
  onChangeTheme: (mode: ThemeMode) => void;
  totalEvents: number;
  totalRecords: number;
  activeEvent: HabitEvent | null;
  canInstallPwa: boolean;
  isStandalone: boolean;
  onInstallPwa: () => void;
  onExportBackup: () => void;
  onSelectImportBackup: (
    parsed: Extract<BackupParseResult, { ok: true }>
  ) => void;
  onRequestClearCurrent: () => void;
  onClose: () => void;
}

export function SettingsSheet({
  open,
  themeMode,
  onChangeTheme,
  totalEvents,
  totalRecords,
  activeEvent,
  canInstallPwa,
  isStandalone,
  onInstallPwa,
  onExportBackup,
  onSelectImportBackup,
  onRequestClearCurrent,
  onClose,
}: SettingsSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string>('');

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError('');

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackup(content);
      if (!result.ok) {
        setImportError(result.error);
        return;
      }
      onSelectImportBackup(result);
    };
    reader.onerror = () => {
      setImportError('读取文件失败，请重试。');
    };
    reader.readAsText(file, 'utf-8');
  };

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Monitor }[] = [
    { value: 'system', label: '跟随系统', icon: Monitor },
    { value: 'light', label: '浅色', icon: Sun },
    { value: 'dark', label: '深色', icon: Moon },
  ];

  return (
    <BottomSheet
      open={open}
      onClose={() => {
        setImportError('');
        onClose();
      }}
      title="设置与数据管理"
      subtitle="全部记录实时保存在本机浏览器，建议定期导出 JSON 备份"
    >
      <div className="space-y-5">
        {/* Theme Selector */}
        <div>
          <div className="mb-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
            外观模式
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F7F7F5] p-1 dark:bg-white/[0.04]">
            {themeOptions.map((opt) => {
              const Icon = opt.icon;
              const selected = themeMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeTheme(opt.value)}
                  className={`flex h-9.5 items-center justify-center gap-1.5 rounded-xl text-[13px] font-medium transition ${
                    selected
                      ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-white'
                      : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Data Backup & Restore */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              数据备份与恢复
            </span>
            <span className="inline-flex items-center gap-1 text-[11.5px] tabular-nums text-zinc-400 dark:text-zinc-500">
              <HardDrive className="h-3 w-3" />
              {totalEvents} 个事件 · {totalRecords} 条记录
            </span>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex w-full items-center justify-between rounded-2xl border border-black/[0.06] bg-[#F7F7F5] px-4 py-3.5 text-left transition active:scale-[0.985] hover:bg-zinc-100 dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <Download className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                    导出备份（JSON）
                  </div>
                  <div className="text-[12px] text-zinc-500 dark:text-zinc-400">
                    一键下载全部事件与历史记录文件
                  </div>
                </div>
              </div>
            </button>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-between rounded-2xl border border-black/[0.06] bg-[#F7F7F5] px-4 py-3.5 text-left transition active:scale-[0.985] hover:bg-zinc-100 dark:border-white/[0.07] dark:bg-white/[0.04] dark:hover:bg-white/[0.07]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-zinc-200/75 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    <Upload className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-zinc-900 dark:text-zinc-100">
                      导入恢复（JSON）
                    </div>
                    <div className="text-[12px] text-zinc-500 dark:text-zinc-400">
                      上传备份文件完整恢复（需二次确认）
                    </div>
                  </div>
                </div>
              </button>

              {importError && (
                <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-[12.5px] text-rose-600 dark:bg-rose-500/12 dark:text-rose-300">
                  {importError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Danger Zone: Clear Current Event Records */}
        {activeEvent && (
          <div>
            <div className="mb-2 text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
              当前事件数据清理
            </div>
            <button
              type="button"
              disabled={activeEvent.records.length === 0}
              onClick={onRequestClearCurrent}
              className="flex w-full items-center justify-between rounded-2xl border border-rose-500/20 bg-rose-50/60 px-4 py-3.5 text-left transition active:scale-[0.985] enabled:hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-500/20 dark:bg-rose-500/[0.08] dark:enabled:hover:bg-rose-500/[0.13]"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9.5 w-9.5 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                  <Trash2 className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-rose-700 dark:text-rose-300">
                    清空当前事件记录
                  </div>
                  <div className="text-[12px] text-rose-600/80 dark:text-rose-300/75">
                    {activeEvent.records.length > 0
                      ? `清空「${activeEvent.name}」的 ${activeEvent.records.length} 条记录（保留事件）`
                      : `「${activeEvent.name}」暂无可清空的历史记录`}
                  </div>
                </div>
              </div>
            </button>
          </div>
        )}

        {/* PWA Home Screen Guidance */}
        <div className="rounded-2xl border border-black/[0.05] bg-[#F7F7F5] p-3.5 dark:border-white/[0.06] dark:bg-white/[0.03]">
          <div className="flex items-start gap-2.5">
            {isStandalone ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 dark:text-zinc-400" />
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-medium text-zinc-800 dark:text-zinc-200">
                {isStandalone ? '已以全屏独立应用运行' : '添加到手机主屏幕'}
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                {isStandalone
                  ? '离线断网亦可正常打开和记录，数据保存在本地浏览器存储中。'
                  : '在三星浏览器或 Chrome 菜单中选择「添加到主屏幕」，即可无地址栏全屏体验。'}
              </p>
              {canInstallPwa && !isStandalone && (
                <button
                  type="button"
                  onClick={onInstallPwa}
                  className="mt-2.5 inline-flex h-8.5 items-center rounded-xl bg-zinc-900 px-3.5 text-[12.5px] font-medium text-white transition active:scale-95 dark:bg-zinc-100 dark:text-zinc-950"
                >
                  立即安装到主屏幕
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
