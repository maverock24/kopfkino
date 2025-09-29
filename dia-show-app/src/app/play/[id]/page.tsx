'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, ActionIcon, Group, Progress, Text, Overlay } from '@mantine/core';
import { IconPlayerPlay, IconPlayerPause, IconArrowLeft, IconPlayerSkipForward, IconPlayerSkipBack } from '@tabler/icons-react';
import { getSlideshow } from '@/utils/storage';
import { SlideshowData } from '@/types/slideshow';

export default function PlaySlideshow() {
  const params = useParams();
  const router = useRouter();
  const [slideshow, setSlideshow] = useState<SlideshowData | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const audioRef = useRef<HTMLAudioElement>(null);
  const intervalRef = useRef<NodeJS.Timeout>();
  const hideControlsTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (params.id) {
      const data = getSlideshow(params.id as string);
      if (data) {
        setSlideshow(data);
      } else {
        router.push('/');
      }
    }
  }, [params.id, router]);

  useEffect(() => {
    if (slideshow && isPlaying) {
      const imageDuration = 5000; // 5 seconds per image
      const startTime = Date.now();

      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const imageProgress = (elapsed % imageDuration) / imageDuration;
        const totalProgress = (currentImageIndex + imageProgress) / slideshow.images.length;

        setProgress(totalProgress * 100);

        if (elapsed >= imageDuration) {
          if (currentImageIndex < slideshow.images.length - 1) {
            setCurrentImageIndex(prev => prev + 1);
          } else {
            setIsPlaying(false);
            setCurrentImageIndex(0);
            setProgress(0);
            if (audioRef.current) {
              audioRef.current.pause();
              audioRef.current.currentTime = 0;
            }
          }
        }
      }, 100);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [slideshow, isPlaying, currentImageIndex]);

  useEffect(() => {
    if (showControls) {
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
      hideControlsTimeoutRef.current = setTimeout(() => {
        if (isPlaying) {
          setShowControls(false);
        }
      }, 3000);
    }

    return () => {
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
    };
  }, [showControls, isPlaying]);

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);

    if (audioRef.current) {
      if (!isPlaying) {
        audioRef.current.play();
      } else {
        audioRef.current.pause();
      }
    }
  };

  const handleNext = () => {
    if (slideshow && currentImageIndex < slideshow.images.length - 1) {
      setCurrentImageIndex(prev => prev + 1);
      setProgress(((currentImageIndex + 1) / slideshow.images.length) * 100);
    }
  };

  const handlePrevious = () => {
    if (currentImageIndex > 0) {
      setCurrentImageIndex(prev => prev - 1);
      setProgress(((currentImageIndex - 1) / slideshow.images.length) * 100);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
  };

  const getRandomAnimation = () => {
    const animations = [
      {
        scale: [1, 1.3, 1.1],
        x: [0, -50, 20],
        y: [0, 30, -10],
      },
      {
        scale: [1, 1.2, 1.4],
        x: [0, 40, -20],
        y: [0, -20, 10],
      },
      {
        scale: [1, 1.5, 1.2],
        x: [0, 0, 0],
        y: [0, 0, 0],
      },
      {
        scale: [1, 1.3, 1.6],
        x: [0, 30, -30],
        y: [0, -30, 20],
      },
    ];
    return animations[Math.floor(Math.random() * animations.length)];
  };

  if (!slideshow) {
    return <div>Loading...</div>;
  }

  const currentImage = slideshow.images[currentImageIndex];

  return (
    <Box
      style={{
        height: '100vh',
        width: '100vw',
        background: '#000',
        position: 'relative',
        overflow: 'hidden',
        cursor: showControls ? 'default' : 'none',
      }}
      onMouseMove={handleMouseMove}
    >
      {/* Audio element */}
      {slideshow.audioUrl && (
        <audio ref={audioRef} src={slideshow.audioUrl} loop />
      )}

      {/* Image display with animations */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentImageIndex}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1 }}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
          }}
        >
          <motion.div
            animate={getRandomAnimation()}
            transition={{
              duration: 5,
              ease: 'easeInOut',
            }}
            style={{
              width: '120%',
              height: '120%',
              position: 'absolute',
              top: '-10%',
              left: '-10%',
              backgroundImage: `url(${currentImage.url})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Controls overlay */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Overlay opacity={0.3} />

            {/* Top controls */}
            <Box
              style={{
                position: 'absolute',
                top: 20,
                left: 20,
                right: 20,
                zIndex: 1000,
              }}
            >
              <Group justify="space-between">
                <ActionIcon
                  size="lg"
                  variant="filled"
                  color="dark"
                  onClick={() => router.push('/')}
                >
                  <IconArrowLeft size={20} />
                </ActionIcon>

                <Text c="white" fw={500}>
                  {slideshow.name}
                </Text>

                <Box style={{ width: 40 }} />
              </Group>

              <Progress
                value={progress}
                size="sm"
                mt="md"
                style={{ background: 'rgba(255, 255, 255, 0.2)' }}
              />
            </Box>

            {/* Center controls */}
            <Box
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 1000,
              }}
            >
              <Group gap="xl">
                <ActionIcon
                  size="xl"
                  variant="filled"
                  color="dark"
                  onClick={handlePrevious}
                  disabled={currentImageIndex === 0}
                >
                  <IconPlayerSkipBack size={24} />
                </ActionIcon>

                <ActionIcon
                  size="xl"
                  variant="filled"
                  color="dark"
                  onClick={handlePlayPause}
                >
                  {isPlaying ? (
                    <IconPlayerPause size={24} />
                  ) : (
                    <IconPlayerPlay size={24} />
                  )}
                </ActionIcon>

                <ActionIcon
                  size="xl"
                  variant="filled"
                  color="dark"
                  onClick={handleNext}
                  disabled={currentImageIndex === slideshow.images.length - 1}
                >
                  <IconPlayerSkipForward size={24} />
                </ActionIcon>
              </Group>
            </Box>

            {/* Bottom info */}
            <Box
              style={{
                position: 'absolute',
                bottom: 20,
                left: 20,
                right: 20,
                zIndex: 1000,
              }}
            >
              <Text c="white" size="sm" ta="center">
                {currentImageIndex + 1} of {slideshow.images.length}
              </Text>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </Box>
  );
}