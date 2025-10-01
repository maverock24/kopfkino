# Dia Show App

A cinematic slideshow application built with Next.js and Mantine that creates immersive photo presentations with music and animated transitions.

## Features

🎬 **Cinematic Animations**: Dynamic zoom, pan, and movement effects create a cinematic viewing experience
🎵 **Audio Integration**: Synchronize MP3 background music with your slideshow
📱 **Drag & Drop**: Intuitive image upload and reordering interface
🎮 **Player Controls**: Play, pause, skip controls with auto-hiding interface
💾 **Local Storage**: All slideshows are saved locally in your browser
📱 **Responsive Design**: Works on desktop and mobile devices

## Getting Started

First, install the dependencies:

```bash
npm install
```

Then run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Usage

### Creating a Slideshow

1. Click "Create New Slideshow" from the main screen
2. Enter a name for your slideshow
3. Drag and drop images or click to select them
4. Optionally add an MP3 audio file
5. Reorder images by dragging them
6. Click "Create Slideshow" to save

### Playing a Slideshow

1. Click "Play" on any slideshow from the main screen
2. Use the controls to play/pause, skip forward/backward
3. Controls auto-hide during playback for immersive viewing
4. Each image displays for 5 seconds with cinematic animations

## Technology Stack

- **Next.js 15**: React framework with App Router
- **Mantine**: Modern React components library
- **Framer Motion**: Smooth animations and transitions
- **TypeScript**: Type-safe development
- **Tabler Icons**: Beautiful icon set

## Architecture

- `/src/app`: Next.js app router pages
- `/src/types`: TypeScript type definitions
- `/src/utils`: Utility functions for local storage
- `/src/components`: Reusable React components

## Local Storage

The app uses browser localStorage to persist slideshows. Each slideshow includes:
- Unique ID and name
- Image URLs and order
- Animation settings
- Audio file reference
- Creation timestamp
