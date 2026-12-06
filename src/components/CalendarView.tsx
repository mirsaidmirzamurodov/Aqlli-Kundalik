import React, { useState } from 'react';
import {
  BookOpen,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  MapPin,
} from 'lucide-react';
import {
  Exam,
  Lesson,
  SUBJECT_COLORS,
  StudentProfile,
} from '../types/planner';
import {
  UZ_ALL_WEEKDAYS_SHORT,
  UZ_MONTHS,
  formatCountdownDaysUz,
  formatUzDateFull,
  getDaysDifference,
  getIsoWeekday,
  getMonthGridDays,
  parseDateKey,
  timeToMinutes,
  toDateKey,
} from '../utils/uzbekCalendar';

interface CalendarViewProps {
  profile: StudentProfile;
  lessons: Lesson[];
  exams: Exam[];
  now: Date;
  onAddExamForDate: (dateKey: string) => void;
  onEditExam: (exam: Exam) => void;
}

export function CalendarView({
  profile,
  lessons,
  exams,
  now,
  onAddExamForDate,
  onEditExam,
}: CalendarViewProps) {
  const todayKey = toDateKey(now);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const cells = getMonthGridDays(viewYear, viewMonth);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDateKey(todayKey);
  };

  const selectedDateObj = parseDateKey(selectedDateKey);
  const selectedIsoDay = getIsoWeekday(selectedDateObj);
  const selectedDayLessons =
    selectedIsoDay === 7
      ? []
      : lessons
          .filter((l) => l.dayOfWeek === selectedIsoDay)
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const selectedDayExams = exams
    .filter((e) => e.date === selectedDateKey)
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Taqvim</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Istalgan sanani tanlab, shu kundagi darslar va imtihonlarni ko‘ring
          </p>
        </div>

        <button
          type="button"
          onClick={() => onAddExamForDate(selectedDateKey)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Shu kunga imtihon qo‘shish</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar Grid */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              {UZ_MONTHS[viewMonth]} {viewYear}
            </h2>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goToday}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Bugun
              </button>
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Oldingi oy"
                className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Keyingi oy"
                className="min-w-[40px] min-h-[40px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-2">
            {UZ_ALL_WEEKDAYS_SHORT.map((day, index) => (
              <div
                key={day}
                className={`text-center text-xs font-semibold py-1.5 ${
                  index === 6 ? 'text-rose-500' : 'text-slate-400'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((cell) => {
              const dayExams = exams.filter((e) => e.date === cell.dateKey);
              const isoDay = getIsoWeekday(cell.date);
              const hasLessons =
                isoDay !== 7 && lessons.some((l) => l.dayOfWeek === isoDay);
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  className={`min-h-[48px] sm:min-h-[58px] rounded-xl p-1.5 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white'
                      : isToday
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : cell.isCurrentMonth
                      ? 'hover:bg-slate-50 text-slate-900 border border-transparent'
                      : 'text-slate-300 hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <span
                    className={`text-xs sm:text-sm font-semibold tabular-nums ${
                      !cell.isCurrentMonth && !isSelected ? 'text-slate-300' : ''
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>

                  <div className="flex items-center gap-1 min-h-[8px]">
                    {dayExams.length > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-white' : 'bg-rose-500'
                        }`}
                        title={`${dayExams.length} ta imtihon`}
                      />
                    )}
                    {hasLessons && cell.isCurrentMonth && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isSelected ? 'bg-blue-200' : 'bg-blue-400'
                        }`}
                        title="Dars kuni"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              Imtihon kuni
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-400" />
              Darslar bor kun
            </span>
          </div>
        </section>

        {/* Selected Date Agenda */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <p className="text-xs font-semibold text-blue-600">
                Tanlangan sana
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                {formatUzDateFull(selectedDateObj)}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {profile.grade}-sinf · {profile.shift}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onAddExamForDate(selectedDateKey)}
              className="min-h-[40px] px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              + Imtihon
            </button>
          </div>

          {/* Exams on Selected Date */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <GraduationCap className="w-4 h-4 text-rose-500" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Shu kundagi imtihonlar ({selectedDayExams.length})
              </h3>
            </div>

            {selectedDayExams.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                Bu sanada imtihon rejalashtirilmagan.
              </p>
            ) : (
              <div className="space-y-2.5">
                {selectedDayExams.map((exam) => {
                  const color =
                    SUBJECT_COLORS[exam.subjectColor] || SUBJECT_COLORS.blue;
                  const daysUntil = getDaysDifference(now, exam.date);
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => onEditExam(exam)}
                      className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-sm shrink-0 ${color.dot}`}
                          />
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {exam.subjectName}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-rose-600 tabular-nums shrink-0">
                          {formatCountdownDaysUz(daysUntil)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{exam.title}</p>
                      <p className="text-xs text-slate-400 mt-1 tabular-nums">
                        Soat {exam.time}
                        {exam.room ? ` · ${exam.room}` : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Lessons on Selected Weekday */}
          <div className="pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2 mb-3">
              <BookOpen className="w-4 h-4 text-blue-600" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Kunlik dars jadvali ({selectedDayLessons.length})
              </h3>
            </div>

            {selectedIsoDay === 7 ? (
              <p className="text-xs text-slate-500 py-2">
                Yakshanba — dam olish kuni, darslar yo‘q.
              </p>
            ) : selectedDayLessons.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                Bu hafta kuni uchun darslar qo‘shilmagan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {selectedDayLessons.map((lesson) => {
                  const color =
                    SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                  return (
                    <div
                      key={lesson.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-1.5 h-7 rounded-full shrink-0 ${color.bar}`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {lesson.subjectName}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
                            {lesson.period}-dars
                            {lesson.room && (
                              <span className="inline-flex items-center gap-0.5 ml-1.5">
                                · <MapPin className="w-3 h-3 inline" /> {lesson.room}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs text-slate-600 tabular-nums shrink-0 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-400" />
                        {lesson.startTime}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
