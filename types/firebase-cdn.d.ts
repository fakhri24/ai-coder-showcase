declare module "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js" {
  export interface FirebaseApp {
    name: string;
  }
  export interface FirebaseOptions {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket?: string;
    messagingSenderId?: string;
    appId?: string;
  }
  export function initializeApp(options: FirebaseOptions): FirebaseApp;
}

declare module "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js" {
  import type { FirebaseApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";

  export interface FirebaseAuth {
    app: FirebaseApp;
  }
  export interface FirebaseUser {
    uid: string;
    displayName: string | null;
    photoURL: string | null;
    email: string | null;
  }
  export class GoogleAuthProvider {}
  export function getAuth(app?: FirebaseApp): FirebaseAuth;
  export function onAuthStateChanged(
    auth: FirebaseAuth,
    callback: (user: FirebaseUser | null) => void,
  ): () => void;
  export function signInWithPopup(auth: FirebaseAuth, provider: GoogleAuthProvider): Promise<unknown>;
  export function signInWithRedirect(auth: FirebaseAuth, provider: GoogleAuthProvider): Promise<void>;
  export function signOut(auth: FirebaseAuth): Promise<void>;
}

declare module "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js" {
  import type { FirebaseApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";

  export interface Firestore {
    app: FirebaseApp;
  }
  export interface Timestamp {
    seconds: number;
    nanoseconds: number;
    toDate(): Date;
    toMillis(): number;
  }
  export type DocumentData = Record<string, unknown>;
  export interface DocumentReference {
    readonly type?: "document";
    id: string;
    path: string;
  }
  export interface CollectionReference {
    readonly type?: "collection";
    id: string;
    path: string;
  }
  export interface QueryConstraint {
    type: string;
  }
  export interface Query {
    readonly type?: "query";
  }
  export interface DocumentSnapshot {
    id: string;
    exists(): boolean;
    data(): DocumentData | undefined;
  }
  export interface QueryDocumentSnapshot {
    id: string;
    data(): DocumentData;
  }
  export interface QuerySnapshot {
    docs: QueryDocumentSnapshot[];
    forEach(callback: (doc: QueryDocumentSnapshot) => void): void;
  }
  export interface Transaction {
    get(ref: DocumentReference): Promise<DocumentSnapshot>;
    set(ref: DocumentReference, data: DocumentData): Transaction;
    update(ref: DocumentReference, data: DocumentData): Transaction;
    delete(ref: DocumentReference): Transaction;
  }
  export interface WriteBatch {
    set(ref: DocumentReference, data: DocumentData): WriteBatch;
    update(ref: DocumentReference, data: DocumentData): WriteBatch;
    delete(ref: DocumentReference): WriteBatch;
    commit(): Promise<void>;
  }
  export interface FieldValue {
    isEqual(other: FieldValue): boolean;
  }
  export type Unsubscribe = () => void;

  export function getFirestore(app?: FirebaseApp): Firestore;
  export function collection(
    db: Firestore,
    path: string,
    ...pathSegments: string[]
  ): CollectionReference;
  export function doc(
    dbOrCol: Firestore | CollectionReference,
    ...pathSegments: string[]
  ): DocumentReference;
  export function query(
    ref: CollectionReference | Query,
    ...constraints: QueryConstraint[]
  ): Query;
  export function orderBy(fieldPath: string, directionStr?: "asc" | "desc"): QueryConstraint;
  export function limit(limitCount: number): QueryConstraint;
  export function onSnapshot(
    ref: DocumentReference,
    onNext: (snap: DocumentSnapshot) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe;
  export function onSnapshot(
    ref: CollectionReference | Query,
    onNext: (snap: QuerySnapshot) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe;
  export function addDoc(ref: CollectionReference, data: DocumentData): Promise<DocumentReference>;
  export function setDoc(ref: DocumentReference, data: DocumentData): Promise<void>;
  export function updateDoc(ref: DocumentReference, data: DocumentData): Promise<void>;
  export function deleteDoc(ref: DocumentReference): Promise<void>;
  export function runTransaction<T>(
    db: Firestore,
    updateFunction: (tx: Transaction) => Promise<T>,
  ): Promise<T>;
  export function writeBatch(db: Firestore): WriteBatch;
  export function serverTimestamp(): FieldValue;
  export function increment(n: number): FieldValue;
}
