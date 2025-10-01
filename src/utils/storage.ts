import { SlideshowData } from '@/types/slideshow';
import {
  saveSlideshowIDB,
  getSlideshowsIDB,
  getSlideshowIDB,
  deleteSlideshowIDB,
  migrateFromLocalStorage
} from './indexedDBStorage';

const SLIDESHOWS_KEY = 'dia-show-slideshows';
const USE_INDEXEDDB_KEY = 'dia-show-use-indexeddb';

// Check if we should use IndexedDB (set to true after first large save)
const shouldUseIndexedDB = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem(USE_INDEXEDDB_KEY) === 'true';
};

const setUseIndexedDB = (value: boolean): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USE_INDEXEDDB_KEY, value.toString());
};

// Migrate data on first load
if (typeof window !== 'undefined') {
  migrateFromLocalStorage().catch(console.error);
}

export const saveSlideshow = async (slideshow: SlideshowData): Promise<void> => {
  // Always try to save to IndexedDB
  try {
    await saveSlideshowIDB(slideshow);
    setUseIndexedDB(true);
  } catch (error) {
    console.error('IndexedDB save failed, falling back to localStorage:', error);

    // Fallback to localStorage for smaller data
    try {
      const existing = await getSlideshows();
      const updated = existing.filter(s => s.id !== slideshow.id);
      updated.push(slideshow);

      const dataToSave = JSON.stringify(updated);
      const dataSizeMB = (dataToSave.length / (1024 * 1024)).toFixed(2);

      // Check size before saving
      if (dataToSave.length > 5 * 1024 * 1024) {
        throw new Error(`Slideshow data is too large (${dataSizeMB}MB) for localStorage and IndexedDB failed. Please try again or use fewer/smaller images.`);
      }

      localStorage.setItem(SLIDESHOWS_KEY, dataToSave);
    } catch (localError) {
      if (localError instanceof DOMException && localError.name === 'QuotaExceededError') {
        throw new Error('Storage quota exceeded. Please use fewer or smaller images.');
      }
      throw localError;
    }
  }
};

export const getSlideshows = async (): Promise<SlideshowData[]> => {
  if (typeof window === 'undefined') return [];

  // Try IndexedDB first
  try {
    const idbSlideshows = await getSlideshowsIDB();
    if (idbSlideshows.length > 0) {
      return idbSlideshows;
    }
  } catch (error) {
    console.error('IndexedDB get failed, falling back to localStorage:', error);
  }

  // Fallback to localStorage
  const stored = localStorage.getItem(SLIDESHOWS_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const deleteSlideshow = async (id: string): Promise<void> => {
  // Try IndexedDB first
  try {
    await deleteSlideshowIDB(id);
  } catch (error) {
    console.error('IndexedDB delete failed, falling back to localStorage:', error);
  }

  // Also delete from localStorage
  try {
    const existing = await getSlideshows();
    const filtered = existing.filter(s => s.id !== id);
    localStorage.setItem(SLIDESHOWS_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('localStorage delete failed:', error);
  }
};

export const getSlideshow = async (id: string): Promise<SlideshowData | null> => {
  // Try IndexedDB first
  try {
    const slideshow = await getSlideshowIDB(id);
    if (slideshow) return slideshow;
  } catch (error) {
    console.error('IndexedDB get failed, falling back to localStorage:', error);
  }

  // Fallback to localStorage
  const slideshows = await getSlideshows();
  return slideshows.find(s => s.id === id) || null;
};