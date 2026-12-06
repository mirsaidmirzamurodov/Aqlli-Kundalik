import React, { useState } from 'react';
import { Bell, BellRing, Calendar, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { updateStudentProfile } from '../services/firestoreService';
import {
  ActiveReminder,
  AppTab,
  Exam,
  ReminderLeadMinutes,
  StudentProfile,
} from '../types/planner';
import { formatUzDateShort, getDaysDifference } from '../utils/uzbekCalendar';
import { ModalSheet } from './ModalSheet';

interface NotificationsDrawerProps {
  open: boolean;
  onClose: () => void;
  profile: StudentProfile;
  reminders: ActiveReminder[];
  exams: Exam[];
  now: Date;
  onNavigate: (tab: AppTab) => void;
}

export function NotificationsDrawer({
  open,
  onClose,
  profile,
  reminders,
  exams,
  now,
  onNavigate,
}: NotificationsDrawerProps) {
  const [saving, setSaving] = useState(false);
  const [testSent, setTestSent] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);

  const upcomingWindowExams = exams
    .filter((e) => {
      const d = getDaysDifference(now, e.date);
      return d >= 0 && d <= 14;
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const handleLeadChange = async (minutes: ReminderLeadMinutes) => {
    setSaving(true);
    try {
      await updateStudentProfile(profile.uid, {
        fullName: profile.fullName,
        grade: profile.grade,
        shift: profile.shift,
        schoolName: profile.schoolName || '',
        lessonReminderMinutes: minutes,
        examRemindersEnabled: profile.examRemindersEnabled,
        browserNotificationsEnabled: profile.browserNotificationsEnabled,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleExamReminders = async () => {
    setSaving(true);
    try {
      await updateStudentProfile(profile.uid, {
        fullName: profile.fullName,
        grade: profile.grade,
        shift: profile.shift,
        schoolName: profile.schoolName || '',
        lessonReminderMinutes: profile.lessonReminderMinutes,
        examRemindersEnabled: !profile.examRemindersEnabled,
        browserNotificationsEnabled: profile.browserNotificationsEnabled,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleBrowserNotifications = async () => {
    setPermError(null);
    const nextValue = !profile.browserNotificationsEnabled;

    if (nextValue) {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        setPermError("Ushbu brauzer push-bildirishnomalarni qo'llab-quvvatlamaydi.");
        return;
      }
      if (Notification.permission === 'denied') {
        setPermError(
          "Brauzer sozlamalarida bildirishnomalar bloklangan. Sayt ruxsatini yoqing."
        );
        return;
      }
      if (Notification.permission !== 'granted') {
        const result = await Notification.requestPermission();
        if (result !== 'granted') {
          setPermError("Brauzer bildirishnomasi uchun ruxsat berilmadi.");
          return;
        }
      }
    }

    setSaving(true);
    try {
      await updateStudentProfile(profile.uid, {
        fullName: profile.fullName,
        grade: profile.grade,
        shift: profile.shift,
        schoolName: profile.schoolName || '',
        lessonReminderMinutes: profile.lessonReminderMinutes,
        examRemindersEnabled: profile.examRemindersEnabled,
        browserNotificationsEnabled: nextValue,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = () => {
    setPermError(null);
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermError("Brauzer bildirishnomalari mavjud emas.");
      return;
    }
    if (Notification.permission !== 'granted') {
      setPermError("Avval yuqoridagi brauzer bildirishnomasini yoqing.");
      return;
    }
    try {
      new Notification('Aqlli Kundalik — Sinov eslatmasi', {
        body: 'Darslar va imtihonlardan (7, 3, 1 kun oldin) xabardor qilib turamiz!',
      });
      setTestSent(true);
      setTimeout(() => setTestSent(false), 3000);
    } catch {
      setPermError("Sinov bildirishnomasini yuborishda cheklov aniqlandi.");
    }
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Eslatmalar va bildirishnomalar"
      subtitle="Darslardan oldin va imtihonlardan 7, 3, 1 kun oldin xabarnomalar"
    >
      <div className="space-y-6">
        {/* Active Alerts */}
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 mb-2.5 flex items-center gap-2">
            <BellRing className="w-4 h-4 text-blue-600" />
            <span>Hozirgi faol eslatmalar ({reminders.length})</span>
          </h3>

          {reminders.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-500">
              Ayni damda shoshilinch dars yoki 7/3/1 kunlik imtihon eslatmasi yo‘q.
            </div>
          ) : (
            <div className="space-y-2">
              {reminders.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.targetTab);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 transition-colors flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{item.subtitle}</p>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 tabular-nums shrink-0">
                    {item.timeLabel}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming 14-day Exam Reminder Schedule */}
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 mb-2.5 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>Yaqin imtihon eslatma jadvali</span>
          </h3>

          {upcomingWindowExams.length === 0 ? (
            <p className="text-xs text-slate-400">
              Yaqin 14 kun ichida imtihonlar kiritilmagan.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-3.5">
              {upcomingWindowExams.map((exam) => {
                const days = getDaysDifference(now, exam.date);
                return (
                  <div
                    key={exam.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {exam.subjectName} — {exam.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {formatUzDateShort(exam.date)}, {exam.time} · Eslatma:{' '}
                        {[
                          exam.remind7Days && '7 kun',
                          exam.remind3Days && '3 kun',
                          exam.remind1Day && '1 kun',
                        ]
                          .filter(Boolean)
                          .join(', ') || "o'chirilgan"}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-blue-600 tabular-nums shrink-0">
                      {days === 0 ? 'Bugun' : `${days} kun`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Notification Settings */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Eslatma sozlamalari</span>
            </h3>
            {saving && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-2">
              Dars boshlanishidan necha daqiqa oldin eslatilsin?
            </p>
            <div className="grid grid-cols-4 gap-2">
              {([5, 10, 15, 30] as ReminderLeadMinutes[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  disabled={saving}
                  onClick={() => handleLeadChange(m)}
                  className={`min-h-[42px] rounded-xl border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                    profile.lessonReminderMinutes === m
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m} daq
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Imtihon eslatmalari (7, 3, 1 kun)
              </p>
              <p className="text-xs text-slate-500">
                Imtihon yaqinlashganda avtomatik ogohlantirish
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.examRemindersEnabled}
              onChange={handleToggleExamReminders}
              className="w-5 h-5 rounded border-slate-300 text-blue-600"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Brauzer push-bildirishnomalari
              </p>
              <p className="text-xs text-slate-500">
                Qurilma ekranida tizim xabarnomalarini ko‘rsatish
              </p>
            </div>
            <input
              type="checkbox"
              checked={profile.browserNotificationsEnabled}
              onChange={handleToggleBrowserNotifications}
              className="w-5 h-5 rounded border-slate-300 text-blue-600"
            />
          </label>

          {permError && (
            <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
              {permError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSendTest}
            className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {testSent ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Sinov bildirishnomasi yuborildi</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4 text-blue-600" />
                <span>Sinov bildirishnomasini tekshirish</span>
              </>
            )}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
}
