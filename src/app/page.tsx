'use client';

import { useState, useEffect } from 'react';
import { Container, Title, Grid, Card, Text, Button, Group, ActionIcon, Modal, Stack } from '@mantine/core';
import { IconPlus, IconPlayerPlay, IconTrash, IconPhoto, IconVideo } from '@tabler/icons-react';
import { getSlideshows, deleteSlideshow } from '@/utils/storage';
import { SlideshowData } from '@/types/slideshow';
import { SlideshowRenderer } from '@/components/SlideshowRenderer';
import Link from 'next/link';

export default function Home() {
  const [slideshows, setSlideshows] = useState<SlideshowData[]>([]);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [slideshowToDelete, setSlideshowToDelete] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [renderingSlideshow, setRenderingSlideshow] = useState<SlideshowData | null>(null);

  useEffect(() => {
    const loadSlideshows = async () => {
      setMounted(true);
      const data = await getSlideshows();
      setSlideshows(data);
    };
    loadSlideshows();
  }, []);

  const handleDelete = (id: string) => {
    setSlideshowToDelete(id);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (slideshowToDelete) {
      await deleteSlideshow(slideshowToDelete);
      const data = await getSlideshows();
      setSlideshows(data);
      setDeleteModalOpen(false);
      setSlideshowToDelete(null);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <Container size="xl" py="xl">
      <Group justify="space-between" mb="xl">
        <Title order={1}>Dia Show App</Title>
        <Link href="/create">
          <Button leftSection={<IconPlus size={16} />} size="md">
            Create New Slideshow
          </Button>
        </Link>
      </Group>

      {slideshows.length === 0 ? (
        <Card shadow="sm" padding="xl" radius="md" withBorder>
          <Stack gap="md" align="center">
            <IconPhoto size={48} stroke={1.5} color="gray" />
            <Text size="lg" fw={500}>No slideshows created yet</Text>
            <Text size="sm" c="dimmed" ta="center">
              Create your first cinematic slideshow with images and music
            </Text>
            <Link href="/create">
              <Button leftSection={<IconPlus size={16} />}>
                Create Your First Slideshow
              </Button>
            </Link>
          </Stack>
        </Card>
      ) : (
        <Grid>
          {slideshows.map((slideshow) => (
            <Grid.Col key={slideshow.id} span={{ base: 12, sm: 6, md: 4 }}>
              <Card shadow="sm" padding="lg" radius="md" withBorder>
                <Card.Section>
                  {slideshow.images[0] ? (
                    <div
                      style={{
                        height: 200,
                        backgroundImage: `url(${slideshow.images[0].url})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        height: 200,
                        backgroundColor: '#f8f9fa',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <IconPhoto size={48} stroke={1.5} color="gray" />
                    </div>
                  )}
                </Card.Section>

                <Group justify="space-between" mt="md">
                  <Text fw={500} size="lg">
                    {slideshow.name}
                  </Text>
                </Group>

                <Text size="sm" c="dimmed" mt="xs">
                  {slideshow.images.length} images
                  {slideshow.audioUrl && " • With music"}
                </Text>

                <Text size="xs" c="dimmed" mt="xs">
                  Created {new Date(slideshow.createdAt).toLocaleDateString()}
                </Text>

                <Group mt="md" justify="space-between">
                  <Group gap="xs">
                    <Link href={`/play/${slideshow.id}`}>
                      <Button variant="light" leftSection={<IconPlayerPlay size={16} />}>
                        Play
                      </Button>
                    </Link>
                    <Button
                      variant="light"
                      color="green"
                      leftSection={<IconVideo size={16} />}
                      onClick={() => setRenderingSlideshow(slideshow)}
                    >
                      Render
                    </Button>
                  </Group>
                  <ActionIcon
                    variant="light"
                    color="red"
                    onClick={() => handleDelete(slideshow.id)}
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Group>
              </Card>
            </Grid.Col>
          ))}
        </Grid>
      )}

      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Slideshow"
        centered
      >
        <Text mb="md">Are you sure you want to delete this slideshow? This action cannot be undone.</Text>
        <Group justify="flex-end">
          <Button variant="default" onClick={() => setDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button color="red" onClick={confirmDelete}>
            Delete
          </Button>
        </Group>
      </Modal>

      {renderingSlideshow && (
        <SlideshowRenderer
          slideshow={renderingSlideshow}
          onClose={() => setRenderingSlideshow(null)}
        />
      )}
    </Container>
  );
}
