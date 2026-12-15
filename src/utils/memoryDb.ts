import type { MemoryEntry } from '../types/memory';
import { makeEditorialArt } from './imageTools';

const DB_NAME = 'afterimage_archive_v1';
const DB_VERSION = 1;
const STORE_NAME = 'memories';
const SEEDED_FLAG = 'afterimage_seeded_v1';

const STARTER_MEMORIES: MemoryEntry[] = [
  {
    id: 'seed-1',
    title: 'First Production Deployment & Domain Launch',
    date: '2026-12-13',
    location: 'Hyderabad, India',
    category: 'Milestone',
    reflection:
      'Shipped the canonical portfolio domain, configured permanent redirects, and verified live search indexing. Quiet late-evening satisfaction watching every check turn green.',
    tags: ['launch', 'engineering', 'web'],
    imageDataUrl: makeEditorialArt(['#efe7d8', '#d97706', '#1c1917'], 'ARCHIVE · 01'),
    favorite: true,
    createdAt: 1765632000000,
    updatedAt: 1765632000000
  },
  {
    id: 'seed-2',
    title: 'Late-Night Interface Studies & Grid Notes',
    date: '2026-11-24',
    location: 'Desk Studio',
    category: 'Craft',
    reflection:
      'Sketched high-contrast editorial layouts pairing Instrument Serif with monospace timestamps. Focused on calm spacing where photos and notes breathe without feed noise.',
    tags: ['design', 'typography', 'notes'],
    imageDataUrl: makeEditorialArt(['#e5ece9', '#0f766e', '#111827'], 'ARCHIVE · 02'),
    favorite: false,
    createdAt: 1763990400000,
    updatedAt: 1763990400000
  },
  {
    id: 'seed-3',
    title: 'Evening Walk After the Rain',
    date: '2026-10-08',
    location: 'Jubilee Hills',
    category: 'Everyday',
    reflection:
      'Warm streetlights reflecting off wet asphalt after a sudden October downpour. Stopped to jot down a few ideas for local-first software that respects attention.',
    tags: ['walk', 'rain', 'calm'],
    imageDataUrl: makeEditorialArt(['#f3e8e2', '#c2410c', '#292524'], 'ARCHIVE · 03'),
    favorite: true,
    createdAt: 1759881600000,
    updatedAt: 1759881600000
  },
  {
    id: 'seed-4',
    title: 'Security Lab & Packet Analysis Session',
    date: '2026-08-19',
    location: 'Campus Lab',
    category: 'Reflection',
    reflection:
      'Spent the afternoon tracing authentication handshakes and salted scrypt verification flows. Building secure systems feels clearer when you inspect every byte.',
    tags: ['cybersecurity', 'systems', 'study'],
    imageDataUrl: makeEditorialArt(['#e6e8f0', '#1d4ed8', '#0f172a'], 'ARCHIVE · 04'),
    favorite: false,
    createdAt: 1755561600000,
    updatedAt: 1755561600000
  }
];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

export async function getAllMemories(): Promise<MemoryEntry[]> {
  const db = await openDb();
  const entries = await new Promise<MemoryEntry[]>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as MemoryEntry[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error('Failed to read memories'));
  });

  if (entries.length === 0 && !localStorage.getItem(SEEDED_FLAG)) {
    for (const item of STARTER_MEMORIES) {
      await putMemory(item);
    }
    localStorage.setItem(SEEDED_FLAG, '1');
    return STARTER_MEMORIES;
  }

  return entries;
}

export async function putMemory(entry: MemoryEntry): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save memory'));
  });
  localStorage.setItem(SEEDED_FLAG, '1');
}

export async function removeMemory(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to delete memory'));
  });
}

export async function replaceAllMemories(entries: MemoryEntry[]): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const entry of entries) {
      store.put(entry);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to import archive'));
  });
  localStorage.setItem(SEEDED_FLAG, '1');
}
