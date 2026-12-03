export type DraftVersion = { sequence: number; id: string };

const storeName = 'draft-versions';
let opened: Promise<IDBDatabase | undefined> | undefined;

function versionDatabase() {
  return opened ??= new Promise<IDBDatabase | undefined>((resolve) => {
    try {
      const request = indexedDB.open('bai-giang-hay:soan-bai', 1);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function coordinateDraftSave(key: string, save: (latest?: DraftVersion) => DraftVersion | undefined) {
  const db = await versionDatabase();
  if (!db) {
    save();
    return;
  }
  // The shared transaction serializes saves and sees the newest revision even if
  // the other tab's localStorage update has not reached this renderer yet.
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(storeName, 'readwrite');
    const store = transaction.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => {
      const saved = save(request.result);
      if (saved) store.put(saved, key);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });
}
