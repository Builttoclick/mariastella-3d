# Mariastella honey jars in 3D

Photos, videos and a live 3D model of the two Mariastella jars, ready to put on a website. Everything was modelled and lit from scratch, measured on photos of the real jars. The 500 g has the gold lid (74 x 122 mm) and the 250 g has the yellow lid (70 x 80 mm).

**See it working at https://mariastella-3d.pages.dev**

You do not have to render anything. The heavy work is done and saved here as normal files. Your laptop only has to open them.

## Start here

1. Open Claude Code in this folder. It reads [CLAUDE.md](CLAUDE.md) by itself, and that file explains how every piece works.
2. Tell it what you want. For example:
   - "Build the Mariastella home page. Open with the photo of the jar and put the turning video in the second section."
   - "Add the live 3D jar to my product page, and keep the photo for slow phones."
   - "Make the jar fill with honey while people scroll."
3. To look at the demo page on your computer, run this in the folder and open http://localhost:8000/site/

```bash
python3 -m http.server 8000
```

## What is inside

| Folder | What it has | Use it for |
|---|---|---|
| `photos/` | 8 photos as JPG, up to 3456 px wide | home page, product pages, posts, ads |
| `photos/cutout/` | both jars with no background, 1600 x 2000 | put the jar on any colour or design |
| `videos/` | 5 videos, 1080 x 1350, best quality | Instagram, Facebook, WhatsApp |
| `videos/light/` | the same 5 videos under 1 MB each, 3 of them also in wide, with their first frame as a photo | the website |
| `site/` | the demo page, complete. Any host can serve it as it is | copy from it, or publish it |
| `site/honey-jar.js` and `site/assets/` | the live 3D jar | turning the jar by hand |
| `examples/` | 3 small pages with the video, the live jar and the jar that fills as you scroll | starting points to copy |
| `source/` | the code of the 3D jar and the Blender scene | only if you want to change the model |

### Photos

| File | Shows |
|---|---|
| `opening-wide.jpg` | 500 g jar on the table, very wide, for the top of a page on a computer |
| `opening-phone.jpg` | the same shot for phones |
| `500g-morning.jpg` | 500 g jar in morning light |
| `500g-above.jpg` | 500 g jar from above |
| `500g-close.jpg` | the label up close |
| `500g-evening.jpg` | 500 g jar by lamp light |
| `250g-morning.jpg` | 250 g jar |
| `both-jars.jpg` | the two jars together |
| `cutout/500g.webp` and `cutout/250g.webp` | each jar alone, with a transparent background and no shadow |

The cut-outs are also online as PNG, for programs that do not open WebP:

- https://mariastella-3d.pages.dev/cutouts/500g.png
- https://mariastella-3d.pages.dev/cutouts/250g.png

### Videos

| File | Shows | Length |
|---|---|---|
| `turn.mp4` | the 500 g jar turns once. It loops with no jump | 16 s |
| `turn-250.mp4` | the 250 g jar turns once. It loops with no jump | 16 s |
| `pour.mp4` | honey pours into the labelled jar, the lid closes | 10 s |
| `fill.mp4` | an empty jar fills, then the label goes on and the lid closes | 11 s |
| `dip.mp4` | the lid comes off and a dipper pulls honey out | 10.5 s |

`turn`, `turn-250` and `pour` were rendered like the photos, so they look the most real. Use those first.

They are also online, so you can link to them directly:

- https://mariastella-3d.pages.dev/videos/turn.mp4
- https://mariastella-3d.pages.dev/videos/turn-250.mp4
- https://mariastella-3d.pages.dev/videos/pour.mp4
- https://mariastella-3d.pages.dev/videos/fill.mp4
- https://mariastella-3d.pages.dev/videos/dip.mp4

`turn`, `turn-250` and `pour` also exist in wide, 1920 x 1080, for the top of a page on a computer or for YouTube. The light ones are in `videos/light/`. The best quality ones are here:

- https://mariastella-3d.pages.dev/videos/wide/turn-wide.mp4
- https://mariastella-3d.pages.dev/videos/wide/turn-250-wide.mp4
- https://mariastella-3d.pages.dev/videos/wide/pour-wide.mp4

Use those links to look and to test. On the real website, serve the files from your own host.

The whole package is also at https://mariastella-3d.pages.dev/mariastella-3d.zip (everything except the inputs of the Blender scene, the wide videos in best quality and the PNG cut-outs).

## Photo, video or live 3D?

| | Weight | Works on a slow laptop or phone | Choose it when |
|---|---|---|---|
| Photo | 50 to 90 KB as WebP | yes | the first thing people see. It also looks the most real |
| Video | under 1 MB | yes | you want movement |
| Live 3D | about 1.2 MB | it lowers its own quality to keep up | people should turn the jar with a finger |

What works best is a photo first and the live jar after the first touch. The demo page does exactly that.

## Check with Mariastella before you print or publish

- The label was redrawn from photos. On the 500 g jar, the harvest date and the batch number were copied from the 250 g label.
- The green seal is not on the 500 g label.
- Send us the print files of the labels and we put the exact ones on the jars.

Made by [Built to Click](https://builttoclick.com) for the Mariastella website. three.js is included under its MIT licence, see [THIRD-PARTY.md](THIRD-PARTY.md).
