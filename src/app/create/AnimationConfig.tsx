import { Box, Button, Grid, Group, Modal, Slider, Stack, Text, TextInput } from '@mantine/core';
import { SlideImage } from '@/types/slideshow';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import { IconArrowsDiagonal } from '@tabler/icons-react';

interface AnimationConfigProps {
  selectedImage: SlideImage;
  onClose: () => void;
  updateImageAnimation: (id: string, newAnimation: Partial<SlideImage['animation']>) => void;
}

export function AnimationConfig({ selectedImage, onClose, updateImageAnimation }: AnimationConfigProps) {
  const [animationPreview, setAnimationPreview] = useState(false);
  const [pointToSet, setPointToSet] = useState<'start' | 'end' | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number } | null>(null);
  const [animationKey, setAnimationKey] = useState(0);
  const [durationInput, setDurationInput] = useState(selectedImage.animation?.duration.toString() || '20');
  const previewRef = useRef<HTMLDivElement>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);

  const constrainPan = (pan: number, zoom: number, rotation: number = 0): number => {
    // Calculate additional scale needed for rotation to avoid showing edges
    const rotationRad = (Math.abs(rotation) * Math.PI) / 180;
    const rotationScale = Math.cos(rotationRad) + Math.sin(rotationRad);
    const effectiveZoom = zoom * rotationScale;

    const maxPan = (effectiveZoom - 1) * 50;
    return Math.max(-maxPan, Math.min(maxPan, pan));
  };

  const handleTestAnimation = async () => {
    setAnimationKey(prev => prev + 1);
    setAnimationPreview(true);

    // Request fullscreen after state update
    setTimeout(async () => {
      if (fullscreenRef.current) {
        try {
          await fullscreenRef.current.requestFullscreen();
        } catch (err) {
          console.error('Error entering fullscreen:', err);
        }
      }
    }, 100);
  };

  const handleCloseAnimation = () => {
    setAnimationPreview(false);
    if (document.fullscreenElement) {
      document.exitFullscreen();
    }
  };

  const handleAnimationUpdate = (id: string, newAnimation: Partial<SlideImage['animation']>) => {
    if (!selectedImage.animation) return;

    const updatedAnimation = { ...selectedImage.animation, ...newAnimation };

    // Use the minimum zoom level and maximum rotation for constraining pan to ensure no edges are visible throughout animation
    const minZoom = Math.min(updatedAnimation.zoomStart, updatedAnimation.zoomEnd);
    const maxRotation = Math.max(
      Math.abs(updatedAnimation.rotationStart || 0),
      Math.abs(updatedAnimation.rotationEnd || 0)
    );

    // Constrain all pan values based on minimum zoom level and maximum rotation
    updatedAnimation.panXStart = constrainPan(updatedAnimation.panXStart, minZoom, maxRotation);
    updatedAnimation.panYStart = constrainPan(updatedAnimation.panYStart, minZoom, maxRotation);
    updatedAnimation.panXEnd = constrainPan(updatedAnimation.panXEnd, minZoom, maxRotation);
    updatedAnimation.panYEnd = constrainPan(updatedAnimation.panYEnd, minZoom, maxRotation);

    updateImageAnimation(id, updatedAnimation);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && animationPreview) {
        setAnimationPreview(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [animationPreview]);

  useEffect(() => {
    if (selectedImage.animation) {
      setDurationInput(selectedImage.animation.duration.toString());
    }
  }, [selectedImage.id]);


  if (!selectedImage.animation) {
    return null;
  }

  return (
    <Modal opened={!!selectedImage} onClose={onClose} title="Configure Animation" size="95%">
      <Grid>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Stack>
            <Box>
              <Text>Zoom Start: {selectedImage.animation.zoomStart.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.zoomStart}
                onChange={value => handleAnimationUpdate(selectedImage.id, { zoomStart: value })}
                min={1}
                max={3}
                step={0.05}
              />
            </Box>
            <Box>
              <Text>Zoom End: {selectedImage.animation.zoomEnd.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.zoomEnd}
                onChange={value => handleAnimationUpdate(selectedImage.id, { zoomEnd: value })}
                min={1}
                max={3}
                step={0.05}
              />
            </Box>
            <Box>
              <Text>Pan X Start: {selectedImage.animation.panXStart.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.panXStart}
                onChange={value => handleAnimationUpdate(selectedImage.id, { panXStart: value })}
                min={-100}
                max={100}
                step={1}
              />
            </Box>
            <Box>
              <Text>Pan Y Start: {selectedImage.animation.panYStart.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.panYStart}
                onChange={value => handleAnimationUpdate(selectedImage.id, { panYStart: value })}
                min={-100}
                max={100}
                step={1}
              />
            </Box>
            <Box>
              <Text>Pan X End: {selectedImage.animation.panXEnd.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.panXEnd}
                onChange={value => handleAnimationUpdate(selectedImage.id, { panXEnd: value })}
                min={-100}
                max={100}
                step={1}
              />
            </Box>
            <Box>
              <Text>Pan Y End: {selectedImage.animation.panYEnd.toFixed(2)}</Text>
              <Slider
                value={selectedImage.animation.panYEnd}
                onChange={value => handleAnimationUpdate(selectedImage.id, { panYEnd: value })}
                min={-100}
                max={100}
                step={1}
              />
            </Box>
            <Box>
              <Text>Rotation Start: {(selectedImage.animation.rotationStart || 0).toFixed(1)}°</Text>
              <Slider
                value={selectedImage.animation.rotationStart || 0}
                onChange={value => handleAnimationUpdate(selectedImage.id, { rotationStart: value })}
                min={-15}
                max={15}
                step={0.5}
              />
            </Box>
            <Box>
              <Text>Rotation End: {(selectedImage.animation.rotationEnd || 0).toFixed(1)}°</Text>
              <Slider
                value={selectedImage.animation.rotationEnd || 0}
                onChange={value => handleAnimationUpdate(selectedImage.id, { rotationEnd: value })}
                min={-15}
                max={15}
                step={0.5}
              />
            </Box>
            <TextInput
              label="Duration (seconds)"
              type="number"
              value={durationInput}
              onChange={e => {
                const value = e.currentTarget.value;
                setDurationInput(value);
                const numValue = parseFloat(value);
                if (!isNaN(numValue) && numValue > 0) {
                  handleAnimationUpdate(selectedImage.id, {
                    duration: numValue,
                  });
                }
              }}
              onBlur={() => {
                const numValue = parseFloat(durationInput);
                if (isNaN(numValue) || numValue <= 0) {
                  setDurationInput('20');
                  handleAnimationUpdate(selectedImage.id, { duration: 20 });
                }
              }}
              min={1}
              step={0.5}
            />
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Box
            ref={previewRef}
            style={{ position: 'relative', width: '100%', paddingTop: '56.25%', cursor: pointToSet ? 'crosshair' : 'default', backgroundColor: '#000', minHeight: '500px' }}
            onClick={(e) => {
              if (!pointToSet || !selectedImage.animation) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100 - 50;
              const y = ((e.clientY - rect.top) / rect.height) * 100 - 50;

              if (pointToSet === 'start') {
                handleAnimationUpdate(selectedImage.id, { panXStart: x, panYStart: y });
              } else {
                handleAnimationUpdate(selectedImage.id, { panXEnd: x, panYEnd: y });
              }
              setPointToSet(null);
            }}
          >
            <Image
              src={selectedImage.url}
              alt="Preview"
              layout="fill"
              objectFit="cover"
              onLoad={(e) => {
                const target = e.target as HTMLImageElement;
                setImageDimensions({ width: target.naturalWidth, height: target.naturalHeight });
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `calc(${-selectedImage.animation.panXStart}% + 50%)`,
                top: `calc(${-selectedImage.animation.panYStart}% + 50%)`,
                width: '20px',
                height: '20px',
                border: '3px solid red',
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 10,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `calc(${-selectedImage.animation.panXEnd}% + 50%)`,
                top: `calc(${-selectedImage.animation.panYEnd}% + 50%)`,
                width: '20px',
                height: '20px',
                border: '3px solid blue',
                borderRadius: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 10,
              }}
            />
          </Box>
          <Group mt="md">
            <Button onClick={() => setPointToSet('start')} variant={pointToSet === 'start' ? 'filled' : 'outline'} fullWidth>
              Set Start Point
            </Button>
            <Button onClick={() => setPointToSet('end')} variant={pointToSet === 'end' ? 'filled' : 'outline'} fullWidth>
              Set End Point
            </Button>
          </Group>
          <Button
            mt="md"
            onClick={handleTestAnimation}
            fullWidth
            leftSection={<IconArrowsDiagonal size={16} />}
          >
            Test Animation
          </Button>
        </Grid.Col>
      </Grid>

      {animationPreview && (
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
          }}
          onClick={handleCloseAnimation}
        >
          <motion.div
            key={animationKey}
            initial={{
              scale: selectedImage.animation.zoomStart,
              x: `${-selectedImage.animation.panXStart}%`,
              y: `${-selectedImage.animation.panYStart}%`,
              rotate: selectedImage.animation.rotationStart || 0,
            }}
            animate={{
              scale: selectedImage.animation.zoomEnd,
              x: `${-selectedImage.animation.panXEnd}%`,
              y: `${-selectedImage.animation.panYEnd}%`,
              rotate: selectedImage.animation.rotationEnd || 0,
            }}
            transition={{
              duration: selectedImage.animation.duration,
              ease: 'easeOut',
            }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              backgroundImage: `url(${selectedImage.url})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
        </Box>
      )}
    </Modal>
  );
}
