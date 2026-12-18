---
name: browser-studio-threejs-webaudio
description: Build a playable 3D website in the browser — a three.js world modelled headless by a Blender script (room, shop, camp), baked lighting, compressed GLB, instruments in Web Audio/AudioWorklet, live textures (canvas, video), first-person or orbit navigation that works on a phone, a real sky, and a frame loop that stays cool. Deployed as a static folder, no build step. Use when making a 3D web toy, interactive music site, 3D portfolio, virtual shop, studio or room experience.
---

# A playable 3D world in the browser

## Stack

- **Static site, no bundler.** ES modules + an import map for three.js from a CDN. `python3 -m http.server` to run locally.
- **three.js** (WebGL2) for the room, live screens (render targets / canvas textures), picking, post (bloom, a VHS pass).
- **Web Audio**: an AudioWorklet runs the instruments sample-accurately; a Worker builds heavy tables off both the main and audio threads.
- **The room** is a `.glb` produced by a Python script run headless in Blender. Code, not clicks: diffable, re-runnable, agent-editable.

## Blender as a build step

```bash
blender -b -P blender/room.py      # → assets/room.glb
```

- The script builds everything from primitives + bevels + materials, names every interactive object (`knob_cutoff`, `screen_tv_1`, `fader_3`) so JS can find it with `getObjectByName`.
- Screens are flat quads with a named material; JS swaps in live textures.
- Export with `bpy.ops.export_scene.gltf(export_format='GLB', export_apply=True)`.
- Bake lighting into textures if you want the '80s showroom look on phones.

## Audio

- One **transport** with a look-ahead scheduler (schedule ~100 ms ahead every 25 ms from `audioCtx.currentTime`), shared by every instrument, the visuals and the song player.
- If you have native DSP in C++, compile it with Emscripten to a small `.wasm` and run it inside the AudioWorklet — the browser plays your app's real engine. Keep a pure Web Audio fallback.
- AudioContext starts on a user gesture: a big Start button.
- A mixing desk: per-instrument gain/pan/mute/solo → a limiter on the master. Auto-level random rolls.
- Offer **bounce**: render a loop with `OfflineAudioContext` (or record the worklet output) and hand back a WAV.

## The world pipeline (rooms, shops, camps)

Same pipeline for a studio, a software shop, a TV room and a camp in the woods:

```bash
blender -b -P blender/world.py     # → assets/world.glb + data/world.json
sh tools/optimize-glb.sh           # weld → meshopt (or Blender's own Draco export)
```

- **Write a `world.json` next to the GLB**: paths, spots, scatter points, spawn, in the same coordinates three.js reads. The page then never hard-codes where things are.
- **Prototypes**: objects named `P_tree`, `P_lantern` live in the GLB, get instanced by the page (`InstancedMesh`) and are removed from the scene. Thousands of trees cost one draw call.
- **Special objects** (`SCREEN_*`, `CANVAS`, `WATER`, `TERRAIN`) are named so the page can swap their material: live textures, painted surfaces, shaders. Give them 0..1 UVs per face.
- **Animated parts must be empties with mesh children.** Meshopt quantization rewrites leaf node transforms, so a rotating leaf mesh snaps. Pivot empties survive; animate those (a fox's legs, a door, a robot's head).
- **Vertex colours** (`COLOR_0`) on terrain carry dirt, shore and rock masks for free.
- **Draco vs meshopt**: Draco (`export_draco_mesh_compression_enable=True`, level 7, position quantization 14) needs only Blender, no npm. Meshopt (`gltf-transform weld` then `meshopt`) is smaller to decode. Load with `GLTFLoader().setMeshoptDecoder(MeshoptDecoder)` or `.setDRACOLoader(...)`. Show real load progress from the loader's `onProgress`.

### Bake the light (the '80s showroom look, on any phone)

For a static scene, don't light it in the browser. Join the static meshes, give them a second UV set, bake Cycles `COMBINED` into one 4096 lightmap, tone-map it in numpy, and ship **one material with one texture**. The page draws it with almost no cost, bloom sits on top, and the glow of troffers, neon and screens is already in the picture. See `examples/bake_lightmap.py`.

- Keep a `-preview` flag (1024 map, 24 samples) and a `-nobake` flag for iterating on layout.
- Light-emitting meshes emit during the bake, then lights are deleted before export.
- Convert the PNG to a JPEG (`sips -s format jpeg -s formatOptions 85`) plus a 2k copy for small screens.
- Dynamic things (boxes you pick up, characters) stay normal lit materials on top of the baked shell.

