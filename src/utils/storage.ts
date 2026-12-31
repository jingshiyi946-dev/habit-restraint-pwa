import type { AppData, BackupPayload, HabitEvent, SlipRecord, ThemeMode } from '../types';
import { getTodayYmd, isValidYmd } from './date';

export const DATA_STORAGE_KEY = 'habit_restraint_data_v1';
export const THEME_STORAGE_KEY = 'habit_restraint_theme_v1';

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultAppData(): AppData {
  const defaultEvent: HabitEvent = {
    id: 'habit_default_drink',
    name: '喝饮料',
    createdAt: Date.now(),
    records: [],
  };
  return {
    version: 1,
    activeEventId: defaultEvent.id,
    events: [defaultEvent],
  };
}

function sanitizeRecord(raw: unknown): SlipRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidYmd(obj.date)) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim()
      : generateId('rec');
  const reason = typeof obj.reason === 'string' ? obj.reason.trim().slice(0, 300) : '';
  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
      ? obj.createdAt
      : Date.now();
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt)
      ? obj.updatedAt
      : undefined;

  return {
    id,
    date: obj.date,
    reason,
    createdAt,
    ...(updatedAt !== undefined ? { updatedAt } : {}),
  };
}

function sanitizeEvent(raw: unknown): HabitEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 30) : '';
  if (!name) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim().length > 0
      ? obj.id.trim()
      : generateId('habit');
  const createdAt =
    typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
      ? obj.createdAt
      : Date.now();
  const startDate = isValidYmd(obj.startDate) ? obj.startDate : undefined;

  const rawRecords = Array.isArray(obj.records) ? obj.records : [];
  const seenRecordIds = new Set<string>();
  const records: SlipRecord[] = [];
  for (const item of rawRecords) {
    const clean = sanitizeRecord(item);
    if (!clean) continue;
    let finalId = clean.id;
    while (seenRecordIds.has(finalId)) {
      finalId = generateId('rec');
    }
    seenRecordIds.add(finalId);
    records.push({ ...clean, id: finalId });
  }

  return {
    id,
    name,
    createdAt,
    ...(startDate ? { startDate } : {}),
    records,
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultAppData();
      saveAppData(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || !Array.isArray(parsed.events)) {
      return createDefaultAppData();
    }
    const events: HabitEvent[] = [];
    const seenIds = new Set<string>();
    for (const ev of parsed.events) {
      const clean = sanitizeEvent(ev);
      if (!clean) continue;
      let finalId = clean.id;
      while (seenIds.has(finalId)) {
        finalId = generateId('habit');
      }
      seenIds.add(finalId);
      events.push({ ...clean, id: finalId });
    }

    if (events.length === 0) {
      return {
        version: 1,
        activeEventId: '',
        events: [],
      };
    }

    const activeEventId =
      typeof parsed.activeEventId === 'string' && seenIds.has(parsed.activeEventId)
        ? parsed.activeEventId
        : events[0].id;

    return {
      version: 1,
      activeEventId,
      events,
    };
  } catch {
    return createDefaultAppData();
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

export function loadThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === 'light' || stored === 'dark' || stored === 'system') {
      return stored;
    }
  } catch {
    // ignore
  }
  return 'system';
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore
  }
}

export function createBackupPayload(data: AppData): BackupPayload {
  return {
    app: 'habit-restraint-pwa',
    version: 1,
    exportedAt: new Date().toISOString(),
    activeEventId: data.activeEventId,
    events: data.events,
  };
}

export function downloadBackupJson(data: AppData): string {
  const payload = createBackupPayload(data);
  const json = JSON.stringify(payload, null, 2);
  const filename = `habit-restraint-backup-${getTodayYmd()}.json`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

export type BackupParseResult =
  | {
      ok: true;
      data: AppData;
      eventCount: number;
      recordCount: number;
      exportedAt: string | null;
    }
  | {
      ok: false;
      error: string;
    };

export function parseAndValidateBackup(rawText: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: '文件不是有效的 JSON 格式，请检查是否选错文件。' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: '备份文件内容格式不正确。' };
  }

  const obj = parsed as Record<string, unknown>;
  if (!Array.isArray(obj.events)) {
    return { ok: false, error: '未在备份文件中找到有效的习惯事件列表（events）。' };
  }

  const events: HabitEvent[] = [];
  const seenIds = new Set<string>();
  for (const rawEv of obj.events) {
    const clean = sanitizeEvent(rawEv);
    if (!clean) continue;
    let finalId = clean.id;
    while (seenIds.has(finalId)) {
      finalId = generateId('habit');
    }
    seenIds.add(finalId);
    events.push({ ...clean, id: finalId });
  }

  if (events.length === 0) {
    return { ok: false, error: '备份文件中没有可恢复的有效习惯数据。' };
  }

  const activeEventId =
    typeof obj.activeEventId === 'string' && seenIds.has(obj.activeEventId)
      ? obj.activeEventId
      : events[0].id;

  const recordCount = events.reduce((acc, ev) => acc + ev.records.length, 0);
  const exportedAt = typeof obj.exportedAt === 'string' ? obj.exportedAt : null;

  return {
    ok: true,
    data: {
      version: 1,
      activeEventId,
      events,
    },
    eventCount: events.length,
    recordCount,
    exportedAt,
  };
}
