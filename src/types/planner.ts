export type SchoolShift = '1-smena' | '2-smena';

export type SubjectColor =
  | 'blue'
  | 'sky'
  | 'indigo'
  | 'teal'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'violet';

export type ReminderLeadMinutes = 5 | 10 | 15 | 30;

export type AppTab = 'dashboard' | 'timetable' | 'calendar' | 'exams' | 'subjects';

export interface StudentProfile {
  uid: string;
  fullName: string;
  email: string;
  grade: number; // 1..11 (sinf)
  shift: SchoolShift;
  schoolName?: string;
  lessonReminderMinutes: ReminderLeadMinutes;
  examRemindersEnabled: boolean;
  browserNotificationsEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  ownerId: string;
  name: string;
  color: SubjectColor;
  teacher?: string;
  room?: string;
  createdAt?: unknown;
}

export interface Lesson {
  id: string;
  ownerId: string;
  subjectId: string;
  subjectName: string;
  subjectColor: SubjectColor;
  dayOfWeek: number; // 1 = Dushanba ... 6 = Shanba
  period: number; // 1..8
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  room?: string;
  teacher?: string;
  note?: string;
  createdAt?: unknown;
}

export interface Exam {
  id: string;
  ownerId: string;
  subjectId?: string;
  subjectName: string;
  subjectColor: SubjectColor;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  room?: string;
  notes?: string;
  remind7Days: boolean;
  remind3Days: boolean;
  remind1Day: boolean;
  createdAt?: unknown;
}

export interface ActiveReminder {
  id: string;
  type: 'lesson' | 'exam-7d' | 'exam-3d' | 'exam-1d' | 'exam-today';
  priority: 'high' | 'medium' | 'normal';
  title: string;
  subtitle: string;
  timeLabel: string;
  targetTab: AppTab;
  color: SubjectColor;
}

export const SUBJECT_COLORS: Record<
  SubjectColor,
  {
    label: string;
    dot: string;
    softBg: string;
    softText: string;
    border: string;
    bar: string;
  }
> = {
  blue: {
    label: "Ko'k",
    dot: 'bg-blue-600',
    softBg: 'bg-blue-50',
    softText: 'text-blue-700',
    border: 'border-blue-200',
    bar: 'bg-blue-600',
  },
  sky: {
    label: 'Moviy',
    dot: 'bg-sky-500',
    softBg: 'bg-sky-50',
    softText: 'text-sky-700',
    border: 'border-sky-200',
    bar: 'bg-sky-500',
  },
  indigo: {
    label: 'To‘q ko‘k',
    dot: 'bg-indigo-600',
    softBg: 'bg-indigo-50',
    softText: 'text-indigo-700',
    border: 'border-indigo-200',
    bar: 'bg-indigo-600',
  },
  teal: {
    label: 'Feruza',
    dot: 'bg-teal-600',
    softBg: 'bg-teal-50',
    softText: 'text-teal-700',
    border: 'border-teal-200',
    bar: 'bg-teal-600',
  },
  emerald: {
    label: 'Yashil',
    dot: 'bg-emerald-600',
    softBg: 'bg-emerald-50',
    softText: 'text-emerald-700',
    border: 'border-emerald-200',
    bar: 'bg-emerald-600',
  },
  amber: {
    label: 'Sariq',
    dot: 'bg-amber-500',
    softBg: 'bg-amber-50',
    softText: 'text-amber-700',
    border: 'border-amber-200',
    bar: 'bg-amber-500',
  },
  rose: {
    label: 'Qizil',
    dot: 'bg-rose-500',
    softBg: 'bg-rose-50',
    softText: 'text-rose-700',
    border: 'border-rose-200',
    bar: 'bg-rose-500',
  },
  violet: {
    label: 'Binafsha',
    dot: 'bg-violet-600',
    softBg: 'bg-violet-50',
    softText: 'text-violet-700',
    border: 'border-violet-200',
    bar: 'bg-violet-600',
  },
};

export const STARTER_SUBJECTS: Array<{
  name: string;
  color: SubjectColor;
  room: string;
}> = [
  { name: 'Matematika', color: 'blue', room: '204-xona' },
  { name: 'Ona tili va adabiyot', color: 'sky', room: '108-xona' },
  { name: 'Ingliz tili', color: 'indigo', room: '302-xona' },
  { name: 'Fizika', color: 'teal', room: '215-xona' },
  { name: 'Tarix', color: 'amber', room: '112-xona' },
  { name: 'Informatika', color: 'violet', room: '305-xona' },
];
