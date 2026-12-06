import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { BookOpen, Loader2, LogOut } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth, getFirebaseErrorMessageUz } from '../lib/firebase';
import { createStudentProfile, seedStarterSubjects } from '../services/firestoreService';
import { SchoolShift } from '../types/planner';

interface OnboardingModalProps {
  user: User;
}

export function OnboardingModal({ user }: OnboardingModalProps) {
  const [fullName, setFullName] = useState(user.displayName || '');
  const [grade, setGrade] = useState<number>(9);
  const [shift, setShift] = useState<SchoolShift>('1-smena');
  const [schoolName, setSchoolName] = useState('');
  const [seedSubjects, setSeedSubjects] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Ism va familiyangizni kiriting.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await createStudentProfile({
        uid: user.uid,
        fullName: fullName.trim(),
        email: user.email || '',
        grade,
        shift,
        schoolName: schoolName.trim(),
      });
      if (seedSubjects) {
        await seedStarterSubjects(user.uid);
      }
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900">
                Aqlli Kundalik
              </h1>
              <p className="text-xs text-slate-500">Profilni sozlash</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[44px] px-3 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Chiqish</span>
          </button>
        </div>

        <h2 className="font-display text-xl font-bold text-slate-900 mb-1.5">
          Xush kelibsiz! Ma’lumotlaringizni kiriting
        </h2>
        <p className="text-sm text-slate-500 mb-6">
          Dars soatlari smenangizga moslab avtomatik taklif qilinadi.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleComplete} className="space-y-4">
          <div>
            <label
              htmlFor="onb-name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Ism va familiya
            </label>
            <input
              id="onb-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masalan: Madina Rustamova"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="onb-grade"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Sinfingiz
              </label>
              <select
                id="onb-grade"
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {Array.from({ length: 11 }, (_, i) => i + 1).map((g) => (
                  <option key={g} value={g}>
                    {g}-sinf
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="onb-shift"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Maktab smenasi
              </label>
              <select
                id="onb-shift"
                value={shift}
                onChange={(e) => setShift(e.target.value as SchoolShift)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="1-smena">1-smena (Ertalabki)</option>
                <option value="2-smena">2-smena (Kunduzgi)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="onb-school"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Maktab nomi <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
            </label>
            <input
              id="onb-school"
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              placeholder="Masalan: 12-maktab"
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={seedSubjects}
              onChange={(e) => setSeedSubjects(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
            />
            <span className="text-xs text-slate-600 leading-relaxed">
              Asosiy maktab fanlarini (Matematika, Ona tili, Ingliz tili, Fizika,
              Tarix, Informatika) avtomatik qo‘shish
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Boshlash</span>
          </button>
        </form>
      </div>
    </div>
  );
}
