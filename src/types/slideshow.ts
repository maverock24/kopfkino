export interface SlideImage {
  id: string;
  file: File;
  url: string;
  order: number;
  animation?: {
    zoomStart: number;
    zoomEnd: number;
    panXStart: number;
    panYStart: number;
    panXEnd: number;
    panYEnd: number;
    rotationStart: number;
    rotationEnd: number;
    duration: number;
  };
}

export interface Slideshow {
  id: string;
  name: string;
  images: SlideImage[];
  audioFile?: File;
  audioUrl?: string;
  duration: number;
  createdAt: Date;
}

export type TransitionType = 'fade' | 'slide' | 'zoom' | 'none';

export interface SlideshowData {
  id: string;
  name: string;
  images: {
    id: string;
    url: string;
    order: number;
    animation?: {
      zoomStart: number;
      zoomEnd: number;
      panXStart: number;
      panYStart: number;
      panXEnd: number;
      panYEnd: number;
      rotationStart: number;
      rotationEnd: number;
      duration: number;
    };
  }[];
  audioUrl?: string;
  duration: number;
  transitionType?: TransitionType;
  transitionDuration?: number;
  createdAt: string;
}