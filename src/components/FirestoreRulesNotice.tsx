import React, { useState } from 'react';
import { signOut } from 'firebase/auth';
import { Check, Copy, LogOut, RotateCcw, ShieldAlert } from 'lucide-react';
import { auth } from '../lib/firebase';

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    function isValidId(id) {
      return id is string && id.size() > 0 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_-]+$');
    }

    function incoming() { return request.resource.data; }
    function existing() { return resource.data; }

    function isValidColor(color) {
      return color in ['blue', 'sky', 'indigo', 'teal', 'emerald', 'amber', 'rose', 'violet'];
    }

    function isValidTime(val) {
      return val is string && val.size() == 5 && val.matches('^([01][0-9]|2[0-3]):[0-5][0-9]$');
    }

    function isValidDate(val) {
      return val is string && val.size() == 10 && val.matches('^[0-9]{4}-[0-9]{2}-[0-9]{2}$');
    }

    function isValidStudentProfile(data, userId) {
      return data.keys().hasAll([
          'uid', 'fullName', 'email', 'grade', 'shift',
          'lessonReminderMinutes', 'examRemindersEnabled', 'browserNotificationsEnabled'
        ])
        && data.keys().hasOnly([
          'uid', 'fullName', 'email', 'grade', 'shift', 'schoolName',
          'lessonReminderMinutes', 'examRemindersEnabled', 'browserNotificationsEnabled',
          'createdAt', 'updatedAt'
        ])
        && data.uid == userId
        && data.fullName is string && data.fullName.size() >= 2 && data.fullName.size() <= 100
        && data.email is string && data.email.size() <= 160
        && data.grade is int && data.grade >= 1 && data.grade <= 11
        && data.shift in ['1-smena', '2-smena']
        && (!('schoolName' in data) || (data.schoolName is string && data.schoolName.size() <= 120))
        && data.lessonReminderMinutes in [5, 10, 15, 30]
        && data.examRemindersEnabled is bool
        && data.browserNotificationsEnabled is bool;
    }

    function isValidSubject(data, userId) {
      return data.keys().hasAll(['ownerId', 'name', 'color'])
        && data.keys().hasOnly(['ownerId', 'name', 'color', 'teacher', 'room', 'createdAt'])
        && data.ownerId == userId
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 80
        && isValidColor(data.color)
        && (!('teacher' in data) || (data.teacher is string && data.teacher.size() <= 80))
        && (!('room' in data) || (data.room is string && data.room.size() <= 30));
    }

    function isValidLesson(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'subjectId', 'subjectName', 'subjectColor',
          'dayOfWeek', 'period', 'startTime', 'endTime'
        ])
        && data.keys().hasOnly([
          'ownerId', 'subjectId', 'subjectName', 'subjectColor',
          'dayOfWeek', 'period', 'startTime', 'endTime', 'room', 'teacher', 'note', 'createdAt'
        ])
        && data.ownerId == userId
        && data.subjectId is string && data.subjectId.size() >= 1 && data.subjectId.size() <= 128
        && data.subjectName is string && data.subjectName.size() >= 1 && data.subjectName.size() <= 80
        && isValidColor(data.subjectColor)
        && data.dayOfWeek is int && data.dayOfWeek >= 1 && data.dayOfWeek <= 6
        && data.period is int && data.period >= 1 && data.period <= 8
        && isValidTime(data.startTime)
        && isValidTime(data.endTime)
        && (!('room' in data) || (data.room is string && data.room.size() <= 30))
        && (!('teacher' in data) || (data.teacher is string && data.teacher.size() <= 80))
        && (!('note' in data) || (data.note is string && data.note.size() <= 200));
    }

    function isValidExam(data, userId) {
      return data.keys().hasAll([
          'ownerId', 'subjectName', 'subjectColor', 'title',
          'date', 'time', 'remind7Days', 'remind3Days', 'remind1Day'
        ])
        && data.keys().hasOnly([
          'ownerId', 'subjectId', 'subjectName', 'subjectColor', 'title',
          'date', 'time', 'room', 'notes', 'remind7Days', 'remind3Days', 'remind1Day', 'createdAt'
        ])
        && data.ownerId == userId
        && (!('subjectId' in data) || (data.subjectId is string && data.subjectId.size() <= 128))
        && data.subjectName is string && data.subjectName.size() >= 1 && data.subjectName.size() <= 80
        && isValidColor(data.subjectColor)
        && data.title is string && data.title.size() >= 2 && data.title.size() <= 120
        && isValidDate(data.date)
        && isValidTime(data.time)
        && (!('room' in data) || (data.room is string && data.room.size() <= 40))
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 400))
        && data.remind7Days is bool
        && data.remind3Days is bool
        && data.remind1Day is bool;
    }

    match /users/{userId} {
      allow get: if isValidId(userId) && isOwner(userId);
      allow create: if isValidId(userId) && isOwner(userId) && isValidStudentProfile(incoming(), userId);
      allow update: if isValidId(userId) && isOwner(userId)
        && isValidStudentProfile(incoming(), userId)
        && incoming().uid == existing().uid
        && (!('createdAt' in existing()) || incoming().createdAt == existing().createdAt)
        && incoming().diff(existing()).affectedKeys().hasOnly([
          'fullName', 'grade', 'shift', 'schoolName',
          'lessonReminderMinutes', 'examRemindersEnabled', 'browserNotificationsEnabled', 'updatedAt'
        ]);
      allow delete: if false;

      match /subjects/{subjectId} {
        allow list: if isOwner(userId) && resource.data.ownerId == userId;
        allow get: if isValidId(userId) && isValidId(subjectId) && isOwner(userId);
        allow create: if isValidId(userId) && isValidId(subjectId) && isOwner(userId) && isValidSubject(incoming(), userId);
        allow update: if isValidId(userId) && isValidId(subjectId) && isOwner(userId)
          && isValidSubject(incoming(), userId)
          && incoming().ownerId == existing().ownerId
          && incoming().diff(existing()).affectedKeys().hasOnly(['name', 'color', 'teacher', 'room']);
        allow delete: if isValidId(userId) && isValidId(subjectId) && isOwner(userId);
      }

      match /lessons/{lessonId} {
        allow list: if isOwner(userId) && resource.data.ownerId == userId;
        allow get: if isValidId(userId) && isValidId(lessonId) && isOwner(userId);
        allow create: if isValidId(userId) && isValidId(lessonId) && isOwner(userId) && isValidLesson(incoming(), userId);
        allow update: if isValidId(userId) && isValidId(lessonId) && isOwner(userId)
          && isValidLesson(incoming(), userId)
          && incoming().ownerId == existing().ownerId
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'subjectId', 'subjectName', 'subjectColor', 'dayOfWeek', 'period', 'startTime', 'endTime', 'room', 'teacher', 'note'
          ]);
        allow delete: if isValidId(userId) && isValidId(lessonId) && isOwner(userId);
      }

      match /exams/{examId} {
        allow list: if isOwner(userId) && resource.data.ownerId == userId;
        allow get: if isValidId(userId) && isValidId(examId) && isOwner(userId);
        allow create: if isValidId(userId) && isValidId(examId) && isOwner(userId) && isValidExam(incoming(), userId);
        allow update: if isValidId(userId) && isValidId(examId) && isOwner(userId)
          && isValidExam(incoming(), userId)
          && incoming().ownerId == existing().ownerId
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'subjectId', 'subjectName', 'subjectColor', 'title', 'date', 'time', 'room', 'notes', 'remind7Days', 'remind3Days', 'remind1Day'
          ]);
        allow delete: if isValidId(userId) && isValidId(examId) && isOwner(userId);
      }
    }
  }
}`;

interface FirestoreRulesNoticeProps {
  userEmail: string | null;
  onRetry: () => void;
}

export function FirestoreRulesNotice({
  userEmail,
  onRetry,
}: FirestoreRulesNoticeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-2xl w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                Firestore ruxsatlarini faollashtirish kerak
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {userEmail
                  ? `Hisob: ${userEmail} · Loyiha: aqllikundalik`
                  : 'Loyiha: aqllikundalik'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => signOut(auth)}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 hover:bg-slate-100 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Chiqish</span>
          </button>
        </div>

        <div className="space-y-2.5 text-sm text-slate-600 leading-relaxed">
          <p>
            Siz tizimga muvaffaqiyatli kirdingiz, ammo <strong>aqllikundalik</strong>{' '}
            Firebase loyihasidagi Cloud Firestore xavfsizlik qoidalari hozircha
            o‘qish va yozishni bloklab turibdi (odatda yangi bazada{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              allow read, write: if false;
            </code>{' '}
            turadi).
          </p>
          <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-slate-700">
            <li>
              Pastdagi <strong>Qoidalarni nusxalash</strong> tugmasini bosing.
            </li>
            <li>
              Firebase Console’da{' '}
              <a
                href="https://console.firebase.google.com/project/aqllikundalik/firestore/databases/-default-/rules"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 font-semibold underline hover:text-blue-700"
              >
                aqllikundalik → Firestore Database → Rules
              </a>{' '}
              sahifasini ochib, qoidalarni joylashtiring va <strong>Publish</strong>{' '}
              tugmasini bosing.
            </li>
            <li>
              So‘ngra pastdagi <strong>Qayta tekshirish</strong> tugmasini bosing.
            </li>
          </ol>
        </div>

        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-900">
          <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800 text-xs text-slate-300">
            <span className="font-mono">firestore.rules</span>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[34px] px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Nusxalandi</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Qoidalarni nusxalash</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 text-[11px] leading-relaxed font-mono text-slate-200 overflow-x-auto max-h-60">
            {FIRESTORE_RULES_SNIPPET}
          </pre>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onRetry}
            className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Qoidalarni saqladim, qayta tekshirish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
