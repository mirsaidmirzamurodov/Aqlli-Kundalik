import { ActiveReminder, Exam, Lesson, StudentProfile } from '../types/planner';
import {
  formatUzDateShort,
  getDaysDifference,
  getIsoWeekday,
  timeToMinutes,
  toDateKey,
} from './uzbekCalendar';

export interface LessonStatus {
  currentLesson: Lesson | null;
  nextLesson: Lesson | null;
  minutesRemainingInCurrent: number;
  minutesUntilNext: number;
  allFinishedToday: boolean;
}

export function computeTodayLessonStatus(lessons: Lesson[], now: Date): LessonStatus {
  const todayIso = getIsoWeekday(now);
  if (todayIso === 7) {
    return {
      currentLesson: null,
      nextLesson: null,
      minutesRemainingInCurrent: 0,
      minutesUntilNext: 0,
      allFinishedToday: false,
    };
  }

  const todayLessons = lessons
    .filter((l) => l.dayOfWeek === todayIso)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  if (todayLessons.length === 0) {
    return {
      currentLesson: null,
      nextLesson: null,
      minutesRemainingInCurrent: 0,
      minutesUntilNext: 0,
      allFinishedToday: false,
    };
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let currentLesson: Lesson | null = null;
  let nextLesson: Lesson | null = null;

  for (const lesson of todayLessons) {
    const start = timeToMinutes(lesson.startTime);
    const end = timeToMinutes(lesson.endTime);

    if (nowMinutes >= start && nowMinutes < end) {
      currentLesson = lesson;
    } else if (nowMinutes < start && !nextLesson) {
      nextLesson = lesson;
    }
  }

  const lastEnd = timeToMinutes(todayLessons[todayLessons.length - 1].endTime);
  const allFinishedToday = !currentLesson && !nextLesson && nowMinutes >= lastEnd;

  return {
    currentLesson,
    nextLesson,
    minutesRemainingInCurrent: currentLesson
      ? Math.max(1, timeToMinutes(currentLesson.endTime) - nowMinutes)
      : 0,
    minutesUntilNext: nextLesson
      ? Math.max(1, timeToMinutes(nextLesson.startTime) - nowMinutes)
      : 0,
    allFinishedToday,
  };
}

export function computeActiveReminders(
  profile: StudentProfile | null,
  lessons: Lesson[],
  exams: Exam[],
  now: Date
): ActiveReminder[] {
  const reminders: ActiveReminder[] = [];
  const leadMinutes = profile?.lessonReminderMinutes ?? 15;
  const examRemindersOn = profile?.examRemindersEnabled ?? true;

  // 1. Lesson reminders (upcoming lesson within reminder window)
  const todayIso = getIsoWeekday(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  if (todayIso !== 7) {
    const todayLessons = lessons
      .filter((l) => l.dayOfWeek === todayIso)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    for (const lesson of todayLessons) {
      const start = timeToMinutes(lesson.startTime);
      const diff = start - nowMinutes;
      if (diff > 0 && diff <= leadMinutes) {
        reminders.push({
          id: `lesson-${toDateKey(now)}-${lesson.id}`,
          type: 'lesson',
          priority: diff <= 5 ? 'high' : 'medium',
          title: `${lesson.subjectName} darsi ${diff} daqiqadan so'ng`,
          subtitle: lesson.room
            ? `${lesson.period}-dars · ${lesson.room}`
            : `${lesson.period}-dars · ${lesson.startTime}–${lesson.endTime}`,
          timeLabel: lesson.startTime,
          targetTab: 'timetable',
          color: lesson.subjectColor,
        });
      }
    }
  }

  // 2. Exam reminders (7 days, 3 days, 1 day before + today)
  if (examRemindersOn) {
    const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));
    for (const exam of sortedExams) {
      const daysUntil = getDaysDifference(now, exam.date);

      if (daysUntil === 0) {
        reminders.push({
          id: `exam-today-${exam.id}`,
          type: 'exam-today',
          priority: 'high',
          title: `Bugun imtihon: ${exam.subjectName}`,
          subtitle: `${exam.title} · Soat ${exam.time}${exam.room ? ` · ${exam.room}` : ''}`,
          timeLabel: 'Bugun',
          targetTab: 'exams',
          color: exam.subjectColor,
        });
      } else if (daysUntil === 1 && exam.remind1Day) {
        reminders.push({
          id: `exam-1d-${exam.id}`,
          type: 'exam-1d',
          priority: 'high',
          title: `Ertaga imtihon (1 kun qoldi): ${exam.subjectName}`,
          subtitle: `${exam.title} · ${formatUzDateShort(exam.date)}, ${exam.time}`,
          timeLabel: '1 kun qoldi',
          targetTab: 'exams',
          color: exam.subjectColor,
        });
      } else if (daysUntil === 3 && exam.remind3Days) {
        reminders.push({
          id: `exam-3d-${exam.id}`,
          type: 'exam-3d',
          priority: 'medium',
          title: `3 kun qoldi: ${exam.subjectName}`,
          subtitle: `${exam.title} · ${formatUzDateShort(exam.date)}, ${exam.time}`,
          timeLabel: '3 kun qoldi',
          targetTab: 'exams',
          color: exam.subjectColor,
        });
      } else if (daysUntil === 7 && exam.remind7Days) {
        reminders.push({
          id: `exam-7d-${exam.id}`,
          type: 'exam-7d',
          priority: 'normal',
          title: `7 kun qoldi: ${exam.subjectName}`,
          subtitle: `${exam.title} · ${formatUzDateShort(exam.date)}, ${exam.time}`,
          timeLabel: '7 kun qoldi',
          targetTab: 'exams',
          color: exam.subjectColor,
        });
      }
    }
  }

  return reminders;
}

export function dispatchBrowserNotifications(
  reminders: ActiveReminder[],
  uid: string,
  enabled: boolean
): void {
  if (!enabled || typeof window === 'undefined' || !('Notification' in window)) {
    return;
  }
  if (Notification.permission !== 'granted') {
    return;
  }

  const storageKey = `aqlli_kundalik_sent_${uid}`;
  let sentIds: string[] = [];
  try {
    sentIds = JSON.parse(localStorage.getItem(storageKey) || '[]');
  } catch {
    sentIds = [];
  }

  let updated = false;
  for (const reminder of reminders) {
    if (!sentIds.includes(reminder.id)) {
      try {
        new Notification(`Aqlli Kundalik — ${reminder.title}`, {
          body: reminder.subtitle,
          tag: reminder.id,
        });
        sentIds.push(reminder.id);
        updated = true;
      } catch {
        // Ignore browser notification exceptions in restricted iframes
      }
    }
  }

  if (updated) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(sentIds.slice(-100)));
    } catch {
      // Ignore storage quota issues
    }
  }
}
