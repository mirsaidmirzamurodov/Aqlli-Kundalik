import React, { useState } from 'react';
import {
  BookOpen,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  addSubject,
  deleteSubject,
  seedStarterSubjects,
  updateSubject,
} from '../services/firestoreService';
import { getFirebaseErrorMessageUz } from '../lib/firebase';
import {
  Lesson,
  SUBJECT_COLORS,
  StudentProfile,
  Subject,
  SubjectColor,
} from '../types/planner';
import { ModalSheet } from './ModalSheet';

interface SubjectsViewProps {
  profile: StudentProfile;
  subjects: Subject[];
  lessons: Lesson[];
}

export function SubjectsView({ profile, subjects, lessons }: SubjectsViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState<SubjectColor>('blue');
  const [teacher, setTeacher] = useState('');
  const [room, setRoom] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setColor('blue');
    setTeacher('');
    setRoom('');
    setError(null);
    setModalOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditing(subject);
    setName(subject.name);
    setColor(subject.color);
    setTeacher(subject.teacher || '');
    setRoom(subject.room || '');
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Fan nomini kiriting.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: name.trim(),
        color,
        teacher: teacher.trim(),
        room: room.trim(),
      };
      if (editing) {
        await updateSubject(profile.uid, editing.id, payload);
      } else {
        await addSubject(profile.uid, payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setSaving(true);
    try {
      await deleteSubject(profile.uid, id);
      setModalOpen(false);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      await seedStarterSubjects(profile.uid);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Fanlar ro‘yxati
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Maktab fanlaringizni qo‘shing, tahrirlang yoki o‘chiring · Jami {subjects.length} ta fan
          </p>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Yangi fan qo‘shish</span>
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 mb-1.5">
            Hali fanlar qo‘shilmagan
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            O‘z fanlaringizni bittadan qo‘shing yoki asosiy maktab fanlari to‘plamini bir
            bosishda yuklang.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={openAdd}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Fan qo‘shish</span>
            </button>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedStarter}
              className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {seeding ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-blue-600" />
              )}
              <span>Namuna fanlarni qo‘shish</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subject) => {
            const colorStyle = SUBJECT_COLORS[subject.color] || SUBJECT_COLORS.blue;
            const weeklyCount = lessons.filter((l) => l.subjectId === subject.id).length;

            return (
              <div
                key={subject.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-blue-200 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-3.5 h-3.5 rounded-md shrink-0 ${colorStyle.dot}`}
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-base font-bold text-slate-900 truncate">
                        {subject.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => openEdit(subject)}
                      aria-label={`${subject.name} fanini tahrirlash`}
                      className="min-w-[40px] min-h-[40px] -mr-2 -mt-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                    {subject.teacher && (
                      <p className="flex items-center gap-1.5 truncate">
                        <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{subject.teacher}</span>
                      </p>
                    )}
                    {subject.room && (
                      <p className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{subject.room}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="tabular-nums">
                    Haftada {weeklyCount} ta dars
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(subject)}
                    className="font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Tahrirlash
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Subject Modal */}
      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Fanni tahrirlash' : "Yangi fan qo'shish"}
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
              htmlFor="subject-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Fan nomi
            </label>
            <input
              id="subject-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Matematika"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-700 mb-2">
              Fan rangi
            </span>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(SUBJECT_COLORS) as SubjectColor[]).map((key) => {
                const c = SUBJECT_COLORS[key];
                const selected = color === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColor(key)}
                    className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-sm shrink-0 ${c.dot}`} />
                    <span className="truncate">{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="subject-teacher"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                O‘qituvchi <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
              </label>
              <input
                id="subject-teacher"
                type="text"
                value={teacher}
                onChange={(e) => setTeacher(e.target.value)}
                placeholder="Masalan: Nodira opa"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="subject-room"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Asosiy xona <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
              </label>
              <input
                id="subject-room"
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="Masalan: 204-xona"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            {editing ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(editing.id)}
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
