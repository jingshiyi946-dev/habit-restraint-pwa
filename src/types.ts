export interface SlipRecord {
  id: string;
  /** Local calendar date in YYYY-MM-DD format */
  date: string;
  /** Optional reason/note */
  reason: string;
  createdAt: number;
  updatedAt?: number;
}

export interface HabitEvent {
  id: string;
  name: string;
  /** Optional restraint start date in YYYY-MM-DD format (used when there are no slip records yet) */
  startDate?: string;
  createdAt: number;
  records: SlipRecord[];
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppData {
  version: 1;
  activeEventId: string;
  events: HabitEvent[];
}

export interface BackupPayload {
  app: 'habit-restraint-pwa';
  version: 1;
  exportedAt: string;
  activeEventId: string;
  events: HabitEvent[];
}

export const QUICK_REASON_TAGS = ['嘴馋', '解压', '口渴', '聚餐', '犯困', '无聊'] as const;

export const PRESET_HABIT_SUGGESTIONS = [
  '喝饮料',
  '熬夜',
  '吃宵夜',
  '刷短视频',
  '点外卖',
  '抽烟',
] as const;
