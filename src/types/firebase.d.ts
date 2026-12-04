/**
 * Type declarations for Firebase Client & Admin SDKs
 */

declare module "firebase/app" {
  export interface FirebaseApp {
    name: string;
    options: Record<string, unknown>;
  }
  export function initializeApp(config: Record<string, unknown>): FirebaseApp;
  export function getApps(): FirebaseApp[];
  export function getApp(name?: string): FirebaseApp;
}

declare module "firebase/auth" {
  export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
    emailVerified: boolean;
    isAnonymous: boolean;
    metadata: Record<string, unknown>;
    providerData: unknown[];
    refreshToken: string;
    tenantId: string | null;
    delete: () => Promise<void>;
    getIdToken: (forceRefresh?: boolean) => Promise<string>;
    getIdTokenResult: (forceRefresh?: boolean) => Promise<any>;
    reload: () => Promise<void>;
    toJSON: () => Record<string, unknown>;
    phoneNumber: string | null;
    photoURL: string | null;
    providerId: string;
  }
  export interface UserCredential {
    user: User;
  }
  export interface Auth {
    currentUser: User | null;
  }
  export interface Persistence {
    readonly type: string;
  }
  export const browserLocalPersistence: Persistence;
  export const browserSessionPersistence: Persistence;
  export function getAuth(app?: any): Auth;
  export function setPersistence(auth: Auth, persistence: Persistence): Promise<void>;
  export function connectAuthEmulator(auth: Auth, url: string, options?: any): void;
  export function onAuthStateChanged(auth: Auth, nextOrObserver: (user: User | null) => void): () => void;
  export function signInWithEmailAndPassword(auth: Auth, email: string, pass: string): Promise<UserCredential>;
  export function createUserWithEmailAndPassword(auth: Auth, email: string, pass: string): Promise<UserCredential>;
  export class GoogleAuthProvider {
    constructor();
    addScope(scope: string): this;
    setCustomParameters(customOAuthParameters: Record<string, string>): this;
  }
  export function signInWithPopup(auth: Auth, provider: any): Promise<UserCredential>;
  export function signOut(auth: Auth): Promise<void>;
  export function deleteUser(user: User): Promise<void>;
  export function sendEmailVerification(user: User): Promise<void>;
  export function sendPasswordResetEmail(auth: Auth, email: string): Promise<void>;
}

declare module "firebase/firestore" {
  export interface Firestore {
    type: string;
  }
  export interface DocumentReference<T = any> {
    id: string;
    path: string;
  }
  export interface DocumentSnapshot<T = any> {
    id: string;
    ref: DocumentReference<T>;
    exists: () => boolean;
    data: () => T | undefined;
  }
  export interface QuerySnapshot<T = any> {
    docs: DocumentSnapshot<T>[];
    empty: boolean;
    size: number;
  }
  export function getFirestore(app?: any): Firestore;
  export function connectFirestoreEmulator(db: Firestore, host: string, port: number): void;
  export function collection(db: Firestore, ...pathSegments: string[]): any;
  export function doc(db: Firestore, ...pathSegments: string[]): any;
  export function getDocs(query: any): Promise<QuerySnapshot>;
  export function getDoc(docRef: any): Promise<DocumentSnapshot>;
  export function setDoc(docRef: any, data: any, options?: any): Promise<void>;
  export function addDoc(collectionRef: any, data: any): Promise<DocumentReference>;
  export function updateDoc(docRef: any, data: any): Promise<void>;
  export function deleteDoc(docRef: any): Promise<void>;
  export function query(collectionRef: any, ...queryConstraints: any[]): any;
  export function where(fieldPath: string, opStr: string, value: any): any;
  export function orderBy(fieldPath: string, directionStr?: "asc" | "desc"): any;
  export function limit(limitNumber: number): any;
  export function startAfter(...fieldValues: any[]): any;
  export function serverTimestamp(): any;
}

declare module "firebase/storage" {
  export interface FirebaseStorage {
    maxOperationRetryTime: number;
  }
  export function getStorage(app?: any): FirebaseStorage;
  export function connectStorageEmulator(storage: FirebaseStorage, host: string, port: number): void;
  export function ref(storage: FirebaseStorage, path?: string): any;
  export function uploadBytes(ref: any, data: any, metadata?: any): Promise<any>;
  export function uploadBytesResumable(ref: any, data: any, metadata?: any): any;
  export function deleteObject(ref: any): Promise<void>;
  export function getDownloadURL(ref: any): Promise<string>;
}

declare module "firebase/analytics" {
  export interface Analytics {
    app: any;
  }
  export function getAnalytics(app?: any): Analytics;
  export function isSupported(): Promise<boolean>;
}

declare module "firebase-admin" {
  export interface App {
    name: string;
  }
  export const apps: (App | null)[];
  export function initializeApp(options?: any): App;
  export namespace credential {
    export function cert(serviceAccountPathOrObject: any): any;
  }
  export function auth(app?: App): any;
  export function firestore(app?: App): any;
  export function storage(app?: App): any;
}
