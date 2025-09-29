'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Container,
  Title,
  Paper,
  TextInput,
  Button,
  Group,
  Text,
  Stack,
  Grid,
  Card,
  ActionIcon,
  FileInput,
  rem,
  Box,
} from '@mantine/core';
import { Dropzone, FileWithPath, IMAGE_MIME_TYPE } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import {
  IconUpload,
  IconPhoto,
  IconX,
  IconMusic,
  IconArrowLeft,
  IconGripVertical,
  IconTrash,
} from '@tabler/icons-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { SlideImage, SlideshowData } from '@/types/slideshow';
import { saveSlideshow } from '@/utils/storage';

export default function CreateSlideshow() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [images, setImages] = useState<SlideImage[]>([]);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleImageDrop = (files: FileWithPath[]) => {
    const newImages: SlideImage[] = files.map((file, index) => ({
      id: crypto.randomUUID(),
      file,
      url: URL.createObjectURL(file),
      order: images.length + index,
      animation: {
        zoom: 1.2,
        panX: 0,
        panY: 0,
        duration: 5,
      },
    }));

    setImages(prev => [...prev, ...newImages]);
  };

  const handleRemoveImage = (id: string) => {
    setImages(prev => {
      const filtered = prev.filter(img => img.id !== id);
      return filtered.map((img, index) => ({ ...img, order: index }));
    });
  };

  const handleDragEnd = (result: any) => {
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

  const handleSave = async () => {
    if (!name.trim()) {
      notifications.show({
        title: 'Error',
        message: 'Please enter a slideshow name',
        color: 'red',
      });
      return;
    }

    if (images.length === 0) {
      notifications.show({
        title: 'Error',
        message: 'Please add at least one image',
        color: 'red',
      });
      return;
    }

    setIsLoading(true);

    try {
      const slideshowData: SlideshowData = {
        id: crypto.randomUUID(),
        name: name.trim(),
        images: images.map(img => ({
          id: img.id,
          url: img.url,
          order: img.order,
          animation: img.animation,
        })),
        audioUrl: audioFile ? URL.createObjectURL(audioFile) : undefined,
        duration: images.length * 5,
        createdAt: new Date().toISOString(),
      };

      saveSlideshow(slideshowData);

      notifications.show({
        title: 'Success',
        message: 'Slideshow created successfully!',
        color: 'green',
      });

      router.push('/');
    } catch (error) {
      notifications.show({
        title: 'Error',
        message: 'Failed to create slideshow',
        color: 'red',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container size="xl" py="xl">
      <Group mb="xl">
        <ActionIcon
          variant="light"
          onClick={() => router.push('/')}
          size="lg"
        >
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

            <Dropzone
              onDrop={handleImageDrop}
              accept={IMAGE_MIME_TYPE}
              mb="md"
            >
              <Group justify="center" gap="xl" mih={220} style={{ pointerEvents: 'none' }}>
                <Dropzone.Accept>
                  <IconUpload
                    style={{ width: rem(52), height: rem(52), color: 'var(--mantine-color-blue-6)' }}
                    stroke={1.5}
                  />
                </Dropzone.Accept>
                <Dropzone.Reject>
                  <IconX
                    style={{ width: rem(52), height: rem(52), color: 'var(--mantine-color-red-6)' }}
                    stroke={1.5}
                  />
                </Dropzone.Reject>
                <Dropzone.Idle>
                  <IconPhoto
                    style={{ width: rem(52), height: rem(52), color: 'var(--mantine-color-dimmed)' }}
                    stroke={1.5}
                  />
                </Dropzone.Idle>

                <div>
                  <Text size="xl" inline>
                    Drag images here or click to select files
                  </Text>
                  <Text size="sm" c="dimmed" inline mt={7}>
                    Attach as many images as you like, each image should not exceed 5mb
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
                            <Draggable key={image.id} draggableId={image.id} index={index}>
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
                                      : 'none',
                                  }}
                                >
                                  <Group gap="md">
                                    <div {...provided.dragHandleProps}>
                                      <IconGripVertical size={18} style={{ cursor: 'grab' }} />
                                    </div>
                                    <img
                                      src={image.url}
                                      alt="Preview"
                                      style={{
                                        width: 60,
                                        height: 60,
                                        objectFit: 'cover',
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
                                      color="red"
                                      variant="light"
                                      onClick={() => handleRemoveImage(image.id)}
                                    >
                                      <IconTrash size={16} />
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
    </Container>
  );
}