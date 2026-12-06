import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { BookOpen, Loader2 } from 'lucide-react';
import { auth, isPermissionDeniedError, testConnection } from './lib/firebase';
import {
  subscribeToExams,
  subscribeToLessons,
  subscribeToProfile,
  subscribeToSubjects,
} from './services/firestoreService';
import { AppTab, Exam, Lesson, StudentProfile, Subject } from './types/planner';
import {
  computeActiveReminders,
  dispatchBrowserNotifications,
} from './utils/reminders';
import { toDateKey } from './utils/uzbekCalendar';
import { AppShell } from './components/AppShell';
import { AuthScreen } from './components/AuthScreen';
import { CalendarView } from './components/CalendarView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExamsView } from './components/ExamsView';
import { FirestoreRulesNotice } from './components/FirestoreRulesNotice';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OnboardingModal } from './components/OnboardingModal';
import { ProfileModal } from './components/ProfileModal';
import { SubjectsView } from './components/SubjectsView';
import { TimetableView } from './components/TimetableView';

function AqlliKundalikApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [now, setNow] = useState(() => new Date());

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Cross-tab quick-add triggers
  const [quickLessonDay, setQuickLessonDay] = useState<number | null>(null);
  const [quickExamDate, setQuickExamDate] = useState<string | null>(null);
  const [editingExamExternal, setEditingExamExternal] = useState<Exam | null>(null);

  // Test Firestore connection on initial mount
  useEffect(() => {
    void testConnection();
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      setPermissionBlocked(false);
      if (!currentUser) {
        setProfile(null);
        setProfileLoaded(false);
        setSubjects([]);
        setLessons([]);
        setExams([]);
      }
    });
    return unsub;
  }, []);

  // 1. Subscribe to student profile first
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    setProfileLoaded(false);
    setPermissionBlocked(false);

    const handleSubError = (err: unknown) => {
      if (isPermissionDeniedError(err)) {
        setPermissionBlocked(true);
        setProfileLoaded(true);
      }
    };

    const unsubProfile = subscribeToProfile(
      uid,
      (data) => {
        setProfile(data);
        setProfileLoaded(true);
        setPermissionBlocked(false);
      },
      handleSubError
    );

    return () => {
      unsubProfile();
    };
  }, [authReady, uid, retryTick]);

  // 2. Subscribe to subjects, lessons, and exams only once profile is loaded and accessible
  useEffect(() => {
    if (!authReady || !uid || !profile || permissionBlocked) return;

    const handleSubError = (err: unknown) => {
      if (isPermissionDeniedError(err)) {
        setPermissionBlocked(true);
      }
    };

    const unsubSubjects = subscribeToSubjects(uid, setSubjects, handleSubError);
    const unsubLessons = subscribeToLessons(uid, setLessons, handleSubError);
    const unsubExams = subscribeToExams(uid, setExams, handleSubError);

    return () => {
      unsubSubjects();
      unsubLessons();
      unsubExams();
    };
  }, [authReady, uid, profile, permissionBlocked, retryTick]);

  // Live clock tick every 30s for lesson countdowns & reminders
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const reminders = useMemo(() => {
    if (!profile) return [];
    return computeActiveReminders(profile, lessons, exams, now);
  }, [profile, lessons, exams, now]);

  // Dispatch Web Notifications for active reminders (deduplicated)
  useEffect(() => {
    if (!profile) return;
    dispatchBrowserNotifications(
      reminders,
      profile.uid,
      profile.browserNotificationsEnabled
    );
  }, [reminders, profile]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-4">
          <BookOpen className="w-6 h-6" />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
          <span>Aqlli Kundalik yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  if (permissionBlocked) {
    return (
      <FirestoreRulesNotice
        userEmail={user.email}
        onRetry={() => setRetryTick((t) => t + 1)}
      />
    );
  }

  if (!profileLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Profil ma’lumotlari yuklanmoqda...</span>
        </div>
      </div>
    );
  }

  if (!profile) {
    return <OnboardingModal user={user} />;
  }

  const handleQuickAddLesson = (day?: number) => {
    setQuickLessonDay(day || 1);
    setActiveTab('timetable');
  };

  const handleQuickAddExam = (dateKey?: string) => {
    setQuickExamDate(dateKey || toDateKey(now));
    setActiveTab('exams');
  };

  const handleEditExamFromCalendar = (exam: Exam) => {
    setEditingExamExternal(exam);
    setActiveTab('exams');
  };

  return (
    <AppShell
      profile={profile}
      activeTab={activeTab}
      reminders={reminders}
      onTabChange={setActiveTab}
      onOpenNotifications={() => setNotificationsOpen(true)}
      onOpenProfile={() => setProfileOpen(true)}
    >
      {activeTab === 'dashboard' && (
        <DashboardView
          profile={profile}
          subjects={subjects}
          lessons={lessons}
          exams={exams}
          reminders={reminders}
          now={now}
          onNavigate={setActiveTab}
          onQuickAddLesson={handleQuickAddLesson}
          onQuickAddExam={() => handleQuickAddExam()}
          onOpenNotifications={() => setNotificationsOpen(true)}
        />
      )}

      {activeTab === 'timetable' && (
        <TimetableView
          profile={profile}
          subjects={subjects}
          lessons={lessons}
          initialModalDay={quickLessonDay}
          onClearInitialModalDay={() => setQuickLessonDay(null)}
        />
      )}

      {activeTab === 'calendar' && (
        <CalendarView
          profile={profile}
          lessons={lessons}
          exams={exams}
          now={now}
          onAddExamForDate={(dateKey) => handleQuickAddExam(dateKey)}
          onEditExam={handleEditExamFromCalendar}
        />
      )}

      {activeTab === 'exams' && (
        <ExamsView
          profile={profile}
          subjects={subjects}
          exams={exams}
          now={now}
          initialModalDate={quickExamDate}
          editingExamExternal={editingExamExternal}
          onClearExternalModal={() => {
            setQuickExamDate(null);
            setEditingExamExternal(null);
          }}
        />
      )}

      {activeTab === 'subjects' && (
        <SubjectsView profile={profile} subjects={subjects} lessons={lessons} />
      )}

      <NotificationsDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        profile={profile}
        reminders={reminders}
        exams={exams}
        now={now}
        onNavigate={setActiveTab}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        profile={profile}
      />
    </AppShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AqlliKundalikApp />
    </ErrorBoundary>
  );
}
