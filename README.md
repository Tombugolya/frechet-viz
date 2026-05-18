# frechet-viz

Interactive 3D visualization of Frechet distance and related metrics on polygonal curves, built with React, Three.js, and TypeScript.

## Features

- **Distance surface** visualization between a polygonal curve and query segments
- **Hausdorff distance** inspector with interactive query positioning
- **Upper envelope** and **ridge line** rendering
- **Decision boundary** (DB) projections and panels
- **Arbitrary segment** Hausdorff computation with convex hull visualization
- **Farthest-point Voronoi diagram** (FPVD) projections
- **Prefix/suffix envelope** display
- Drag-and-drop **vertex editor** for modifying the curve in real time
- **Partition selector** and **mode switcher** for exploring different views
- Interactive controls via [Leva](https://github.com/pmndrs/leva) GUI

## Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later recommended)
- npm (included with Node.js)

## Getting Started

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

Then open the URL shown in the terminal (usually http://localhost:5173).

## Other Scripts

```bash
# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview

# Run the linter
npm run lint
```

## Tech Stack

- [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Three.js](https://threejs.org/) via [React Three Fiber](https://r3f.docs.pmnd.rs/) and [Drei](https://drei.docs.pmnd.rs/)
- [Vite](https://vite.dev/) for dev server and bundling
- [Leva](https://github.com/pmndrs/leva) for interactive GUI controls
