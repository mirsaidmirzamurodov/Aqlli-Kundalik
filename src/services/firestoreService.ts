import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  buildFirestoreErrorInfo,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  Exam,
  Lesson,
  ReminderLeadMinutes,
  SchoolShift,
  STARTER_SUBJECTS,
  StudentProfile,
  Subject,
  SubjectColor,
} from '../types/planner';

const clampStr = (val: string | undefined, max: number): string =>
  (val || '').trim().slice(0, max);

function reportSnapshotError(
  error: unknown,
  operationType: OperationType,
  path: string,
  onError?: (err: unknown) => void
) {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  if (onError) {
    onError(error);
  } else {
    throw new Error(JSON.stringify(errInfo));
  }
}

export function subscribeToProfile(
  uid: string,
  onData: (profile: StudentProfile | null) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as StudentProfile);
    },
    (error) => reportSnapshotError(error, OperationType.GET, path, onError)
  );
}

export function subscribeToSubjects(
  uid: string,
  onData: (subjects: Subject[]) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}/subjects`;
  const q = query(
    collection(db, 'users', uid, 'subjects'),
    where('ownerId', '==', uid),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: Subject[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Subject, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name, 'uz'));
      onData(items);
    },
    (error) => reportSnapshotError(error, OperationType.LIST, path, onError)
  );
}

export function subscribeToLessons(
  uid: string,
  onData: (lessons: Lesson[]) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}/lessons`;
  const q = query(
    collection(db, 'users', uid, 'lessons'),
    where('ownerId', '==', uid),
    limit(120)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: Lesson[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Lesson, 'id'>),
      }));
      items.sort((a, b) =>
        a.dayOfWeek !== b.dayOfWeek
          ? a.dayOfWeek - b.dayOfWeek
          : a.period - b.period
      );
      onData(items);
    },
    (error) => reportSnapshotError(error, OperationType.LIST, path, onError)
  );
}

