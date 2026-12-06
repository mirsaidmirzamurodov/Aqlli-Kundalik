import React, { useState } from 'react';
import {
  Clock,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  addLesson,
  addSubject,
  deleteLesson,
  updateLesson,
} from '../services/firestoreService';
import { getFirebaseErrorMessageUz } from '../lib/firebase';
import {
  Lesson,
  SUBJECT_COLORS,
  StudentProfile,
  Subject,
  SubjectColor,
} from '../types/planner';
import {
  UZ_WEEKDAYS,
  getDefaultTimesForPeriod,
  getIsoWeekday,
  timeToMinutes,
} from '../utils/uzbekCalendar';
import { ModalSheet } from './ModalSheet';

interface TimetableViewProps {
  profile: StudentProfile;
  subjects: Subject[];
  lessons: Lesson[];
  initialModalDay?: number | null;
  onClearInitialModalDay?: () => void;
}

export function TimetableView({
  profile,
  subjects,
  lessons,
  initialModalDay,
  onClearInitialModalDay,
}: TimetableViewProps) {
  const todayIso = getIsoWeekday(new Date());
  const [selectedDay, setSelectedDay] = useState<number>(todayIso === 7 ? 1 : todayIso);
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');

  // Lesson Modal State
  const [modalOpen, setModalOpen] = useState(Boolean(initialModalDay));
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState<number>(
    initialModalDay || (todayIso === 7 ? 1 : todayIso)
  );
  const [period, setPeriod] = useState<number>(1);
  const [subjectId, setSubjectId] = useState<string>('');
  const [newSubjectName, setNewSubjectName] = useState<string>('');
  const [newSubjectColor, setNewSubjectColor] = useState<SubjectColor>('blue');
  const [startTime, setStartTime] = useState<string>('08:00');
  const [endTime, setEndTime] = useState<string>('08:45');
  const [room, setRoom] = useState<string>('');
  const [teacher, setTeacher] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync external quick-add trigger
  React.useEffect(() => {
    if (initialModalDay) {
      openAddModal(initialModalDay);
      onClearInitialModalDay?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialModalDay]);

  const openAddModal = (day: number) => {
    const dayLessons = lessons.filter((l) => l.dayOfWeek === day);
    const nextPeriod = Math.min(
      8,
      dayLessons.length > 0 ? Math.max(...dayLessons.map((l) => l.period)) + 1 : 1
    );
    const defaultTimes = getDefaultTimesForPeriod(profile.shift, nextPeriod);
    const firstSubject = subjects[0];

    setEditingLesson(null);
    setDayOfWeek(day);
    setPeriod(nextPeriod);
    setSubjectId(firstSubject ? firstSubject.id : '__new__');
    setNewSubjectName('');
    setNewSubjectColor('blue');
    setStartTime(defaultTimes.startTime);
    setEndTime(defaultTimes.endTime);
    setRoom(firstSubject?.room || '');
    setTeacher(firstSubject?.teacher || '');
    setNote('');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setDayOfWeek(lesson.dayOfWeek);
    setPeriod(lesson.period);
    const existsInSubjects = subjects.some((s) => s.id === lesson.subjectId);
    setSubjectId(existsInSubjects ? lesson.subjectId : '__new__');
    setNewSubjectName(existsInSubjects ? '' : lesson.subjectName);
    setNewSubjectColor(lesson.subjectColor);
    setStartTime(lesson.startTime);
    setEndTime(lesson.endTime);
    setRoom(lesson.room || '');
    setTeacher(lesson.teacher || '');
    setNote(lesson.note || '');
    setError(null);
    setModalOpen(true);
  };

  const handlePeriodChange = (newPeriod: number) => {
    setPeriod(newPeriod);
    if (!editingLesson) {
      const times = getDefaultTimesForPeriod(profile.shift, newPeriod);
      setStartTime(times.startTime);
      setEndTime(times.endTime);
    }
  };

  const handleSubjectSelect = (val: string) => {
    setSubjectId(val);
    const found = subjects.find((s) => s.id === val);
    if (found) {
      if (!room && found.room) setRoom(found.room);
      if (!teacher && found.teacher) setTeacher(found.teacher);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (timeToMinutes(endTime) <= timeToMinutes(startTime)) {
      setError("Tugash vaqti boshlanish vaqtidan keyin bo'lishi kerak.");
      return;
    }

    let resolvedSubjectId = subjectId;
    let resolvedSubjectName = '';
    let resolvedSubjectColor: SubjectColor = newSubjectColor;

    if (subjectId === '__new__' || !subjectId) {
      if (!newSubjectName.trim()) {
        setError("Fan nomini kiriting.");
        return;
      }
      resolvedSubjectName = newSubjectName.trim();
    } else {
      const found = subjects.find((s) => s.id === subjectId);
      if (!found) {
        setError("Fan tanlanmadi.");
        return;
      }
      resolvedSubjectName = found.name;
      resolvedSubjectColor = found.color;
    }

    setSaving(true);
    try {
      if (subjectId === '__new__' || !subjectId) {
        resolvedSubjectId = await addSubject(profile.uid, {
          name: resolvedSubjectName,
          color: resolvedSubjectColor,
          room: room.trim(),
          teacher: teacher.trim(),
        });
      }

      const payload = {
        subjectId: resolvedSubjectId,
        subjectName: resolvedSubjectName,
        subjectColor: resolvedSubjectColor,
        dayOfWeek,
        period,
        startTime,
        endTime,
        room: room.trim(),
        teacher: teacher.trim(),
        note: note.trim(),
      };

      if (editingLesson) {
        await updateLesson(profile.uid, editingLesson.id, payload);
      } else {
        await addLesson(profile.uid, payload);
      }
      setSelectedDay(dayOfWeek);
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lessonId: string) => {
    setSaving(true);
    try {
      await deleteLesson(profile.uid, lessonId);
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const dayLessonsList = lessons
    .filter((l) => l.dayOfWeek === selectedDay)
    .sort((a, b) =>
      a.period !== b.period
        ? a.period - b.period
        : timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Haftalik dars jadvali
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {profile.grade}-sinf · {profile.shift} · Jami {lessons.length} ta dars
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Desktop Weekly vs Daily Segmented Toggle */}
          <div className="hidden lg:flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Haftalik ko‘rinish
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'day'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kunlik ko‘rinish
            </button>
          </div>

          <button
            type="button"
            onClick={() => openAddModal(selectedDay)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Dars qo‘shish</span>
          </button>
        </div>
      </div>

      {/* Desktop Weekly Grid (6-day columns) */}
      {viewMode === 'week' && (
        <div className="hidden lg:grid lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {UZ_WEEKDAYS.map((day) => {
            const list = lessons
              .filter((l) => l.dayOfWeek === day.id)
              .sort((a, b) =>
                a.period !== b.period
                  ? a.period - b.period
                  : timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
              );
            const isToday = todayIso === day.id;

            return (
              <div
                key={day.id}
                className={`bg-white rounded-2xl border flex flex-col min-h-[340px] ${
                  isToday ? 'border-blue-300 ring-1 ring-blue-100' : 'border-slate-200'
                }`}
              >
                <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
                  <div>
                    <p
                      className={`font-display text-sm font-bold ${
                        isToday ? 'text-blue-600' : 'text-slate-900'
                      }`}
                    >
                      {day.name}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      {list.length} ta dars{isToday ? ' · Bugun' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddModal(day.id)}
                    aria-label={`${day.name}ga dars qo'shish`}
                    className="w-8 h-8 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-2.5 space-y-2 flex-1">
                  {list.length === 0 ? (
                    <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-2">
                      <p className="text-xs text-slate-400 mb-2">Dars kiritilmagan</p>
                      <button
                        type="button"
                        onClick={() => openAddModal(day.id)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        + Qo‘shish
                      </button>
                    </div>
                  ) : (
                    list.map((lesson) => {
                      const color =
                        SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => openEditModal(lesson)}
                          className="w-full text-left p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-colors cursor-pointer group"
                        >
                          <div className="flex items-start gap-2">
                            <span
                              className={`w-1 h-8 rounded-full mt-0.5 shrink-0 ${color.bar}`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-900 truncate group-hover:text-blue-700">
                                {lesson.subjectName}
                              </p>
                              <p className="font-mono text-[11px] text-slate-500 tabular-nums mt-0.5">
                                {lesson.period}-dars · {lesson.startTime}
                              </p>
                              {lesson.room && (
                                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                  {lesson.room}
                                </p>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mobile View (Always visible on < lg) & Desktop Day View */}
      <div className={viewMode === 'day' ? 'block' : 'lg:hidden'}>
        {/* Horizontal Day Scroller */}
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl mb-4">
          {UZ_WEEKDAYS.map((day) => {
            const count = lessons.filter((l) => l.dayOfWeek === day.id).length;
            const active = selectedDay === day.id;
            const isToday = todayIso === day.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDay(day.id)}
                className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : isToday
                    ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-bold sm:hidden">{day.short}</span>
                <span className="hidden sm:inline text-xs font-bold">{day.name}</span>
                <span
                  className={`text-[11px] tabular-nums mt-0.5 ${
                    active ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Day Lessons Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {UZ_WEEKDAYS.find((d) => d.id === selectedDay)?.name}
              </h2>
              <p className="text-xs text-slate-500 tabular-nums">
                {dayLessonsList.length} ta dars · {profile.shift}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAddModal(selectedDay)}
              className="min-h-[40px] px-3 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Qo‘shish</span>
            </button>
          </div>

          {dayLessonsList.length === 0 ? (
            <div className="py-10 text-center">
              <Clock className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
              <p className="text-sm font-medium text-slate-700 mb-1">
                Bu kun uchun darslar yo‘q
              </p>
              <p className="text-xs text-slate-500 mb-4">
                Smenangizga mos vaqtlarda yangi dars qo‘shing.
              </p>
              <button
                type="button"
                onClick={() => openAddModal(selectedDay)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Dars qo‘shish</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {dayLessonsList.map((lesson) => {
                const color =
                  SUBJECT_COLORS[lesson.subjectColor] || SUBJECT_COLORS.blue;
                return (
                  <div
                    key={lesson.id}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-1.5 h-11 rounded-full shrink-0 ${color.bar}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {lesson.subjectName}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
                          <span className="font-mono tabular-nums">
                            {lesson.period}-dars · {lesson.startTime}–{lesson.endTime}
                          </span>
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
                              <span className="inline-flex items-center gap-1">
                                <UserCheck className="w-3 h-3" />
                                {lesson.teacher}
                              </span>
                            </>
                          )}
                        </div>
                        {lesson.note && (
                          <p className="text-xs text-slate-400 mt-1 truncate">
                            {lesson.note}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEditModal(lesson)}
                      aria-label="Darsni tahrirlash"
                      className="min-w-[44px] min-h-[44px] rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Lesson Modal */}
      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLesson ? 'Darsni tahrirlash' : "Yangi dars qo'shish"}
        subtitle={`${profile.shift} uchun vaqtlar avtomatik taklif qilinadi`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lesson-day"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Hafta kuni
              </label>
              <select
                id="lesson-day"
                value={dayOfWeek}
                onChange={(e) => setDayOfWeek(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {UZ_WEEKDAYS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lesson-period"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Dars tartibi
              </label>
              <select
                id="lesson-period"
                value={period}
                onChange={(e) => handlePeriodChange(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
                  <option key={p} value={p}>
                    {p}-dars
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="lesson-subject"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Fan
            </label>
            <select
              id="lesson-subject"
              value={subjectId}
              onChange={(e) => handleSubjectSelect(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value="__new__">+ Yangi fan yaratish</option>
            </select>
          </div>

          {subjectId === '__new__' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <label
                  htmlFor="lesson-new-subj"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Yangi fan nomi
                </label>
                <input
                  id="lesson-new-subj"
                  type="text"
                  required
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="Masalan: Kimyo"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  Rangi
                </span>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(SUBJECT_COLORS) as SubjectColor[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewSubjectColor(c)}
                      aria-label={SUBJECT_COLORS[c].label}
                      className={`w-7 h-7 rounded-lg ${SUBJECT_COLORS[c].dot} cursor-pointer ${
                        newSubjectColor === c
                          ? 'ring-2 ring-offset-2 ring-blue-600'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lesson-start"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Boshlanish vaqti
              </label>
              <input
                id="lesson-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="lesson-end"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Tugash vaqti
              </label>
              <input
                id="lesson-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="lesson-room"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Xona <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
              </label>
              <input
                id="lesson-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Masalan: 204-xona"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="lesson-teacher"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                O‘qituvchi <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
              </label>
              <input
                id="lesson-teacher"
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Masalan: Dilnoza opa"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="lesson-note"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Izoh <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
            </label>
            <input
              id="lesson-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Masalan: Laboratoriya daftari kerak"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {editingLesson ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editingLesson.id)}
                className="min-h-[46px] px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>O‘chirish</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[46px] px-4 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[46px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Saqlash</span>
              </button>
            </div>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
