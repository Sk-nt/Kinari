import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  initializeFirestore,
  onSnapshot,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { RemoteStore } from './remote';
import { SYNC_TABLES, type SyncRecord, type SyncSnapshot } from './tables';
import type { FirebaseConfig } from './config';
import { splitBatches } from './batches';


export interface SyncUser {
  uid: string;
  email: string | null;
}

export interface FirebaseServices {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
}

let services: FirebaseServices | null = null;

export function getFirebase(config: FirebaseConfig): FirebaseServices {
  if (services) return services;
  const app = initializeApp(config);
  services = {
    app,
    auth: getAuth(app),
    // 記録に undefined の項目があっても書けるようにする
    firestore: initializeFirestore(app, { ignoreUndefinedProperties: true }),
  };
  return services;
}

export function watchUser(auth: Auth, listener: (user: SyncUser | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    listener(user ? { uid: user.uid, email: user.email } : null);
  });
}

export async function signInWithGoogle(auth: Auth): Promise<void> {
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOutUser(auth: Auth): Promise<void> {
  await signOut(auth);
}

/** 利用者ごとの保存先：users/{uid}/{テーブル}/{ID}。ほかの人のデータは、セキュリティルールで読み書きできない */
export function createFirestoreRemote(firestore: Firestore, uid: string): RemoteStore {
  const tableRef = (name: string) => collection(firestore, 'users', uid, name);

  return {
    async getAll() {
      const entries = await Promise.all(
        SYNC_TABLES.map(async (name) => {
          const snapshot = await getDocs(tableRef(name));
          return [name, snapshot.docs.map((d) => d.data() as SyncRecord)] as const;
        }),
      );
      return Object.fromEntries(entries) as SyncSnapshot;
    },

    async write(name, records, removeIds) {
      const operations = [
        ...records.map((record) => ({ kind: 'set' as const, id: record.id, record })),
        ...removeIds.map((id) => ({ kind: 'delete' as const, id, record: null })),
      ];
      const groups = splitBatches(operations, (operation) =>
        operation.record === null ? 100 : JSON.stringify(operation.record).length,
      );
      for (const group of groups) {
        const batch = writeBatch(firestore);
        for (const operation of group) {
          const ref = doc(tableRef(name), operation.id);
          if (operation.kind === 'set') batch.set(ref, operation.record);
          else batch.delete(ref);
        }
        await batch.commit();
      }
    },

    subscribe(name, listener, onError) {
      let first = true;
      return onSnapshot(
        tableRef(name),
        (snapshot) => {
          const initial = first;
          first = false;
          // この端末が書いてまだ届いていないもの（hasPendingWrites）は、端末の方が新しいので受け取らない
          if (initial) {
            listener({
              initial: true,
              upserts: snapshot.docs.map((d) => d.data() as SyncRecord),
              removedIds: [],
            });
            return;
          }
          const changes = snapshot.docChanges().filter((c) => !c.doc.metadata.hasPendingWrites);
          listener({
            initial: false,
            upserts: changes
              .filter((c) => c.type !== 'removed')
              .map((c) => c.doc.data() as SyncRecord),
            removedIds: changes.filter((c) => c.type === 'removed').map((c) => c.doc.id),
          });
        },
        onError,
      );
    },
  };
}
