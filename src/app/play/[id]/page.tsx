'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getSlideshow } from '@/utils/storage';
import { SlideshowData, SlideImage } from '@/types/slideshow';
import { SlideshowPlayer } from '@/app/create/SlideshowPlayer';

export default function PlaySlideshow() {
  const params = useParams();
  const router = useRouter();
  const [slideshow, setSlideshow] = useState<SlideshowData | null>(null);
  const [images, setImages] = useState<SlideImage[]>([]);

  useEffect(() => {
    const loadSlideshow = async () => {
      if (params.id) {
        const data = await getSlideshow(params.id as string);
        if (data) {
          setSlideshow(data);
          // Convert SlideshowData images to SlideImage format
          const convertedImages: SlideImage[] = data.images.map(img => ({
            id: img.id,
            file: new File([], 'image'), // Placeholder file object
            url: img.url,
            order: img.order,
            animation: img.animation,
          }));
          setImages(convertedImages);
        } else {
          router.push('/');
        }
      }
    };
    loadSlideshow();
  }, [params.id, router]);

  if (!slideshow || images.length === 0) {
    return null;
  }

  return (
    <SlideshowPlayer
      images={images}
      audioUrl={slideshow.audioUrl}
      transitionType={slideshow.transitionType || 'fade'}
      transitionDuration={slideshow.transitionDuration || 1}
      onClose={() => router.push('/')}
    />
  );
}