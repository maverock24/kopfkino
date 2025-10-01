import { Box } from '@mantine/core';
import { SlideImage, TransitionType } from '@/types/slideshow';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

interface SlideshowPlayerProps {
  images: SlideImage[];
  audioUrl?: string;
  transitionType: TransitionType;
  transitionDuration: number;
  onClose: () => void;
}

const transitionVariants = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slide: {
    initial: { x: '100%', opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: '-100%', opacity: 0 },
  },
  zoom: {
    initial: { scale: 0.8, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 1.2, opacity: 0 },
  },
  none: {
    initial: { opacity: 1 },
    animate: { opacity: 1 },
    exit: { opacity: 1 },
  },
};

export function SlideshowPlayer({
  images,
  audioUrl,
  transitionType,
  transitionDuration,
  onClose,
}: SlideshowPlayerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const requestFullscreen = async () => {
      if (fullscreenRef.current) {
        try {
          await fullscreenRef.current.requestFullscreen();
        } catch (err) {
          console.error('Error entering fullscreen:', err);
        }
      }
    };

    requestFullscreen();

    if (audioUrl && audioRef.current) {
      audioRef.current.play().catch(err => console.error('Audio play error:', err));

      // Stop slideshow when audio ends
      const handleAudioEnd = () => {
        setIsPlaying(false);
        onClose();
      };

      audioRef.current.addEventListener('ended', handleAudioEnd);

      return () => {
        if (audioRef.current) {
          audioRef.current.removeEventListener('ended', handleAudioEnd);
        }
      };
    }

    return () => {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [audioUrl, onClose]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        onClose();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isPlaying) return;

    const currentImage = images[currentIndex];
    const duration = currentImage.animation?.duration || 20;
    const totalDuration = (duration + transitionDuration) * 1000;

    const timer = setTimeout(() => {
      // Loop back to start when reaching the end
      setCurrentIndex(prev => (prev + 1) % images.length);
    }, totalDuration);

    return () => clearTimeout(timer);
  }, [currentIndex, images, isPlaying, transitionDuration]);

  const currentImage = images[currentIndex];
  const variant = transitionVariants[transitionType];

  if (!currentImage) return null;

  return (
    <>
      {audioUrl && (
        <audio ref={audioRef} src={audioUrl} loop={false} />
      )}
      <Box
        ref={fullscreenRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: '#000',
          zIndex: 10000,
          cursor: 'pointer',
          overflow: 'hidden',
        }}
        onClick={onClose}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={currentImage.id}
            initial={{
              scale: currentImage.animation?.zoomStart || 1,
              x: `${-(currentImage.animation?.panXStart || 0)}%`,
              y: `${-(currentImage.animation?.panYStart || 0)}%`,
              rotate: currentImage.animation?.rotationStart || 0,
              ...variant.initial,
            }}
            animate={{
              scale: currentImage.animation?.zoomEnd || 1,
              x: `${-(currentImage.animation?.panXEnd || 0)}%`,
              y: `${-(currentImage.animation?.panYEnd || 0)}%`,
              rotate: currentImage.animation?.rotationEnd || 0,
              ...variant.animate,
            }}
            exit={variant.exit}
            transition={{
              scale: {
                duration: currentImage.animation?.duration || 20,
                ease: 'easeOut',
              },
              x: {
                duration: currentImage.animation?.duration || 20,
                ease: 'easeOut',
              },
              y: {
                duration: currentImage.animation?.duration || 20,
                ease: 'easeOut',
              },
              rotate: {
                duration: currentImage.animation?.duration || 20,
                ease: 'easeOut',
              },
              opacity: {
                duration: transitionDuration,
                ease: 'easeInOut',
              },
            }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: `url(${currentImage.url})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </AnimatePresence>
      </Box>
    </>
  );
}
