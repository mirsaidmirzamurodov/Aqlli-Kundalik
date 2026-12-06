import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD27Va0ymfhuckU8wYsFKmBuPUbE3NOdhY",
  authDomain: "aqllikundalik.firebaseapp.com",
  projectId: "aqllikundalik",
  storageBucket: "aqllikundalik.firebasestorage.app",
  messagingSenderId: "172042592893",
  appId: "1:172042592893:web:3dc1decb780a5f37930714",
  measurementId: "G-2M53TDSYNP",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
auth.languageCode = 'uz';

export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function isPermissionDeniedError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  return (
    code.includes('permission-denied') ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Firebase bilan bog'lanishda xatolik: internet aloqasi yoki konfiguratsiyani tekshiring.");
      return false;
    }
    // Permission denied on test/connection still confirms Firestore server is reachable
    return true;
  }
}

export function getFirebaseErrorMessageUz(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (code === 'auth/email-already-in-use') {
    return "Bu elektron pochta manzili allaqachon ro'yxatdan o'tgan.";
  }
  if (code === 'auth/invalid-email') {
    return "Elektron pochta manzili noto'g'ri kiritildi.";
  }
  if (code === 'auth/weak-password') {
    return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return "Elektron pochta yoki parol noto'g'ri.";
  }
  if (code === 'auth/too-many-requests') {
    return "Juda ko'p urinish bo'ldi. Birozdan so'ng qayta urinib ko'ring.";
  }
  if (code === 'auth/operation-not-allowed') {
    return "Ushbu kirish usuli Firebase Console'da yoqilmagan. Authentication bo'limidan yoqing.";
  }
  if (code === 'auth/popup-closed-by-user') {
    return "Kirish oynasi yopildi. Qaytadan urinib ko'ring.";
  }
  if (code === 'auth/popup-blocked') {
    return "Brauzer qalqib chiquvchi oynani blokladi. Ruxsat bering yoki elektron pochta orqali kiring.";
  }
  if (code === 'auth/network-request-failed') {
    return "Internet aloqasi uzildi. Tarmoqni tekshiring.";
  }
  if (msg.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return "Ma'lumotlarga kirish ruxsati berilmadi. Firestore xavfsizlik qoidalarini tekshiring.";
  }
  if (msg.includes('Quota exceeded')) {
    return "Kunlik ma'lumotlar bazasi limiti tugadi. Ertaga qayta urinib ko'ring.";
  }
  return "Xatolik yuz berdi. Iltimos, qaytadan urinib ko'ring.";
}
