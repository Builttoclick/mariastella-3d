# Guide for Claude Code, Mariastella 3D jars

You are helping build the website of Mariastella Organic Honey. This folder has finished photos, videos and a live 3D model of its two jars. Read this file before you touch anything.

## Rules

1. **Do not render.** This laptop is slow. Never install or run Blender here, and never re-encode the masters in `videos/`. Every photo, cut-out and video is already final. If a new angle, light or clip is needed, write down exactly what it should show and ask for it (see "Asking for new pictures").
2. **The jar is always clean and new.** No scratches, dust, smears, drips or fingerprints on it, and no effects over it.
3. **Do not edit or invent label facts** (weight, dates, batch, nutrition, claims). The label belongs to Mariastella. Two things still need checking with them. The harvest date and batch on the 500 g label were copied from the 250 g one, and the green seal is missing on the 500 g.
4. **Photo first, live 3D second.** The first thing on a page is a photo. The live jar loads behind it and takes over when the visitor touches it.
5. **One live jar per page.** Each one uses the graphics chip. For more jars use photos or videos.
6. **Copy what you use into the website project.** Do not link to mariastella-3d.pages.dev from the real site.

## What to use where

| Need | File | Notes |
|---|---|---|
| Top of the page, computer | `site/assets/poster.webp` (86 KB, 3456 x 1440) | `object-fit: cover`. JPG in `photos/opening-wide.jpg` |
| Top of the page, phone | `site/assets/poster-phone.webp` (71 KB, 1872 x 2340) | |
| Product cards and galleries | `site/media/still-*.webp` (about 50 KB each, 1080 x 1350) | JPG versions in `photos/` |
| Movement | `videos/light/turn.mp4`, `turn-250.mp4`, `pour.mp4` (864 x 1080, 0.3 to 0.7 MB) | poster is the `.webp` with the same name. `autoplay muted loop playsinline`. Pause them when off the screen. These look the most real |
| Movement behind the top of the page, computer | `videos/light/turn-wide.mp4`, `turn-250-wide.mp4`, `pour-wide.mp4` (1920 x 1080, 0.3 to 0.7 MB) | same rules, poster with the same name. Phones get the 4:5 one |
| Other clips | `videos/light/fill.mp4` (empty jar, honey, label, lid), `dip.mp4` (dipper) | made with the live model. Posters `site/media/make.webp` and `open.webp` |
| The jar on any colour or design | `photos/cutout/500g.webp`, `250g.webp` (1600 x 2000, 0.25 and 0.14 MB) | transparent, front view, no shadow. Add a soft one under it. Resize for the web |
| Posts and ads | `videos/*.mp4` and `photos/*.jpg` | 4:5. Wide masters and PNG cut-outs are online, links in README.md |
| Turning the jar by hand | `site/honey-jar.js` + `site/assets/` | below |

Give every image and video `width` and `height` so the page does not jump, `loading="lazy"` below the first screen, and an `alt` that says what it shows.

## Preview

The live jar needs a web server, it does not open from a `file://` address:

```bash
python3 -m http.server 8000
```

- http://localhost:8000/site/ is the full demo page
- http://localhost:8000/examples/hero-video.html
- http://localhost:8000/examples/live-jar.html
- http://localhost:8000/examples/scroll-fill.html

On Windows use `py -m http.server 8000`, or `npx serve` if Node is installed.

## The live jar

`site/honey-jar.js` is one file with three.js inside (155 KB gzip). It loads its textures and light from `site/assets/`. Copy both.

```html
<canvas id="jar" style="width:100%;height:100vh"></canvas>
<script type="module">
import { HoneyJar, VIEWS } from './honey-jar.js';
const jar = new HoneyJar(document.getElementById('jar'), { base: 'assets/', set: 'day', size: 'j500' });
await jar.ready();
jar.run();
</script>
```

### Options

| Option | Values | Default |
|---|---|---|
| `base` | folder of the assets, with the final slash | `'assets/'` |
| `set` | `'day'`, `'evening'` | `'day'` |
| `size` | `'j500'`, `'j250'` | `'j500'` |
| `spin` | turns slowly by itself | `true` |
| `dpr` | the most screen pixels per CSS pixel. `1` is much lighter | `2` |

### Methods

