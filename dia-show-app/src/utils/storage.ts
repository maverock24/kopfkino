import { SlideshowData } from '@/types/slideshow';

const SLIDESHOWS_KEY = 'dia-show-slideshows';

export const saveSlideshow = (slideshow: SlideshowData): void => {
  const existing = getSlideshows();
  const updated = existing.filter(s => s.id !== slideshow.id);
  updated.push(slideshow);
  localStorage.setItem(SLIDESHOWS_KEY, JSON.stringify(updated));
};

export const getSlideshows = (): SlideshowData[] => {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(SLIDESHOWS_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const deleteSlideshow = (id: string): void => {
  const existing = getSlideshows();
  const filtered = existing.filter(s => s.id !== id);
  localStorage.setItem(SLIDESHOWS_KEY, JSON.stringify(filtered));
};

export const getSlideshow = (id: string): SlideshowData | null => {
  const slideshows = getSlideshows();
  return slideshows.find(s => s.id === id) || null;
};