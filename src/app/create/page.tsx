"use client";

import { SlideImage, SlideshowData, TransitionType } from "@/types/slideshow";
import { saveSlideshow } from "@/utils/storage";
import {
  DragDropContext,
  Draggable,
  Droppable,
  DropResult,
} from "@hello-pangea/dnd";
import {
  ActionIcon,
  Box,
  Button,
  Card,
  Container,
  FileInput,
  Grid,
  Group,
  NumberInput,
  Paper,
  rem,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { Dropzone, FileWithPath, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { notifications } from "@mantine/notifications";
import {
  IconArrowLeft,
  IconEye,
  IconGripVertical,
  IconMusic,
  IconPhoto,
  IconPlayerPlay,
  IconTrash,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AnimationConfig } from "./AnimationConfig";
import { SlideshowPlayer } from "./SlideshowPlayer";

export default function CreateSlideshow() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [images, setImages] = useState<SlideImage[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [transitionType, setTransitionType] = useState<TransitionType>("fade");
  const [transitionDuration, setTransitionDuration] = useState(1);
  const [showPlayer, setShowPlayer] = useState(false);

  const [selectedImage, setSelectedImage] = useState<SlideImage | null>(null);

  const getRandomAnimation = (index: number) => {
    const patterns = [
      // Zoom in from top-left to bottom-right
      {
        zoomStart: 1.2 + Math.random() * 0.3,
        zoomEnd: 1.1,
        panXStart: -(3 + Math.random() * 4),
        panYStart: 3 + Math.random() * 4,
        panXEnd: 3 + Math.random() * 4,
        panYEnd: -(3 + Math.random() * 4),
        rotationStart: -2 + Math.random() * 4,
        rotationEnd: -1 + Math.random() * 2,
      },
      // Zoom out from bottom-right to top-left
      {
        zoomStart: 1.0,
        zoomEnd: 1.5 + Math.random() * 0.3,
        panXStart: 3 + Math.random() * 4,
        panYStart: -(3 + Math.random() * 4),
        panXEnd: -(3 + Math.random() * 4),
        panYEnd: 3 + Math.random() * 4,
        rotationStart: 1 + Math.random() * 2,
        rotationEnd: -1 + Math.random() * 2,
      },
      // Zoom in from top-right to bottom-left
      {
        zoomStart: 1.3 + Math.random() * 0.3,
        zoomEnd: 1.1,
        panXStart: 3 + Math.random() * 4,
        panYStart: 3 + Math.random() * 4,
        panXEnd: -(3 + Math.random() * 4),
        panYEnd: -(3 + Math.random() * 4),
        rotationStart: -1 + Math.random() * 2,
        rotationEnd: 1 + Math.random() * 2,
      },
      // Zoom out from bottom-left to top-right
      {
        zoomStart: 1.1,
        zoomEnd: 1.5 + Math.random() * 0.3,
        panXStart: -(3 + Math.random() * 4),
        panYStart: -(3 + Math.random() * 4),
        panXEnd: 3 + Math.random() * 4,
        panYEnd: 3 + Math.random() * 4,
        rotationStart: -2 + Math.random() * 4,
        rotationEnd: 0,
      },
      // Zoom in center to edge
      {
        zoomStart: 1.4 + Math.random() * 0.3,
        zoomEnd: 1.1,
        panXStart: -(2 + Math.random() * 2),
        panYStart: -(2 + Math.random() * 2),
        panXEnd: 4 + Math.random() * 3,
        panYEnd: 4 + Math.random() * 3,
        rotationStart: 0,
        rotationEnd: -2 + Math.random() * 4,
      },
      // Zoom out edge to center
      {
        zoomStart: 1.2,
        zoomEnd: 1.6 + Math.random() * 0.3,
        panXStart: 4 + Math.random() * 3,
        panYStart: 4 + Math.random() * 3,
        panXEnd: -(2 + Math.random() * 2),
        panYEnd: -(2 + Math.random() * 2),
        rotationStart: 2 + Math.random() * 2,
        rotationEnd: 0,
      },
    ];

    return patterns[index % patterns.length];
  };

  const handleImageDrop = (files: FileWithPath[]) => {
    const newImages: SlideImage[] = files.map((file, index) => {
      const absoluteIndex = images.length + index;
      const animationPattern = getRandomAnimation(absoluteIndex);

      return {
        id: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
        order: absoluteIndex,
        animation: {
          ...animationPattern,
          duration: 20,
        },
      };
    });

    setImages((prev) => [...prev, ...newImages]);
  };

  const handleRemoveImage = (id: string) => {
    setImages((prev) => {
      const filtered = prev.filter((img) => img.id !== id);
      return filtered.map((img, index) => ({ ...img, order: index }));
    });
  };

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(images);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    const reorderedImages = items.map((item, index) => ({
      ...item,
      order: index,
    }));

    setImages(reorderedImages);
  };

  const updateImageAnimation = (
    id: string,
    newAnimation: Partial<SlideImage["animation"]>
  ) => {
    setImages((prev) =>
      prev.map((img) => {
        if (img.id === id) {
          const currentAnimation = img.animation || {
            ...getRandomAnimation(img.order),
            duration: 20,
            rotationStart: 0,
            rotationEnd: 0,
          };
          const updatedAnimation = { ...currentAnimation, ...newAnimation };
          const updatedImage = { ...img, animation: updatedAnimation };

          if (selectedImage?.id === id) {
            setSelectedImage(updatedImage);
          }

          return updatedImage;
        }
        return img;
      })
    );
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notifications.show({
        title: "Error",
        message: "Please enter a slideshow name",
        color: "red",
      });
      return;
    }

    if (images.length === 0) {
      notifications.show({
        title: "Error",
        message: "Please add at least one image",
        color: "red",
      });
      return;
    }

    // Check if localStorage is available
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
    } catch (e) {
      notifications.show({
        title: "Error",
        message: "Browser storage is not available. Please check your privacy settings or disable private browsing mode.",
        color: "red",
        autoClose: 10000,
      });
      return;
    }

    setIsLoading(true);

    try {
      // Convert all image files to base64
      const imagePromises = images.map(async (img) => {
        const base64Url = await convertFileToBase64(img.file);
        return {
          id: img.id,
          url: base64Url,
          order: img.order,
          animation: img.animation,
        };
      });

      const convertedImages = await Promise.all(imagePromises);

      // Convert audio file to base64 if exists
      let audioBase64: string | undefined;
      if (audioFile) {
        audioBase64 = await convertFileToBase64(audioFile);
      }

      const slideshowData: SlideshowData = {
        id: crypto.randomUUID(),
        name: name.trim(),
        images: convertedImages,
        audioUrl: audioBase64,
        duration: images.length * 5,
        transitionType,
        transitionDuration,
        createdAt: new Date().toISOString(),
      };

      // Estimate data size
      const dataSize = JSON.stringify(slideshowData).length;
      const dataSizeMB = (dataSize / (1024 * 1024)).toFixed(2);

      // Warn if data is large (will use IndexedDB automatically)
      if (dataSize > 5 * 1024 * 1024) {
        notifications.show({
          title: "Info",
          message: `Slideshow is large (${dataSizeMB}MB). Using enhanced storage for better performance.`,
          color: "blue",
          autoClose: 5000,
        });
      }

      await saveSlideshow(slideshowData);

      notifications.show({
        title: "Success",
        message: "Slideshow created successfully!",
        color: "green",
      });

      router.push("/");
    } catch (error) {
      console.error("Save error:", error);

      let errorMessage = "Failed to create slideshow";

      if (error instanceof Error) {
        if (error.message.includes("quota") || error.message.includes("QuotaExceededError")) {
          errorMessage = "Storage quota exceeded. Please use fewer or smaller images.";
        } else if (error.message.includes("permissions")) {
          errorMessage = "Storage permission denied. Please check your browser settings.";
        } else {
          errorMessage = error.message;
        }
      }

      notifications.show({
        title: "Error",
        message: errorMessage,
        color: "red",
        autoClose: 10000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container size="xl" py="xl">
      <Group mb="xl">
        <ActionIcon variant="light" onClick={() => router.push("/")} size="lg">
          <IconArrowLeft size={20} />
        </ActionIcon>
        <Title order={1}>Create New Slideshow</Title>
      </Group>

      <Grid>
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Paper p="md" withBorder>
            <Stack>
              <TextInput
                label="Slideshow Name"
                placeholder="Enter slideshow name"
                value={name}
                onChange={(e) => setName(e.currentTarget.value)}
                required
              />

              <Box>
                <Text size="sm" fw={500} mb="xs">
                  Background Music (Optional)
                </Text>
                <FileInput
                  placeholder="Select MP3 file"
                  accept="audio/*"
                  leftSection={<IconMusic size={16} />}
                  value={audioFile}
                  onChange={setAudioFile}
                  clearable
                />
              </Box>

              <Select
                label="Transition Effect"
                description="How images transition between each other"
                value={transitionType}
                onChange={(value) => setTransitionType(value as TransitionType)}
                data={[
                  { value: "fade", label: "Fade" },
                  { value: "slide", label: "Slide" },
                  { value: "zoom", label: "Zoom" },
                  { value: "none", label: "None" },
                ]}
              />

              <NumberInput
                label="Transition Duration (seconds)"
                description="How long the transition takes"
                value={transitionDuration}
                onChange={(value) => setTransitionDuration(Number(value))}
                min={0.5}
                max={5}
                step={0.5}
              />

              <Button
                onClick={() => setShowPlayer(true)}
                disabled={images.length === 0}
                fullWidth
                size="md"
                variant="light"
                leftSection={<IconEye size={16} />}
              >
                Test Slideshow
              </Button>

              <Button
                onClick={handleSave}
                loading={isLoading}
                disabled={!name.trim() || images.length === 0}
                fullWidth
                size="md"
              >
                Create Slideshow
              </Button>
            </Stack>
          </Paper>
        </Grid.Col>

        <Grid.Col span={{ base: 12, md: 8 }}>
          <Paper p="md" withBorder>
            <Text size="sm" fw={500} mb="md">
              Add Images
            </Text>

            <Dropzone onDrop={handleImageDrop} accept={IMAGE_MIME_TYPE} mb="md">
              <Group
                justify="center"
                gap="xl"
                mih={220}
                style={{ pointerEvents: "none" }}
              >
                <Dropzone.Accept>
                  <IconUpload
                    style={{
                      width: rem(52),
                      height: rem(52),
                      color: "var(--mantine-color-blue-6)",
                    }}
                    stroke={1.5}
                  />
                </Dropzone.Accept>
                <Dropzone.Reject>
                  <IconX
                    style={{
                      width: rem(52),
                      height: rem(52),
                      color: "var(--mantine-color-red-6)",
                    }}
                    stroke={1.5}
                  />
                </Dropzone.Reject>
                <Dropzone.Idle>
                  <IconPhoto
                    style={{
                      width: rem(52),
                      height: rem(52),
                      color: "var(--mantine-color-dimmed)",
                    }}
                    stroke={1.5}
                  />
                </Dropzone.Idle>

                <div>
                  <Text size="xl" inline>
                    Drag images here or click to select files
                  </Text>
                  <Text size="sm" c="dimmed" inline mt={7}>
                    Attach as many images as you like, each image should not
                    exceed 5mb
                  </Text>
                </div>
              </Group>
            </Dropzone>

            {images.length > 0 && (
              <Box>
                <Text size="sm" fw={500} mb="md">
                  Images ({images.length}) - Drag to reorder
                </Text>

                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="images">
                    {(provided) => (
                      <div {...provided.droppableProps} ref={provided.innerRef}>
                        <Stack gap="md">
                          {images.map((image, index) => (
                            <Draggable
                              key={image.id}
                              draggableId={image.id}
                              index={index}
                            >
                              {(provided, snapshot) => (
                                <Card
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  shadow="sm"
                                  padding="sm"
                                  withBorder
                                  style={{
                                    ...provided.draggableProps.style,
                                    transform: snapshot.isDragging
                                      ? provided.draggableProps.style?.transform
                                      : "none",
                                  }}
                                >
                                  <Group gap="md" align="center">
                                    <div {...provided.dragHandleProps}>
                                      <IconGripVertical
                                        size={20}
                                        style={{ cursor: "grab" }}
                                      />
                                    </div>
                                    <Image
                                      src={image.url}
                                      alt="Preview"
                                      width={120}
                                      height={80}
                                      style={{
                                        objectFit: "cover",
                                        borderRadius: 4,
                                      }}
                                    />
                                    <Box style={{ flex: 1 }}>
                                      <Text size="sm" fw={500}>
                                        Image {index + 1}
                                      </Text>
                                      <Text size="xs" c="dimmed">
                                        {image.file.name}
                                      </Text>
                                    </Box>
                                    <ActionIcon
                                      color="blue"
                                      variant="light"
                                      onClick={() => setSelectedImage(image)}
                                      size="lg"
                                    >
                                      <IconPlayerPlay size={18} />
                                    </ActionIcon>
                                    <ActionIcon
                                      color="red"
                                      variant="light"
                                      onClick={() =>
                                        handleRemoveImage(image.id)
                                      }
                                      size="lg"
                                    >
                                      <IconTrash size={18} />
                                    </ActionIcon>
                                  </Group>
                                </Card>
                              )}
                            </Draggable>
                          ))}
                        </Stack>
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </DragDropContext>
              </Box>
            )}
          </Paper>
        </Grid.Col>
      </Grid>

      {selectedImage && (
        <AnimationConfig
          selectedImage={selectedImage}
          onClose={() => setSelectedImage(null)}
          updateImageAnimation={updateImageAnimation}
        />
      )}

      {showPlayer && images.length > 0 && (
        <SlideshowPlayer
          images={images}
          audioUrl={audioFile ? URL.createObjectURL(audioFile) : undefined}
          transitionType={transitionType}
          transitionDuration={transitionDuration}
          onClose={() => setShowPlayer(false)}
        />
      )}
    </Container>
  );
}
