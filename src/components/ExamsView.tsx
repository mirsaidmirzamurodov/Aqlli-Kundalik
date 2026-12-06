import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  Edit3,
  GraduationCap,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { addExam, deleteExam, updateExam } from '../services/firestoreService';
import { getFirebaseErrorMessageUz } from '../lib/firebase';
import {
  Exam,
  SUBJECT_COLORS,
  StudentProfile,
  Subject,
  SubjectColor,
} from '../types/planner';
import {
  formatCountdownDaysUz,
  formatUzDateWithYear,
  getDaysDifference,
  toDateKey,
} from '../utils/uzbekCalendar';
import { ModalSheet } from './ModalSheet';

interface ExamsViewProps {
  profile: StudentProfile;
  subjects: Subject[];
  exams: Exam[];
  now: Date;
  initialModalDate?: string | null;
  editingExamExternal?: Exam | null;
  onClearExternalModal?: () => void;
}

export function ExamsView({
  profile,
  subjects,
  exams,
  now,
  initialModalDate,
  editingExamExternal,
  onClearExternalModal,
}: ExamsViewProps) {
  const [filter, setFilter] = useState<'upcoming' | 'all' | 'past'>('upcoming');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Exam | null>(null);

  const [subjectId, setSubjectId] = useState('');
  const [customSubjectName, setCustomSubjectName] = useState('');
  const [subjectColor, setSubjectColor] = useState<SubjectColor>('blue');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(toDateKey(now));
  const [time, setTime] = useState('09:00');
  const [room, setRoom] = useState('');
  const [notes, setNotes] = useState('');
  const [remind7Days, setRemind7Days] = useState(true);
  const [remind3Days, setRemind3Days] = useState(true);
  const [remind1Day, setRemind1Day] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openAdd = (presetDate?: string) => {
    const first = subjects[0];
    setEditingExam(null);
    setSubjectId(first ? first.id : '__custom__');
    setCustomSubjectName('');
    setSubjectColor(first ? first.color : 'blue');
    setTitle('');
    setDate(presetDate || toDateKey(now));
    setTime(profile.shift === '2-smena' ? '14:00' : '09:00');
    setRoom(first?.room || '');
    setNotes('');
    setRemind7Days(true);
    setRemind3Days(true);
    setRemind1Day(true);
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (exam: Exam) => {
    setEditingExam(exam);
    const matching = subjects.find(
      (s) => s.id === exam.subjectId || s.name === exam.subjectName
    );
    setSubjectId(matching ? matching.id : '__custom__');
    setCustomSubjectName(matching ? '' : exam.subjectName);
    setSubjectColor(exam.subjectColor);
    setTitle(exam.title);
    setDate(exam.date);
    setTime(exam.time);
    setRoom(exam.room || '');
    setNotes(exam.notes || '');
    setRemind7Days(exam.remind7Days);
    setRemind3Days(exam.remind3Days);
    setRemind1Day(exam.remind1Day);
    setError(null);
    setModalOpen(true);
  };

  React.useEffect(() => {
    if (initialModalDate) {
      openAdd(initialModalDate);
      onClearExternalModal?.();
    } else if (editingExamExternal) {
      openEdit(editingExamExternal);
      onClearExternalModal?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialModalDate, editingExamExternal]);

  const handleSubjectChange = (val: string) => {
    setSubjectId(val);
    const found = subjects.find((s) => s.id === val);
    if (found) {
      setSubjectColor(found.color);
      if (!room && found.room) setRoom(found.room);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    let resolvedSubjectId = '';
    let resolvedSubjectName = '';
    let resolvedColor: SubjectColor = subjectColor;

    if (subjectId === '__custom__' || !subjectId) {
      if (!customSubjectName.trim()) {
        setError("Fan nomini kiriting.");
        return;
      }
      resolvedSubjectName = customSubjectName.trim();
    } else {
      const found = subjects.find((s) => s.id === subjectId);
      if (!found) {
        setError("Fan tanlanmadi.");
        return;
      }
      resolvedSubjectId = found.id;
      resolvedSubjectName = found.name;
      resolvedColor = found.color;
    }

    if (title.trim().length < 2) {
      setError("Imtihon nomini kamida 2 ta harf bilan kiriting.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        subjectId: resolvedSubjectId,
        subjectName: resolvedSubjectName,
        subjectColor: resolvedColor,
        title: title.trim(),
        date,
        time,
        room: room.trim(),
        notes: notes.trim(),
        remind7Days,
        remind3Days,
        remind1Day,
      };
      if (editingExam) {
        await updateExam(profile.uid, editingExam.id, payload);
      } else {
        await addExam(profile.uid, payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (examId: string) => {
    setSaving(true);
    try {
      await deleteExam(profile.uid, examId);
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const filteredExams = exams
    .filter((exam) => {
      const diff = getDaysDifference(now, exam.date);
      if (filter === 'upcoming') return diff >= 0;
      if (filter === 'past') return diff < 0;
      return true;
    })
    .sort((a, b) =>
      filter === 'past'
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)
    );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Imtihonlar taqvimi
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            7 kun, 3 kun va 1 kun oldin avtomatik eslatmalar bilan imtihonlarni rejalashtiring
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAdd()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Imtihon qo‘shish</span>
        </button>
      </div>

      {/* Filter Segmented Bar */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
        {[
          { id: 'upcoming', label: 'Yaqinlashayotgan' },
          { id: 'all', label: 'Barchasi' },
          { id: 'past', label: "O'tgan" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id as 'upcoming' | 'all' | 'past')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              filter === tab.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Exam List */}
      {filteredExams.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1.5">
            {filter === 'past'
              ? "O'tgan imtihonlar yo'q"
              : 'Rejalashtirilgan imtihonlar topilmadi'}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            Imtihon yoki nazorat ishi sanasini qo‘shing — tizim sizni 7 kun, 3 kun va
            1 kun oldin ogohlantiradi.
          </p>
          <button
            type="button"
            onClick={() => openAdd()}
            className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Imtihon qo‘shish</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredExams.map((exam) => {
            const color =
              SUBJECT_COLORS[exam.subjectColor] || SUBJECT_COLORS.blue;
            const daysUntil = getDaysDifference(now, exam.date);

            const activeMilestoneLabels: string[] = [];
            if (exam.remind7Days) activeMilestoneLabels.push('7 kun');
            if (exam.remind3Days) activeMilestoneLabels.push('3 kun');
            if (exam.remind1Day) activeMilestoneLabels.push('1 kun');

            const countdownClass =
              daysUntil < 0
                ? 'text-slate-400'
                : daysUntil <= 1
                ? 'text-rose-600'
                : daysUntil <= 3
                ? 'text-amber-600'
                : 'text-blue-600';

            return (
              <div
                key={exam.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-blue-200 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-3 h-3 rounded-sm shrink-0 ${color.dot}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-slate-500 truncate">
                        {exam.subjectName}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${countdownClass}`}
                    >
                      {formatCountdownDaysUz(daysUntil)}
                    </span>
                  </div>

                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 mt-2">
                    {exam.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-2 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatUzDateWithYear(exam.date)} · {exam.time}
                    </span>
                    {exam.room && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {exam.room}
                      </span>
                    )}
                  </div>

                  {exam.notes && (
                    <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                      {exam.notes}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 min-w-0 truncate">
                    <Bell className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="truncate">
                      {activeMilestoneLabels.length > 0
                        ? `Eslatma: ${activeMilestoneLabels.join(' · ')} oldin`
                        : "Eslatmalar o'chirilgan"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEdit(exam)}
                    className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-blue-600 hover:bg-blue-50 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Tahrirlash</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Exam Modal */}
      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExam ? 'Imtihonni tahrirlash' : "Yangi imtihon qo'shish"}
        subtitle="Imtihondan 7, 3 va 1 kun oldin eslatmalarni sozlang"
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

          <div>
            <label
              htmlFor="exam-subject"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Fan
            </label>
            <select
              id="exam-subject"
              value={subjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              <option value="__custom__">Boshqa fan nomi kiritish</option>
            </select>
          </div>

          {subjectId === '__custom__' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <label
                  htmlFor="exam-custom-subj"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Fan nomi
                </label>
                <input
                  id="exam-custom-subj"
                  type="text"
                  required
                  value={customSubjectName}
                  onChange={(e) => setCustomSubjectName(e.target.value)}
                  placeholder="Masalan: Biologiya"
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SUBJECT_COLORS) as SubjectColor[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSubjectColor(c)}
                    aria-label={SUBJECT_COLORS[c].label}
                    className={`w-7 h-7 rounded-lg ${SUBJECT_COLORS[c].dot} cursor-pointer ${
                      subjectColor === c
                        ? 'ring-2 ring-offset-2 ring-blue-600'
                        : 'opacity-80'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="exam-title"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Imtihon nomi yoki mavzusi
            </label>
            <input
              id="exam-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Masalan: 2-chorak yakuniy nazorat ishi"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="exam-date"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Sanasi
              </label>
              <input
                id="exam-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="exam-time"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Vaqti
              </label>
              <input
                id="exam-time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="exam-room"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Xona <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
            </label>
            <input
              id="exam-room"
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Masalan: Katta zal yoki 204-xona"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="exam-notes"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Tayyorgarlik eslatmasi <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
            </label>
            <textarea
              id="exam-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Masalan: 15-24-mavzularni takrorlash"
              className="w-full p-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 space-y-2.5">
            <p className="text-xs font-semibold text-slate-800">
              Eslatma yuborish vaqtlari
            </p>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={remind7Days}
                  onChange={(e) => setRemind7Days(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>7 kun oldin</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={remind3Days}
                  onChange={(e) => setRemind3Days(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>3 kun oldin</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={remind1Day}
                  onChange={(e) => setRemind1Day(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
                <span>1 kun oldin</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {editingExam ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editingExam.id)}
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