export function subscribeToExams(
  uid: string,
  onData: (exams: Exam[]) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}/exams`;
  const q = query(
    collection(db, 'users', uid, 'exams'),
    where('ownerId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: Exam[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Exam, 'id'>),
      }));
      items.sort((a, b) =>
        a.date !== b.date ? a.date.localeCompare(b.date) : a.time.localeCompare(b.time)
      );
      onData(items);
    },
    (error) => reportSnapshotError(error, OperationType.LIST, path, onError)
  );
}

export async function createStudentProfile(params: {
  uid: string;
  fullName: string;
  email: string;
  grade: number;
  shift: SchoolShift;
  schoolName?: string;
}): Promise<void> {
  const path = `users/${params.uid}`;
  const payload = {
    uid: params.uid,
    fullName: clampStr(params.fullName, 100) || "O'quvchi",
    email: clampStr(params.email, 160),
    grade: Math.min(11, Math.max(1, Math.round(params.grade))),
    shift: params.shift,
    schoolName: clampStr(params.schoolName, 120),
    lessonReminderMinutes: 15 as ReminderLeadMinutes,
    examRemindersEnabled: true,
    browserNotificationsEnabled: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', params.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentProfile(
  uid: string,
  updates: {
    fullName: string;
    grade: number;
    shift: SchoolShift;
    schoolName?: string;
    lessonReminderMinutes: ReminderLeadMinutes;
    examRemindersEnabled: boolean;
    browserNotificationsEnabled: boolean;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: clampStr(updates.fullName, 100),
      grade: Math.min(11, Math.max(1, Math.round(updates.grade))),
      shift: updates.shift,
      schoolName: clampStr(updates.schoolName, 120),
      lessonReminderMinutes: updates.lessonReminderMinutes,
      examRemindersEnabled: updates.examRemindersEnabled,
      browserNotificationsEnabled: updates.browserNotificationsEnabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedStarterSubjects(uid: string): Promise<void> {
  const path = `users/${uid}/subjects`;
  try {
    const batch = writeBatch(db);
    for (const item of STARTER_SUBJECTS) {
      const ref = doc(collection(db, 'users', uid, 'subjects'));
      batch.set(ref, {
        ownerId: uid,
        name: item.name,
        color: item.color,
        teacher: '',
        room: item.room,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addSubject(
  uid: string,
  data: { name: string; color: SubjectColor; teacher?: string; room?: string }
): Promise<string> {
  const path = `users/${uid}/subjects`;
  try {
    const ref = await addDoc(collection(db, 'users', uid, 'subjects'), {
      ownerId: uid,
      name: clampStr(data.name, 80),
      color: data.color,
      teacher: clampStr(data.teacher, 80),
      room: clampStr(data.room, 30),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubject(
  uid: string,
  subjectId: string,
  data: { name: string; color: SubjectColor; teacher?: string; room?: string }
): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'subjects', subjectId), {
      name: clampStr(data.name, 80),
      color: data.color,
      teacher: clampStr(data.teacher, 80),
      room: clampStr(data.room, 30),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubject(uid: string, subjectId: string): Promise<void> {
  const path = `users/${uid}/subjects/${subjectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addLesson(
  uid: string,
  data: {
    subjectId: string;
    subjectName: string;
    subjectColor: SubjectColor;
    dayOfWeek: number;
    period: number;
    startTime: string;
    endTime: string;
    room?: string;
    teacher?: string;
    note?: string;
  }
): Promise<void> {
  const path = `users/${uid}/lessons`;
  try {
    await addDoc(collection(db, 'users', uid, 'lessons'), {
      ownerId: uid,
      subjectId: clampStr(data.subjectId, 128),
      subjectName: clampStr(data.subjectName, 80),
      subjectColor: data.subjectColor,
      dayOfWeek: Math.min(6, Math.max(1, Math.round(data.dayOfWeek))),
      period: Math.min(8, Math.max(1, Math.round(data.period))),
      startTime: data.startTime,
      endTime: data.endTime,
      room: clampStr(data.room, 30),
      teacher: clampStr(data.teacher, 80),
      note: clampStr(data.note, 200),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateLesson(
  uid: string,
  lessonId: string,
  data: {
    subjectId: string;
    subjectName: string;
    subjectColor: SubjectColor;
    dayOfWeek: number;
    period: number;
    startTime: string;
    endTime: string;
    room?: string;
    teacher?: string;
    note?: string;
  }
): Promise<void> {
  const path = `users/${uid}/lessons/${lessonId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'lessons', lessonId), {
      subjectId: clampStr(data.subjectId, 128),
      subjectName: clampStr(data.subjectName, 80),
      subjectColor: data.subjectColor,
      dayOfWeek: Math.min(6, Math.max(1, Math.round(data.dayOfWeek))),
      period: Math.min(8, Math.max(1, Math.round(data.period))),
      startTime: data.startTime,
      endTime: data.endTime,
      room: clampStr(data.room, 30),
      teacher: clampStr(data.teacher, 80),
      note: clampStr(data.note, 200),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLesson(uid: string, lessonId: string): Promise<void> {
  const path = `users/${uid}/lessons/${lessonId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'lessons', lessonId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addExam(
  uid: string,
  data: {
    subjectId?: string;
    subjectName: string;
    subjectColor: SubjectColor;
    title: string;
    date: string;
    time: string;
    room?: string;
    notes?: string;
    remind7Days: boolean;
    remind3Days: boolean;
    remind1Day: boolean;
  }
): Promise<void> {
  const path = `users/${uid}/exams`;
  try {
    await addDoc(collection(db, 'users', uid, 'exams'), {
      ownerId: uid,
      subjectId: clampStr(data.subjectId, 128),
      subjectName: clampStr(data.subjectName, 80),
      subjectColor: data.subjectColor,
      title: clampStr(data.title, 120),
      date: data.date,
      time: data.time,
      room: clampStr(data.room, 40),
      notes: clampStr(data.notes, 400),
      remind7Days: Boolean(data.remind7Days),
      remind3Days: Boolean(data.remind3Days),
      remind1Day: Boolean(data.remind1Day),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExam(
  uid: string,
  examId: string,
  data: {
    subjectId?: string;
    subjectName: string;
    subjectColor: SubjectColor;
    title: string;
    date: string;
    time: string;
    room?: string;
    notes?: string;
    remind7Days: boolean;
    remind3Days: boolean;
    remind1Day: boolean;
  }
): Promise<void> {
  const path = `users/${uid}/exams/${examId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'exams', examId), {
      subjectId: clampStr(data.subjectId, 128),
      subjectName: clampStr(data.subjectName, 80),
      subjectColor: data.subjectColor,
      title: clampStr(data.title, 120),
      date: data.date,
      time: data.time,
      room: clampStr(data.room, 40),
      notes: clampStr(data.notes, 400),
      remind7Days: Boolean(data.remind7Days),
      remind3Days: Boolean(data.remind3Days),
      remind1Day: Boolean(data.remind1Day),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExam(uid: string, examId: string): Promise<void> {
  const path = `users/${uid}/exams/${examId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'exams', examId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
