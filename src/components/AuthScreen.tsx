import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  BookOpen,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Bell,
} from 'lucide-react';
import { auth, getFirebaseErrorMessageUz, googleProvider } from '../lib/firebase';
import { createStudentProfile, seedStarterSubjects } from '../services/firestoreService';
import { SchoolShift } from '../types/planner';

const HERO_IMAGE = '/src/assets/images/student_planner_desk_1796590945926.jpg';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [grade, setGrade] = useState<number>(9);
  const [shift, setShift] = useState<SchoolShift>('1-smena');
  const [schoolName, setSchoolName] = useState('');
  const [seedSubjects, setSeedSubjects] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Elektron pochta va parolni kiriting.");
      return;
    }

    if (mode === 'register' && fullName.trim().length < 2) {
      setError("Ism va familiyangizni kamida 2 ta harf bilan kiriting.");
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(cred.user, { displayName: fullName.trim() });
        await createStudentProfile({
          uid: cred.user.uid,
          fullName: fullName.trim(),
          email: cred.user.email || email.trim(),
          grade,
          shift,
          schoolName: schoolName.trim(),
        });
        if (seedSubjects) {
          await seedStarterSubjects(cred.user.uid);
        }
      }
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(getFirebaseErrorMessageUz(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Brand & Showcase Column */}
      <div className="lg:col-span-6 bg-blue-600 text-white px-6 py-8 sm:px-10 lg:px-14 lg:py-12 flex flex-col justify-between relative overflow-hidden">
        <div className="max-w-xl mx-auto lg:mx-0 w-full">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight whitespace-nowrap">
              Aqlli Kundalik
            </span>
          </div>

          <h1
            className="font-display text-2xl sm:text-4xl font-bold tracking-tight leading-tight mb-4"
            style={{ textWrap: 'balance' }}
          >
            Dars jadvali va imtihonlaringizni tartibli rejalashtiring
          </h1>
          <p className="text-blue-100 text-sm sm:text-base leading-relaxed max-w-lg mb-8">
            Maktab smenangizga mos haftalik jadval, ertangi darslar ro‘yxati hamda
            imtihonlardan 7 kun, 3 kun va 1 kun oldin aqlli eslatmalar bitta joyda.
          </p>

          <div className="hidden sm:block rounded-2xl overflow-hidden border border-white/20 bg-blue-700/40 mb-8 aspect-[4/3] max-h-[300px] w-full">
            {!imgError ? (
              <img
                src={HERO_IMAGE}
                alt="Aqlli Kundalik o'quvchi ish stoli"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-blue-500 to-blue-700">
                <CalendarDays className="w-12 h-12 text-white/90 mb-3" />
                <p className="text-sm font-semibold text-white">
                  Aqlli Kundalik — O‘quvchilar kundaligi
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="max-w-xl mx-auto lg:mx-0 w-full grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/15 text-xs sm:text-sm text-blue-50">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-blue-200 shrink-0" />
            <span>1 va 2-smena jadvali</span>
          </div>
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-4 h-4 text-blue-200 shrink-0" />
            <span>Ertangi darslar</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Bell className="w-4 h-4 text-blue-200 shrink-0" />
            <span>7, 3, 1 kunlik eslatma</span>
          </div>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="lg:col-span-6 flex items-center justify-center p-5 sm:p-10 lg:p-14 bg-white">
        <div className="w-full max-w-md">
          {/* Segmented Mode Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kirish
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ro‘yxatdan o‘tish
            </button>
          </div>

          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Hisobingizga kiring' : 'Yangi hisob yaratish'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {mode === 'login'
                ? 'Shaxsiy jadval va imtihonlaringizni ko‘rish uchun kiring.'
                : 'Sinf va smenangizni tanlang — jadvalingiz darhol tayyor bo‘ladi.'}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm leading-snug"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Ism va familiya
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Masalan: Azizbek Karimov"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="auth-grade"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Sinfingiz
                    </label>
                    <select
                      id="auth-grade"
                      value={grade}
                      onChange={(e) => setGrade(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                      htmlFor="auth-shift"
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      Maktab smenasi
                    </label>
                    <select
                      id="auth-shift"
                      value={shift}
                      onChange={(e) => setShift(e.target.value as SchoolShift)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="1-smena">1-smena (Ertalabki)</option>
                      <option value="2-smena">2-smena (Kunduzgi)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-school"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Maktab nomi <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
                  </label>
                  <input
                    id="auth-school"
                    type="text"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    placeholder="Masalan: 45-umumta'lim maktabi"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              </>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Elektron pochta
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="oquvchi@misol.uz"
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Parol
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Kamida 6 ta belgi"
                  className="w-full min-h-[44px] pl-3.5 pr-12 rounded-xl border border-slate-200 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Parolni yashirish" : "Parolni ko'rsatish"}
                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {mode === 'register' && (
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
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {mode === 'login' ? 'Kirish' : "Ro'yxatdan o'tish"}
              </span>
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-3 text-slate-400">yoki</span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
            <span>Google orqali kirish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