### Live textures on the model

- **Canvas**: a `CanvasTexture` on a named quad: easel paint, box art drawn on the fly, signs, a screen showing app UI. Redraw only when it changes.
- **Video**: `THREE.VideoTexture` on a CRT quad with a shader (curvature, scanlines, bleed). Never trust scraped aspect ratios: read `videoWidth/videoHeight`. Two decks let you pre-roll the next clip. Video hosts must send CORS `*` for WebGL to read the pixels.
- **A real sky**: compute the sun and moon from the viewer's clock and latitude (declination + equation of time, moon phase from the Julian date), key the gradient, fog, key light and hemisphere light by sun altitude, add stars, a milky way and aurora at night. Add weather (clear, cloudy, fog, rain, storm, snow), live from a free API (Open-Meteo) with a manual override.

### Getting around

- **Phone first.** Portrait gets a focused framing and a bottom sheet; landscape shows the whole world. Test on a real phone before anything else.
- **Touch walking**: double-tap to walk, hold the second tap to keep going, drag steers; two-finger tap jumps. Desktop: WASD/arrows, trackpad scroll, double-click. Gamepad (standard mapping): sticks move and look, A jump, X use, B back.
- **Collisions**: circles for props and trees, a mask for the lake, walkable jetties. Cheap and enough.
- **Spots**: every place has a name, a camera framing and a card of text. Tapping a spot or a nav button always opens its text; free walking hides it.
- **Comfort**: no forced camera shake, ease every move, and for VR use blink or snap turns only, never smooth rotation.
- **Reading text** follows the OS text size and scrolls or grows rather than shrinking to fit. Headlines are filled, never outlined.

### A frame loop that stays cool

- `antialias: false`, pixel ratio capped (1.5 phones, 1.25 desktop, 0.5 for an old smart TV), bloom at half resolution.
- Frame budget by activity: 60 fps while walking or moving something, 30 when busy, 15 when idle. Make every per-frame lerp frame-rate independent: `k = 1 - Math.pow(1 - k, dt * 60)`.
- A **Motion** setting (full / calm / still) that follows `prefers-reduced-motion`.
- Pause rendering when the tab is hidden. Debug with a `?perf` flag that exposes `renderer.info`, and a `?tick` flag that drives frames by timer when the preview pane is hidden and rAF stalls.
- Random events (a fox walking in, a drone delivering a parcel) need a first-visit delay of about a minute and then minutes apart. Visitors find fast repeats annoying.

### Characters with no dialogue box

A shopkeeper or robot that answers by **rules over your own data**, never made-up text: parse the question, answer from the JSON the page already loaded ("nothing fake"). Voices are babble blips or synthesised noises with moods, not a fake language. Music is generative and has a toggle.

### Testing a 3D page

- Query flags for every state you need to see: `?mute=1`, `?autostart`, `?view=<spot>`, `?perf`, `?tick`.
- Headless Chrome screenshots of WebGL need `--virtual-time-budget`; a leftover debug-port Chrome serves stale pages silently, so check for it when results look old.
- Test the phone portrait layout and a real-device run before the desktop one.

## Deploy (cache-proof static folder)

`tools/build_dist.mjs` copies the site to `dist/` and appends `?v=<content hash>` to the entry script, to every relative `import` inside the modules and to big assets (`room.glb?v=…`). Same folder layout every time; uploads over the old version never serve stale code. Fail the build if a replacement target is not found. See `examples/build_dist.mjs`.

## Gotchas

- `audioWorklet.addModule` and `new Worker` need http(s) — never `file://`.
- Pixel readbacks (`readPixels`) from the render loop stall the GPU; read small regions, every N frames, into a reused buffer.
- Mobile: cap devicePixelRatio at 2, cut shadow maps, pause rendering when the tab is hidden.
- Share card: capture the real room from the canvas (`toDataURL` after a render with `preserveDrawingBuffer` for that frame) rather than mocking one.
- A host that caches `.js` for a year (some shared hosts) needs code in versioned folders (`/v<time>/`) or the `?v=<hash>` rewrite everywhere, including the GLB and data JSON.
- Hosts that rate-limit bursts (HTTP 429 on thousands of icons) need a small request gate (3 at a time, retry with backoff) and a bundled copy for the native app.
- To ship it as an app later, see `web-app-to-native-wrapper`.
