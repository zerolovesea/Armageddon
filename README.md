# Armageddon

**[Launch the live demo ↗](https://zerolovesea.github.io/Armageddon/)** · [Controls](#controls) · [Run locally](#run-locally)

Explore a city block through eight disasters in real time. Orbit the flooded intersection, drop to street level, or watch a tornado pass the windows of a furnished high-rise apartment.

![A taxi, bus and ambulance stranded in floodwater as the sun sets over West 23rd Street](docs/screenshots/flood-at-sunset.jpg)

## Run locally

Use Node.js 22.12 or newer and a hardware-accelerated browser with WebGL 2 and floating-point color buffers.

```sh
git clone https://github.com/zerolovesea/Armageddon.git
cd Armageddon
npm ci
npm run dev
```

Open the local URL printed by Vite. The first load takes a moment while the browser decodes textures and compiles shaders. The project includes its models, textures, and skies. It needs no API key or external asset service at runtime.

**Try the window seat.** Press **I** to enter the apartment, then **V** to sit down. Press **7** to watch a tornado from the sofa, or **8** to see a meteor light up the room. Press **I** again to return to your previous outdoor viewpoint.

## Views from the block

| Afternoon in the apartment | Meteor impact |
| --- | --- |
| ![Oak floor, sofa and reading chair beside the corner windows](docs/screenshots/apartment.jpg) | ![The same room lit by a fireball across the street](docs/screenshots/meteor.jpg) |
| **Tornado from the sofa** | **Thunderstorm at night** |
| ![Debris circling a funnel above the intersection](docs/screenshots/tornado.jpg) | ![A hotel sign glowing through wet glass over a dark street](docs/screenshots/thunderstorm.jpg) |
| **Blizzard** | **Zombie outbreak** |
| ![Snow covering the bus and abandoned cars](docs/screenshots/blizzard.jpg) | ![A crowd moving between burning vehicles](docs/screenshots/outbreak.jpg) |

All seven images are captures from the WebGL scene. [Open the screenshot gallery](docs/screenshots).

## Controls

The interface uses icons with Chinese tooltips. The bottom row follows the number keys from left to right.

| 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flood | Blizzard | Outbreak | Heat wave | Drought | Toxic gas | Tornado | Meteor |

| Input | Action |
| --- | --- |
| Move the mouse | Orbit outdoors or look around indoors |
| Hold Alt or Option | Suspend mouse tracking while using the controls |
| L | Toggle between mouse tracking and drag-only navigation |
| F / Esc | Lock the pointer for continuous turning / release it |
| W A S D / Q E | Walk or pan / move lower or higher |
| Scroll / pinch | Zoom |
| Right drag / two-finger pan | Move the orbit center or walk indoors |
| Double-click | Center the orbit on an object outdoors or sit on the sofa indoors |
| I / V | Enter or leave the apartment / cycle through viewpoints |
| P | Lower or retract the projector screen |
| 1–8 / left and right arrows | Select or cycle through disasters |
| Space / H / R | Pause motion / hide the interface / reset the outdoor camera |

On a touchscreen, drag with one finger to look around. Open **⋯** in the upper right for time, weather, image quality, exposure, flood depth, and PNG capture. The speaker enables synthesized audio.

The clock offers dawn, morning, noon, afternoon, sunset, and night. The cloud menu offers clear skies, overcast, showers, heavy rain, thunderstorms, blizzards, fog, and dust storms. Each menu has a reset arrow to restore the current disaster's defaults. Try clear skies during the blizzard to see the street after the snow stops.

Thunderstorms include flashes. Enable reduced motion in your operating system to suppress lightning flashes and electrical flicker.

## Rendering

- **City.** Three.js builds the street, building facades, vehicles, and damaged elevated railway at meter scale. HDR skies, physically based materials, ambient occlusion, and ACES tone mapping carry changes in light across the block.
- **Apartment.** One 37 m² apartment is accessible. Baked lighting maps capture how furniture blocks window light. Collision shapes let the camera slide along furniture edges. The room's color and depth buffers can be reused while the view is still, so the street and rain keep moving.
- **Weather.** Wind drives airborne rain, drifting objects, and smoke. Drops on the glass merge as they slide and refract the live street view. Walk within half a meter of a wet window to bring the droplets into focus.
- **Progressive loading.** The web build starts with the full street geometry and small versions of its textures and HDR sky. Once you can move, it streams original maps into the same materials. The apartment, crowd, other skies, and disaster-specific ground textures load when selected. You can sit on the sofa while the standalone furniture models arrive. The room uses a separate lighting bake until those models are present.
- **Performance.** The default quality preset adjusts resolution to frame time. The gauge cycles through detail, performance, and adaptive quality. Reflections, water, and atmospheric effects are real-time approximations.

## Build and test

```sh
npm run offline
npm test
```

The offline build creates `dist/` and a self-contained `output/Armageddon.html`. Open the HTML file directly to run without a server. For a web-only build, use `npm run build` and serve `dist/` at the site root. Generated builds and recordings stay out of Git.

Tests cover camera input, furniture collisions, weather events, and an offline browser walkthrough. They require Chrome on macOS or a Playwright Chromium installation. If needed, run `npx playwright install chromium` before testing.

To test the production loading path, run `npm run build` followed by `node scripts/verify-streaming.mjs --stills`. The test delays large downloads, checks that navigation works, then releases the downloads and captures the finished views in `output/web/`. Development and offline builds load the full scene up front so capture tools can use all assets immediately.

| Task | Command | Prerequisite |
| --- | --- | --- |
| Capture 2400 × 1500 PNGs | `node scripts/verify.mjs --stills` | Offline build |
| Measure frame times and draw calls | `node scripts/benchmark.mjs` | Dev server |
| Record a silent rain study | `node scripts/motion.mjs --rain` | Dev server and FFmpeg |
| Rebuild indoor lighting maps after changing furniture | `node scripts/bake/build.mjs` | Dev server, ImageMagick and a C++17 compiler |
| Rebuild the initial room lighting without imported furniture | `node scripts/bake/build.mjs --shell` | Same as the full lighting bake |
| Regenerate preview packs after replacing source textures | `node scripts/previews.mjs` | ImageMagick 7 with HDRI |

The development tools default to `http://127.0.0.1:5173/`. Set `LOFT_URL` if Vite uses another address. The video recorder advances the simulation at fixed intervals. Use the benchmark for real-time measurements.

## Source and credits

[`src/`](src) contains the renderer, scene construction, weather simulation, audio, and controls. [`public/`](public) holds runtime assets and baked maps. [`scripts/`](scripts) contains build, capture, and verification tools.

See the asset notes for authors, source links, licenses, and modifications. Three facade textures were generated from the included [prompts](scripts/prompts.json).

[Street and environment](public/CREDITS.md) · [Apartment and skies](public/loft/CREDITS.md) · [Facades](public/facade/CREDITS.md) · [Wood](public/timber/CREDITS.md) · [Vehicles](public/vehicles/CREDITS.md) · [Characters](public/horde/CREDITS.md)
