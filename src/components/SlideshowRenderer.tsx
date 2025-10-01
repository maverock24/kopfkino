"use client";

import { SlideshowData, TransitionType } from "@/types/slideshow";
import {
  Box,
  Button,
  Group,
  Modal,
  Progress,
  Stack,
  Text,
} from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface SlideshowRendererProps {
  slideshow: SlideshowData;
  onClose: () => void;
}

const transitionVariants = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  },
  slide: {
    initial: { x: "100%", opacity: 0 },
    animate: { x: 0, opacity: 1 },
    exit: { x: "-100%", opacity: 0 },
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

export function SlideshowRenderer({
  slideshow,
  onClose,
}: SlideshowRendererProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<
    "preparing" | "recording" | "processing" | "complete" | "error"
  >("preparing");
  const [errorMessage, setErrorMessage] = useState("");
  const [shouldFadeOut, setShouldFadeOut] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const startTimeRef = useRef<number>(0);
  const audioDurationRef = useRef<number>(0);

  const transitionType: TransitionType = slideshow.transitionType || "fade";
  const transitionDuration = slideshow.transitionDuration || 1;

  useEffect(() => {
    if (status === "preparing") {
      startRecording();
    }
  }, [status]);

  const startRecording = async () => {
    try {
      setStatus("recording");
      setIsRecording(true);

      // Create off-screen canvas
      const canvas = document.createElement('canvas');
      canvas.width = 1920;
      canvas.height = 1080;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Failed to get canvas context');

      // Load all images
      const loadedImages = await Promise.all(
        slideshow.images.map(img => {
          return new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new window.Image();
            image.crossOrigin = 'anonymous';
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = img.url;
          });
        })
      );

      // Get audio duration if available
      let totalDuration = slideshow.images.length * 20 * 1000; // Default
      if (slideshow.audioUrl && audioRef.current) {
        await new Promise((resolve) => {
          if (audioRef.current) {
            audioRef.current.onloadedmetadata = () => {
              if (audioRef.current) {
                audioDurationRef.current = audioRef.current.duration * 1000;
                totalDuration = audioDurationRef.current;
              }
              resolve(true);
            };
          }
        });
      }

      // Setup canvas stream
      const canvasStream = canvas.captureStream(30); // 30 fps

      // Get audio stream if available
      let combinedStream = canvasStream;
      if (slideshow.audioUrl && audioRef.current) {
        const audioContext = new AudioContext();
        const source = audioContext.createMediaElementSource(audioRef.current);
        const destination = audioContext.createMediaStreamDestination();
        source.connect(destination);
        source.connect(audioContext.destination);

        const audioTrack = destination.stream.getAudioTracks()[0];
        if (audioTrack) {
          combinedStream.addTrack(audioTrack);
        }

        await audioRef.current.play();
      }

      // Setup MediaRecorder
      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: "video/webm;codecs=vp9",
        videoBitsPerSecond: 8000000,
      });

      mediaRecorderRef.current = mediaRecorder;
      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        handleRecordingComplete();
      };

      mediaRecorder.start(100);

      // Start rendering loop
      const fps = 30;
      const frameDuration = 1000 / fps;
      startTimeRef.current = Date.now();
      let lastFrameTime = startTimeRef.current;
      let animationFrame: number;

      const renderLoop = () => {
        const now = Date.now();
        const elapsed = now - startTimeRef.current;

        // Update progress
        const progressPercent = (elapsed / totalDuration) * 100;
        setProgress(Math.min(progressPercent, 100));

        // Calculate current slide and animation progress
        let accumulatedTime = 0;
        let currentSlideIndex = 0;
        let slideProgress = 0;

        for (let i = 0; i < slideshow.images.length; i++) {
          const slideDuration = (slideshow.images[i].animation?.duration || 20) * 1000 + transitionDuration * 1000;
          if (elapsed < accumulatedTime + slideDuration) {
            currentSlideIndex = i;
            slideProgress = (elapsed - accumulatedTime) / slideDuration;
            break;
          }
          accumulatedTime += slideDuration;

          // Loop back if we've gone through all slides
          if (i === slideshow.images.length - 1 && elapsed >= accumulatedTime) {
            currentSlideIndex = 0;
            slideProgress = 0;
          }
        }

        setCurrentIndex(currentSlideIndex);

        const currentSlide = slideshow.images[currentSlideIndex];
        const img = loadedImages[currentSlideIndex];

        // Clear canvas
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Calculate animation values
        const animation = currentSlide.animation || {
          zoomStart: 1,
          zoomEnd: 1,
          panXStart: 0,
          panYStart: 0,
          panXEnd: 0,
          panYEnd: 0,
          rotationStart: 0,
          rotationEnd: 0,
          duration: 20,
        };

        // Ease out function
        const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
        const t = easeOut(Math.min(slideProgress, 1));

        const scale = animation.zoomStart + (animation.zoomEnd - animation.zoomStart) * t;
        const panX = animation.panXStart + (animation.panXEnd - animation.panXStart) * t;
        const panY = animation.panYStart + (animation.panYEnd - animation.panYStart) * t;
        const rotation = (animation.rotationStart || 0) + ((animation.rotationEnd || 0) - (animation.rotationStart || 0)) * t;

        // Apply fade out if needed
        let opacity = 1;
        if (shouldFadeOut) {
          const fadeProgress = Math.min((now - (startTimeRef.current + totalDuration - 1000)) / 1000, 1);
          opacity = 1 - fadeProgress;
        }

        // Calculate dimensions with rotation compensation
        const imgAspect = img.width / img.height;
        const canvasAspect = canvas.width / canvas.height;

        // Calculate additional scale needed for rotation to avoid showing edges
        const rotationRad = (Math.abs(rotation) * Math.PI) / 180;
        const rotationScale = Math.cos(rotationRad) + Math.sin(rotationRad);
        const effectiveScale = scale * rotationScale;

        let drawWidth, drawHeight, offsetX, offsetY;

        if (imgAspect > canvasAspect) {
          drawHeight = canvas.height * effectiveScale;
          drawWidth = drawHeight * imgAspect;
        } else {
          drawWidth = canvas.width * effectiveScale;
          drawHeight = drawWidth / imgAspect;
        }

        offsetX = (canvas.width - drawWidth) / 2 - (panX / 100) * canvas.width * effectiveScale;
        offsetY = (canvas.height - drawHeight) / 2 - (panY / 100) * canvas.height * effectiveScale;

        // Draw image with rotation
        ctx.save();
        ctx.globalAlpha = opacity;

        // Translate to center, rotate, then draw
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotation * Math.PI) / 180);
        ctx.translate(-canvas.width / 2, -canvas.height / 2);

        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
        ctx.restore();

        // Check if we should stop
        if (elapsed >= totalDuration || shouldFadeOut && opacity <= 0) {
          cancelAnimationFrame(animationFrame);
          stopRecording();
          return;
        }

        // Continue loop
        lastFrameTime = now;
        animationFrame = requestAnimationFrame(renderLoop);
      };

      animationFrame = requestAnimationFrame(renderLoop);

    } catch (error) {
      console.error("Recording error:", error);
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to start recording"
      );
    }
  };

  const handleAudioEnd = () => {
    setShouldFadeOut(true);
    // Stop recording after fade-out
    setTimeout(() => {
      stopRecording();
    }, 1000); // 1 second for fade-out
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    setIsRecording(false);
    setStatus("processing");
  };

  const handleRecordingComplete = () => {
    try {
      const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slideshow.name}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 100);

      setStatus("complete");
      setProgress(100);
    } catch (error) {
      console.error("Download error:", error);
      setStatus("error");
      setErrorMessage("Failed to download video");
    }
  };

  const currentImage = slideshow.images[currentIndex];
  const variant = transitionVariants[transitionType];

  return (
    <Modal
      opened={true}
      onClose={onClose}
      title="Rendering Slideshow"
      size="lg"
      closeOnClickOutside={false}
      closeOnEscape={status === "complete" || status === "error"}
    >
      <Stack gap="md">
        {status === "preparing" && (
          <Stack gap="xs">
            <Text size="sm" fw={500}>
              Ready to render slideshow
            </Text>
            <Text size="xs" c="dimmed">
              The video will be rendered off-screen and automatically download when complete.
              This may take a few moments depending on the slideshow length.
            </Text>
          </Stack>
        )}

        {status === "recording" && (
          <Text size="sm" fw={500}>
            Rendering in progress... The video will complete automatically when the
            music ends.
          </Text>
        )}

        {status === "processing" && (
          <Text size="sm" fw={500}>
            Processing video...
          </Text>
        )}

        {status === "complete" && (
          <Text size="sm" fw={500} c="green">
            Video rendered successfully! Your download should start
            automatically.
          </Text>
        )}

        {status === "error" && (
          <Stack gap="xs">
            <Text size="sm" fw={500} c="red">
              Error occurred during rendering
            </Text>
            <Text size="sm" c="red">
              {errorMessage}
            </Text>
          </Stack>
        )}

        <Progress
          value={progress}
          size="lg"
          animated={status === "recording"}
        />

        <Text size="xs" c="dimmed">
          {Math.round(progress)}% complete
        </Text>

        {/* Hidden audio */}
        {slideshow.audioUrl && (
          <audio ref={audioRef} src={slideshow.audioUrl} />
        )}

        {/* Preview */}
        <Box
          ref={containerRef}
          style={{
            position: "relative",
            width: "100%",
            paddingTop: "56.25%",
            backgroundColor: "#000",
            borderRadius: 8,
            overflow: "hidden",
          }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={currentImage.id}
              initial={{
                scale: currentImage.animation?.zoomStart || 1,
                x: `${-(currentImage.animation?.panXStart || 0)}%`,
                y: `${-(currentImage.animation?.panYStart || 0)}%`,
                ...variant.initial,
              }}
              animate={{
                scale: currentImage.animation?.zoomEnd || 1,
                x: `${-(currentImage.animation?.panXEnd || 0)}%`,
                y: `${-(currentImage.animation?.panYEnd || 0)}%`,
                ...(shouldFadeOut ? { opacity: 0 } : variant.animate),
              }}
              exit={variant.exit}
              transition={{
                scale: {
                  duration: currentImage.animation?.duration || 20,
                  ease: "easeOut",
                },
                x: {
                  duration: currentImage.animation?.duration || 20,
                  ease: "easeOut",
                },
                y: {
                  duration: currentImage.animation?.duration || 20,
                  ease: "easeOut",
                },
                opacity: {
                  duration: shouldFadeOut ? 1 : transitionDuration,
                  ease: "easeInOut",
                },
              }}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                backgroundImage: `url(${currentImage.url})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }}
            />
          </AnimatePresence>
        </Box>

        <Group justify="flex-end">
          {(status === "complete" || status === "error") && (
            <Button
              onClick={onClose}
              leftSection={
                status === "complete" ? (
                  <IconCheck size={16} />
                ) : (
                  <IconX size={16} />
                )
              }
            >
              Close
            </Button>
          )}
          {status === "recording" && (
            <Button onClick={stopRecording} color="red">
              Stop Rendering
            </Button>
          )}
        </Group>
      </Stack>
    </Modal>
  );
}
