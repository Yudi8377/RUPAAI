import type { SpecialistResult } from './serviceAgentClient';

export type ServiceReference = {
  id: string;
  createdAt: string;
  serviceId: string;
  serviceTitle: string;
  offering: string;
  goal: string;
  mode: 'live' | 'capture' | 'photo';
  agentName?: string;
  result?: SpecialistResult['result'];
  resultSource?: SpecialistResult['source'];
  visualStatus: 'experimental-overlay' | 'consultation-reference' | 'source-only' | 'none';
  image?: Blob;
};

export type NewServiceReference = Omit<ServiceReference, 'id' | 'createdAt'>;

const DATABASE_NAME = 'rupaai-local-service-references';
const DATABASE_VERSION = 1;
const STORE_NAME = 'references';
const MAX_STORED_IMAGE_BYTES = 8 * 1024 * 1024;
let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('Penyimpanan lokal tidak tersedia di browser ini.'));
  }
  if (databasePromise) return databasePromise;

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    } catch {
      reject(new Error('Browser tidak mengizinkan penyimpanan referensi lokal.'));
      return;
    }

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        databasePromise = null;
      };
      resolve(database);
    };
    request.onerror = () => reject(new Error('Referensi lokal tidak dapat dibuka. Periksa ruang penyimpanan browser.'));
    request.onblocked = () => reject(new Error('Penyimpanan referensi sedang dipakai tab lain. Tutup tab RUPAAI lain lalu coba lagi.'));
  });
  databasePromise.catch(() => { databasePromise = null; });
  return databasePromise;
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `ref-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validateReference(reference: NewServiceReference): void {
  if (!reference.serviceId.trim() || !reference.serviceTitle.trim() || !reference.offering.trim()) {
    throw new Error('Pilih kategori dan layanan sebelum menyimpan referensi.');
  }
  if (reference.goal.length > 600) throw new Error('Tujuan konsultasi melebihi batas penyimpanan.');
  if (reference.image && (!['image/jpeg', 'image/png', 'image/webp'].includes(reference.image.type) || reference.image.size > MAX_STORED_IMAGE_BYTES)) {
    throw new Error('Gambar referensi harus JPG, PNG, atau WebP dan berukuran maksimal 8 MB.');
  }
}

export async function saveServiceReference(input: NewServiceReference): Promise<ServiceReference> {
  validateReference(input);
  const reference: ServiceReference = { ...input, id: makeId(), createdAt: new Date().toISOString() };
  const database = await openDatabase();

  return new Promise<ServiceReference>((resolve, reject) => {
    let settled = false;
    const fail = () => {
      if (settled) return;
      settled = true;
      reject(new Error('Referensi tidak tersimpan. Periksa ruang penyimpanan browser atau hapus referensi lama.'));
    };
    try {
      const transaction = database.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).add(reference);
      transaction.oncomplete = () => {
        if (settled) return;
        settled = true;
        resolve(reference);
      };
      transaction.onerror = fail;
      transaction.onabort = fail;
    } catch {
      fail();
    }
  });
}

export async function listServiceReferences(): Promise<ServiceReference[]> {
  const database = await openDatabase();
  return new Promise<ServiceReference[]>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly');
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => {
      const references = request.result as ServiceReference[];
      resolve(references.sort((left, right) => right.createdAt.localeCompare(left.createdAt)));
    };
    request.onerror = () => reject(new Error('Daftar referensi lokal tidak dapat dibaca.'));
  });
}

export async function deleteServiceReference(id: string): Promise<void> {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error('Referensi tidak dapat dihapus.'));
    transaction.onabort = () => reject(new Error('Penghapusan referensi dibatalkan oleh browser.'));
  });
}

export async function clearServiceReferences(): Promise<void> {
  const database = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    transaction.objectStore(STORE_NAME).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(new Error('Referensi tidak dapat dihapus.'));
    transaction.onabort = () => reject(new Error('Penghapusan referensi dibatalkan oleh browser.'));
  });
}
