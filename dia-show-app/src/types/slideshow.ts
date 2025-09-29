export interface SlideImage {
  id: string;
  file: File;
  url: string;
  order: number;
  animation?: {
    zoom: number;
    panX: number;
    panY: number;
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

export interface SlideshowData {
  id: string;
  name: string;
  images: {
    id: string;
    url: string;
    order: number;
    animation?: {
      zoom: number;
      panX: number;
      panY: number;
      duration: number;
    };
  }[];
  audioUrl?: string;
  duration: number;
  createdAt: string;
}