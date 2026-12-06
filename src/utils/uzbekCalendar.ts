import { SchoolShift } from '../types/planner';

export const UZ_WEEKDAYS = [
  { id: 1, name: 'Dushanba', short: 'Du' },
  { id: 2, name: 'Seshanba', short: 'Se' },
  { id: 3, name: 'Chorshanba', short: 'Ch' },
  { id: 4, name: 'Payshanba', short: 'Pa' },
  { id: 5, name: 'Juma', short: 'Ju' },
  { id: 6, name: 'Shanba', short: 'Sh' },
] as const;

export const UZ_ALL_WEEKDAYS_SHORT = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'] as const;

export const UZ_MONTHS = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
] as const;

export const UZ_MONTHS_LOWER = [
  'yanvar',
  'fevral',
  'mart',
  'aprel',
  'may',
  'iyun',
  'iyul',
  'avgust',
  'sentabr',
  'oktabr',
  'noyabr',
  'dekabr',
] as const;

export const SHIFT_PERIOD_TIMES: Record<
  SchoolShift,
  Record<number, { startTime: string; endTime: string }>
> = {
  '1-smena': {
    1: { startTime: '08:00', endTime: '08:45' },
    2: { startTime: '08:50', endTime: '09:35' },
    3: { startTime: '09:40', endTime: '10:25' },
    4: { startTime: '10:40', endTime: '11:25' },
    5: { startTime: '11:30', endTime: '12:15' },
    6: { startTime: '12:20', endTime: '13:05' },
    7: { startTime: '13:10', endTime: '13:55' },
    8: { startTime: '14:00', endTime: '14:45' },
  },
  '2-smena': {
    1: { startTime: '13:30', endTime: '14:15' },
    2: { startTime: '14:20', endTime: '15:05' },
    3: { startTime: '15:10', endTime: '15:55' },
    4: { startTime: '16:05', endTime: '16:50' },
    5: { startTime: '16:55', endTime: '17:40' },
    6: { startTime: '17:45', endTime: '18:30' },
    7: { startTime: '18:35', endTime: '19:20' },
    8: { startTime: '19:25', endTime: '20:10' },
  },
};

export function getDefaultTimesForPeriod(shift: SchoolShift, period: number) {
  return SHIFT_PERIOD_TIMES[shift][period] || SHIFT_PERIOD_TIMES[shift][1];
}

/**
 * Returns 1 (Dushanba) .. 6 (Shanba), or 7 (Yakshanba)
 */
export function getIsoWeekday(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

export function getWeekdayNameUz(isoDay: number): string {
  if (isoDay === 7) return 'Yakshanba';
  return UZ_WEEKDAYS.find((d) => d.id === isoDay)?.name || 'Dushanba';
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function formatUzDateFull(date: Date): string {
  const day = date.getDate();
  const month = UZ_MONTHS_LOWER[date.getMonth()];
  const weekday = getWeekdayNameUz(getIsoWeekday(date));
  return `${day}-${month}, ${weekday}`;
}

export function formatUzDateShort(dateStr: string): string {
  const date = parseDateKey(dateStr);
  const day = date.getDate();
  const month = UZ_MONTHS_LOWER[date.getMonth()];
  return `${day}-${month}`;
}

export function formatUzDateWithYear(dateStr: string): string {
  const date = parseDateKey(dateStr);
  return `${date.getDate()}-${UZ_MONTHS_LOWER[date.getMonth()]} ${date.getFullYear()}`;
}

export function getDaysDifference(fromDate: Date, targetDateStr: string): number {
  const start = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate(),
    0,
    0,
    0,
    0
  );
  const target = parseDateKey(targetDateStr);
  const diffMs = target.getTime() - start.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatCountdownDaysUz(daysUntil: number): string {
  if (daysUntil < 0) return `${Math.abs(daysUntil)} kun avval o'tgan`;
  if (daysUntil === 0) return 'Bugun';
  if (daysUntil === 1) return 'Ertaga (1 kun qoldi)';
  return `${daysUntil} kun qoldi`;
}

export function getTomorrowDate(now: Date): Date {
  const next = new Date(now);
  next.setDate(now.getDate() + 1);
  return next;
}

export function getMonthGridDays(year: number, monthIndex: number): Array<{
  date: Date;
  dateKey: string;
  isCurrentMonth: boolean;
}> {
  const firstDay = new Date(year, monthIndex, 1);
  const startIso = getIsoWeekday(firstDay); // 1 (Mon) .. 7 (Sun)
  const leadingDays = startIso - 1;

  const gridStart = new Date(year, monthIndex, 1 - leadingDays);
  const cells: Array<{ date: Date; dateKey: string; isCurrentMonth: boolean }> = [];

  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      date: cellDate,
      dateKey: toDateKey(cellDate),
      isCurrentMonth: cellDate.getMonth() === monthIndex,
    });
  }

  return cells;
}
