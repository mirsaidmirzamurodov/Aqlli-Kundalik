import React from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  Plus,
  Sun,
} from 'lucide-react';
import {
  ActiveReminder,
  AppTab,
  Exam,
  Lesson,
  SUBJECT_COLORS,
  StudentProfile,
  Subject,
} from '../types/planner';
import {
  formatCountdownDaysUz,
  formatUzDateFull,
  formatUzDateShort,
  getDaysDifference,
  getIsoWeekday,
  getTomorrowDate,
  getWeekdayNameUz,
  timeToMinutes,
} from '../utils/uzbekCalendar';
import { computeTodayLessonStatus } from '../utils/reminders';

interface DashboardViewProps {
  profile: StudentProfile;
  subjects: Subject[];
  lessons: Lesson[];
  exams: Exam[];
  reminders: ActiveReminder[];
  now: Date;
  onNavigate: (tab: AppTab) => void;
  onQuickAddLesson: (dayOfWeek?: number) => void;
  onQuickAddExam: () => void;
  onOpenNotifications: () => void;
}

export function DashboardView({
  profile,
  subjects,
  lessons,
  exams,
  reminders,
  now,
  onNavigate,
  onQuickAddLesson,
  onQuickAddExam,
  onOpenNotifications,
}: DashboardViewProps) {
  const firstName = profile.fullName.split(' ')[0] || profile.fullName;
  const todayIso = getIsoWeekday(now);
  const tomorrowDate = getTomorrowDate(now);
  const tomorrowIso = getIsoWeekday(tomorrowDate);

  const todayLessons =
    todayIso === 7
      ? []
      : lessons
          .filter((l) => l.dayOfWeek === todayIso)
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const tomorrowLessons =
    tomorrowIso === 7
      ? []
      : lessons
          .filter((l) => l.dayOfWeek === tomorrowIso)
          .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const mondayLessons = lessons
    .filter((l) => l.dayOfWeek === 1)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const lessonStatus = computeTodayLessonStatus(lessons, now);

  const upcomingExams = exams
    .filter((exam) => getDaysDifference(now, exam.date) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const greetingText = (() => {
    const hour = now.getHours();
    if (hour < 12) return 'Xayrli tong';
    if (hour < 18) return 'Xayrli kun';
    return 'Xayrli kech';
  })();

  return (
    <div className="space-y-6">
      {/* Greeting & Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm font-medium text-blue-600 mb-1">
            {formatUzDateFull(now)}
          </p>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {greetingText}, {firstName}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs sm:text-sm text-slate-500">
            <span>{profile.grade}-sinf</span>
            <span aria-hidden="true">·</span>
            <span>{profile.shift}</span>
            {profile.schoolName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{profile.schoolName}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{subjects.length} ta fan</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onQuickAddLesson(todayIso === 7 ? 1 : todayIso)}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>Dars qo‘shish</span>
          </button>
          <button
            type="button"
            onClick={onQuickAddExam}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Imtihon qo‘shish</span>
          </button>
        </div>
      </div>

      {/* Focal Anchor Card: Current / Next Lesson Live Status */}
      <section className="rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            {todayIso === 7 ? (
              <>
                <p className="text-xs font-semibold text-blue-100">
                  Bugun dam olish kuni
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  Yakshanba — dam olish va tayyorgarlik kuni
                </h2>
                <p className="text-sm text-blue-100">
                  Ertangi Dushanba darslarini va yaqin imtihonlarni ko‘rib chiqing.
                </p>
              </>
            ) : lessonStatus.currentLesson ? (
              <>
                <p className="text-xs font-semibold text-blue-100 tabular-nums">
                  Hozir dars ketmoqda · {lessonStatus.currentLesson.period}-dars · Tugashiga{' '}
                  {lessonStatus.minutesRemainingInCurrent} daqiqa qoldi
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  {lessonStatus.currentLesson.subjectName}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-blue-100 tabular-nums">
                  <span>
                    {lessonStatus.currentLesson.startTime}–{lessonStatus.currentLesson.endTime}
                  </span>
                  {lessonStatus.currentLesson.room && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lessonStatus.currentLesson.room}</span>
                    </>
                  )}
                  {lessonStatus.currentLesson.teacher && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lessonStatus.currentLesson.teacher}</span>
                    </>
                  )}
                </div>
              </>
            ) : lessonStatus.nextLesson ? (
              <>
                <p className="text-xs font-semibold text-blue-100 tabular-nums">
                  Keyingi dars · {lessonStatus.minutesUntilNext} daqiqadan so‘ng
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  {lessonStatus.nextLesson.subjectName}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-blue-100 tabular-nums">
                  <span>
                    {lessonStatus.nextLesson.period}-dars ·{' '}
                    {lessonStatus.nextLesson.startTime}–{lessonStatus.nextLesson.endTime}
                  </span>
                  {lessonStatus.nextLesson.room && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{lessonStatus.nextLesson.room}</span>
                    </>
                  )}
                </div>
              </>
            ) : lessonStatus.allFinishedToday ? (
              <>
                <p className="text-xs font-semibold text-blue-100">
                  Bugungi jadval yakunlandi
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  Barcha bugungi darslar tugadi
                </h2>
                <p className="text-sm text-blue-100">
                  Endi ertangi darslar ro‘yxatini tekshirib, sumkangizni tayyorlashingiz mumkin.
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-blue-100">
                  Bugun · {getWeekdayNameUz(todayIso)}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-bold">
                  Bugun uchun darslar kiritilmagan
                </h2>
                <p className="text-sm text-blue-100">
                  Haftalik jadvalingizga darslarni qo‘shing — darsdan oldin eslatmalar avtomatik ishlaydi.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-white/12 border border-white/15">
              <p className="text-xs text-blue-100">Bugungi darslar</p>
              <p className="font-display text-xl font-bold tabular-nums">
                {todayLessons.length} ta
              </p>
            </div>
            <div className="px-4 py-3 rounded-xl bg-white/12 border border-white/15">
              <p className="text-xs text-blue-100">Yaqin imtihonlar</p>
              <p className="font-display text-xl font-bold tabular-nums">
                {upcomingExams.length} ta
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Reminders Strip (7d / 3d / 1d / lesson before) */}
      {reminders.length > 0 && (
        <section className="rounded-2xl bg-blue-50/75 border border-blue-200 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600 shrink-0" />
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900">
                Faol eslatmalar ({reminders.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenNotifications}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap cursor-pointer"
            >
              Barchasini ko‘rish
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {reminders.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.targetTab)}
                className="text-left p-3.5 rounded-xl bg-white border border-blue-100 hover:border-blue-300 transition-colors flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {item.subtitle}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 tabular-nums ${
                    item.priority === 'high'
                      ? 'text-rose-600'
                      : item.priority === 'medium'
                      ? 'text-amber-600'
                      : 'text-blue-600'
                  }`}
                >
                  {item.timeLabel}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Today + Tomorrow Schedule */}
        <div className="lg:col-span-7 space-y-6">
          {/* Tomorrow's Schedule Section (Ertangi darslar) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Ertangi darslar
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formatUzDateFull(tomorrowDate)} · {profile.shift}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('timetable')}
                className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>To‘liq jadval</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {tomorrowIso === 7 ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-100 flex items-center gap-3">
                  <Sun className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      Ertaga Yakshanba — dam olish kuni
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Dushanba kuniga tayyorgarlik uchun quyida Dushanba darslari ko‘rsatilgan.
                    </p>
                  </div>
                </div>

                {mondayLessons.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-2.5">
                      Dushanba darslari ({mondayLessons.length} ta)
                    </p>
                    <div className="divide-y divide-slate-100">
                      {mondayLessons.map((lesson) => {
                        const color = SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                        return (
                          <div
                            key={lesson.id}
                            className="py-3 flex items-center justify-between gap-3"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className={`w-1.5 h-8 rounded-full shrink-0 ${color.bar}`}
                                aria-hidden="true"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 truncate">
                                  {lesson.subjectName}
                                </p>
                                <p className="text-xs text-slate-500 truncate">
                                  {lesson.period}-dars
                                  {lesson.room ? ` · ${lesson.room}` : ''}
                                  {lesson.teacher ? ` · ${lesson.teacher}` : ''}
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-medium text-slate-600 tabular-nums shrink-0">
                              {lesson.startTime}–{lesson.endTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : tomorrowLessons.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-500 mb-3">
                  Ertaga ({getWeekdayNameUz(tomorrowIso)}) uchun hali darslar qo‘shilmagan.
                </p>
                <button
                  type="button"
                  onClick={() => onQuickAddLesson(tomorrowIso)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{getWeekdayNameUz(tomorrowIso)}ga dars qo‘shish</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tomorrowLessons.map((lesson) => {
                  const color = SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                  return (
                    <div
                      key={lesson.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-1.5 h-9 rounded-full shrink-0 ${color.bar}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 truncate">
                            {lesson.subjectName}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                            <span className="tabular-nums">{lesson.period}-dars</span>
                            {lesson.room && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {lesson.room}
                                </span>
                              </>
                            )}
                            {lesson.teacher && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{lesson.teacher}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0">
                        {lesson.startTime}–{lesson.endTime}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Today's Schedule Section (Bugungi darslar) */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Bugungi jadval
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {getWeekdayNameUz(todayIso)} · {todayLessons.length} ta dars
                </p>
              </div>
              {todayIso !== 7 && (
                <button
                  type="button"
                  onClick={() => onQuickAddLesson(todayIso)}
                  className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Qo‘shish</span>
                </button>
              )}
            </div>

            {todayIso === 7 ? (
              <p className="text-sm text-slate-500 py-3">
                Yakshanba kuni maktab darslari yo‘q.
              </p>
            ) : todayLessons.length === 0 ? (
              <div className="py-6 text-center">
                <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 mb-3">
                  Bugun uchun darslar kiritilmagan.
                </p>
                <button
                  type="button"
                  onClick={() => onQuickAddLesson(todayIso)}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Dars qo‘shish</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {todayLessons.map((lesson) => {
                  const color = SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                  const isCurrent = lessonStatus.currentLesson?.id === lesson.id;
                  return (
                    <div
                      key={lesson.id}
                      className={`py-3.5 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 ${
                        isCurrent ? 'bg-blue-50/70' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-1.5 h-9 rounded-full shrink-0 ${color.bar}`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {lesson.subjectName}
                            </p>
                            {isCurrent && (
                              <span className="text-xs font-semibold text-blue-600 shrink-0">
                                · Hozir
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            {lesson.period}-dars
                            {lesson.room ? ` · ${lesson.room}` : ''}
                            {lesson.note ? ` · ${lesson.note}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0">
                        {lesson.startTime}–{lesson.endTime}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Upcoming Exams & Quick Reminder Summary */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Yaqin imtihonlar
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  7 kun, 3 kun va 1 kun oldin eslatmalar
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="min-h-[40px] px-3 rounded-lg text-xs font-semibold text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>Barchasi</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingExams.length === 0 ? (
              <div className="py-6 text-center">
                <Calendar className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 mb-3">
                  Hozircha rejalashtirilgan imtihonlar yo‘q.
                </p>
                <button
                  type="button"
                  onClick={onQuickAddExam}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Imtihon qo‘shish</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {upcomingExams.map((exam) => {
                  const daysUntil = getDaysDifference(now, exam.date);
                  const color = SUBJECT_COLORS[exam.subjectColor] || SUBJECT_COLORS.blue;
                  const urgencyTextClass =
                    daysUntil <= 1
                      ? 'text-rose-600'
                      : daysUntil <= 3
                      ? 'text-amber-600'
                      : 'text-blue-600';

                  return (
                    <div key={exam.id} className="py-3.5 first:pt-1 last:pb-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0 ${color.dot}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {exam.subjectName}
                            </p>
                            <p className="text-xs text-slate-600 truncate mt-0.5">
                              {exam.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 tabular-nums">
                              {formatUzDateShort(exam.date)} · {exam.time}
                              {exam.room ? ` · ${exam.room}` : ''}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold shrink-0 tabular-nums ${urgencyTextClass}`}
                        >
                          {formatCountdownDaysUz(daysUntil)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Reminder Rules Card */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">
                  Eslatmalar tartibi
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Avtomatik ogohlantirish vaqtlari
                </p>
              </div>
              <Clock className="w-4 h-4 text-blue-600 shrink-0 mt-1" />
            </div>
            <div className="space-y-2.5 text-sm text-slate-700">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span>Darslardan oldin</span>
                <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
                  {profile.lessonReminderMinutes} daqiqa
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span>Imtihon eslatmalari</span>
                <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  7 kun · 3 kun · 1 kun
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span>Brauzer bildirishnomasi</span>
                <span
                  className={`text-xs font-semibold ${
                    profile.browserNotificationsEnabled
                      ? 'text-emerald-600'
                      : 'text-slate-500'
                  }`}
                >
                  {profile.browserNotificationsEnabled ? 'Yoqilgan' : "O'chirilgan"}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenNotifications}
              className="mt-4 w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
            >
              Eslatmalar markazini ochish
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
