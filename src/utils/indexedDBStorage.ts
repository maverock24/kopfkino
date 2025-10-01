import { SlideshowData } from '@/types/slideshow';

const DB_NAME = 'dia-show-db';
const DB_VERSION = 1;
const STORE_NAME = 'slideshows';

let dbInstance: IDBDatabase | null = null;

const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      resolve(dbInstance);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      resolve(dbInstance);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      // Create object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        objectStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
};

export const saveSlideshowIDB = async (slideshow: SlideshowData): Promise<void> => {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(slideshow);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to save slideshow to IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error('Failed to access IndexedDB: ' + (error instanceof Error ? error.message : 'Unknown error'));
  }
};

export const getSlideshowsIDB = async (): Promise<SlideshowData[]> => {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();

      request.onsuccess = () => {
        resolve(request.result || []);
      };

      request.onerror = () => {
        reject(new Error('Failed to get slideshows from IndexedDB'));
      };
    });
  } catch (error) {
    console.error('IndexedDB error:', error);
    return [];
  }
};

export const getSlideshowIDB = async (id: string): Promise<SlideshowData | null> => {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(id);

      request.onsuccess = () => {
        resolve(request.result || null);
      };

      request.onerror = () => {
        reject(new Error('Failed to get slideshow from IndexedDB'));
      };
    });
  } catch (error) {
    console.error('IndexedDB error:', error);
    return null;
  }
};

export const deleteSlideshowIDB = async (id: string): Promise<void> => {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(id);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error('Failed to delete slideshow from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error('Failed to access IndexedDB: ' + (error instanceof Error ? error.message : 'Unknown error'));
  }
};

// Migration function to move data from localStorage to IndexedDB
export const migrateFromLocalStorage = async (): Promise<void> => {
  try {
    const SLIDESHOWS_KEY = 'dia-show-slideshows';
    const stored = localStorage.getItem(SLIDESHOWS_KEY);

    if (stored) {
      const slideshows: SlideshowData[] = JSON.parse(stored);

      for (const slideshow of slideshows) {
        await saveSlideshowIDB(slideshow);
      }

      // Optionally remove from localStorage after successful migration
      // localStorage.removeItem(SLIDESHOWS_KEY);
      console.log('Migrated', slideshows.length, 'slideshows to IndexedDB');
    }
  } catch (error) {
    console.error('Migration error:', error);
  }
};