| Call | What it does |
|---|---|
| `await jar.ready()` | loads everything. Call it first |
| `jar.run()` | starts drawing and listens to the mouse and the finger |
| `jar.goto(VIEWS.above, 1100)` | moves the camera. Views: `front low above lid close benefits facts` |
| `jar.goto({ el: 9, dist: 500, y: 6 }, 700)` | your own view. `el` is the height in degrees, `dist` the distance in mm, `y` up or down in mm and `turn` the jar's angle in radians |
| `await jar.set('evening')` | changes the light |
| `jar.size('j250')` | changes the jar: `'j500'`, `'j250'` or `'both'` |
| `jar.play('make')` | runs an animation: `spin`, `make` (fills), `open` (dipper), `label` (opens the label flat), `wrap` (closes it again) |
| `jar.seek('make', 0.4)` | puts an animation at a point from 0 to 1. Use it for scroll |
| `jar.stop()` | leaves the animation |

### Properties

`jar.paused = true` stops drawing (do it when the canvas is off the screen). `jar.hold = true` stops the slow turn. `jar.turn` is the angle in radians. `jar.shift = [0, .09]` moves the jar up by 9% of the height, to leave room for text. `jar.onend = (name) => {}` runs when an animation ends, `jar.ongrab = () => {}` when someone grabs the jar.

### Things that will bite you

- **Always have a photo under the canvas and wrap the code in `try/catch`.** A browser with no WebGL2 throws, and the photo stays. `examples/live-jar.html` shows it.
- After `jar.play('label')` the label stays open. Run `jar.play('wrap')` before anything else.
- `make`, `open` and `label` work with one jar. With `'both'` on screen, go back to one first.
- `jar.size()` takes about a second. Wait for `jar.onidle` before you start an animation.
- In React or Next.js create it inside `useEffect`, only in the browser, and only once. There is no dispose call, so keep the canvas mounted.
- Respect `prefers-reduced-motion`: pass `spin: false` and show a photo or a video with controls.
- The canvas is opaque, with the table and the kitchen in the picture. The live jar has no transparent version. For a jar with no background use `photos/cutout/`.
- `pour.mp4` and `fill.mp4` end with a full jar and start with an empty one, so a loop jumps. Play them once and leave the last frame.

### The photo that turns into 3D

`site/index.html` does this and is the best reference. The photo and the live jar share the same camera, so one fades into the other with no jump. That only holds for `VIEWS.front`, `set: 'day'`, `size: 'j500'` and `jar.turn = 0`, with the photo as `object-fit: cover` and the same size as the canvas. On phones the page also sets `jar.shift = [0, .09]` and `jar.narrow = 1.7333`, which match `poster-phone.webp`.

## Changing the model

Only if a photo or a video cannot do the job. Node 20.11 or newer:

```bash
cd source
npm install
npm run build
```

It writes `site/honey-jar.js` in a second or two and is light, so this laptop can do it.

| Change | Where |
|---|---|
| Honey colour | `SIGMA` in `source/setups.mjs`: light lost per mm in red, green and blue. Bigger numbers are darker. Real honey keeps green near twice red |
| How cloudy the honey is | `HAZE` in the same file |
| Lid colours | `JAR` in the same file |
| Contrast and white balance | `con` and `lif` in `SETS` |
| The label | replace `site/assets/label-500.webp` (4096 x 896, wraps the full 232.5 x 51 mm) or `label-250.webp` (4096 x 742, 219.9 x 39.3 mm). Same size, the front of the label in the same place |
| Shape of the jars | `source/jars.json`, outlines in mm. The light was calculated for this shape, so do not change it here |

The light is stored in `site/assets/light-*.bin` and `sun-*.webp`. It was calculated once on a bigger computer. Changing honey or lid colour is fine. A new shape or a new light has to be calculated again, so ask for it.

A photo and the live jar must keep matching. If you change the honey or the lid here, the photos and videos will show the old colour.

## Asking for new pictures

`source/blender/` holds the Blender scene that made the photos. It is there so whoever has a strong computer can make more. A photo takes about a minute on a MacBook Pro and a video takes hours. Write the request like this and send it to Built to Click:

> Jar: 500 g, 250 g or both. Light: morning or evening. Angle: front, above, low, close. Size: 1920 x 1080, 1080 x 1350... Photo or video, and how many seconds. What it is for.

For whoever renders it (Blender 5.2, from this folder):

```bash
blender -b --factory-startup -P source/blender/jar.py -- source/blender/work out.png '{"w":1080,"h":1350,"spp":200,"jar":"j500","turn":0.16,"el":5,"dist":470}'
```

It uses the graphics chip of a Mac. On a PC with an NVIDIA card change both `'METAL'` to `'OPTIX'` near the end of `jar.py`.
