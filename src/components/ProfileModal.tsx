import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { Loader2, LogOut } from 'lucide-react';
import { auth, getFirebaseErrorMessageUz } from '../lib/firebase';
import { updateStudentProfile } from '../services/firestoreService';
import { SchoolShift, StudentProfile } from '../types/planner';
import { ModalSheet } from './ModalSheet';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: StudentProfile;
}

export function ProfileModal({ open, onClose, profile }: ProfileModalProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [grade, setGrade] = useState(profile.grade);
  const [shift, setShift] = useState<SchoolShift>(profile.shift);
  const [schoolName, setSchoolName] = useState(profile.schoolName || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setFullName(profile.fullName);
      setGrade(profile.grade);
      setShift(profile.shift);
      setSchoolName(profile.schoolName || '');
      setError(null);
    }
  }, [open, profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError("Ism va familiyangizni kiriting.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateStudentProfile(profile.uid, {
        fullName: fullName.trim(),
        grade,
        shift,
        schoolName: schoolName.trim(),
        lessonReminderMinutes: profile.lessonReminderMinutes,
        examRemindersEnabled: profile.examRemindersEnabled,
        browserNotificationsEnabled: profile.browserNotificationsEnabled,
      });
      onClose();
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="O‘quvchi profili"
      subtitle={profile.email}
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
            htmlFor="prof-name"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Ism va familiya
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="prof-grade"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Sinfingiz
            </label>
            <select
              id="prof-grade"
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
              htmlFor="prof-shift"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Maktab smenasi
            </label>
            <select
              id="prof-shift"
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
            htmlFor="prof-school"
            className="block text-sm font-medium text-slate-700 mb-1.5"
          >
            Maktab nomi
          </label>
          <input
            id="prof-school"
            type="text"
            value={schoolName}
            onChange={(e) => setSchoolName(e.target.value)}
            placeholder="Masalan: 45-maktab"
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[44px] px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Hisobdan chiqish</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Saqlash</span>
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
