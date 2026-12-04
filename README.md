# DualProjectionlib

A p5.js library for running **one sketch across two projectors**. It has two layouts:

- **Vertical** (default): a wall and a floor that meet at a corner.
- **Horizontal**: two screens [side by side](#side-by-side-layout), left and right.

You write your sketch once, in meters, and the library splits it between the two projectors so everything lines up across the seam where they meet.

Built for the XR lab's two-projector setup.

<p align="center">
  <img src="images/hero.jpg" alt="Glowing lines projected across the wall and floor of the XR lab, continuing across the corner" width="300">
  <img src="images/demo.gif" alt="Animated demo of the projection running across the wall and floor" width="300">
</p>

---

## Contents

1. [How it works](#how-it-works)
2. [Side-by-side layout](#side-by-side-layout)
3. [What you need](#what-you-need)
4. [Projector setup (macOS and Windows)](#projector-setup)
5. [Quick start](#quick-start)
6. [Running your sketch on the projectors](#running-your-sketch-on-the-projectors)
7. [Reference](#reference)
8. [Tips](#tips)
9. [Troubleshooting](#troubleshooting)

---

## How it works

Picture the wall and floor **unfolded** into one flat sheet, with the wall on top and the floor below. You draw on that sheet in **meters**. The library cuts it at the seam and sends each half to its projector.

```
x = 0 m                                  x = width (m)
┌──────────────────────────────────────┐  y = 0
│                                      │
│                 WALL                 │
│                                      │
├──────────────── seam ────────────────┤  y = WallHeight
│                                      │
│                FLOOR                 │
│                                      │
└──────────────────────────────────────┘  y = WallHeight + FloorHeight
```

- `x` goes left to right, `y` goes top to bottom, as in normal p5.
- The top of the floor is the edge that touches the wall. A ball rolling "down" the wall keeps going onto the floor, away from the wall.
- If the wall and floor have different widths, the narrower one is centered by default. Use `Offset` to change that.

While the sketch runs, the page shows a **preview** of the whole unfolded sheet, plus a **Projection panel** for sending each surface to a projector.

![The preview canvas (left) and the Projection panel (right)](images/preview-and-panel.png)

*Left: the preview of the unfolded wall and floor. Right: the Projection panel, which appears in the top right of the page.*

---

## Side-by-side layout

For two screens next to each other (for example, two projectors on one long wall), pass `Layout: "horizontal"`. The two surfaces are called **left** and **right**, and they sit next to each other on the sheet instead of on top of each other:

```
x = 0 m              x = LeftWidth            x = LeftWidth + RightWidth
┌───────────────────┬───────────────────┐  y = 0
│                   │                   │
│       LEFT        │       RIGHT       │
│                   │                   │
└───────────────────┴───────────────────┘  y = height
                   seam
```

Use `Left` and `Right` in the option names instead of `Wall` and `Floor`:

```js
screens = config({
  Layout: "horizontal",
  LeftWidth: 4,  LeftHeight: 3,
  RightWidth: 4, RightHeight: 3,
  LeftPixelDensityX: 40,  LeftPixelDensityY: 40,
  RightPixelDensityX: 40, RightPixelDensityY: 40,
});
```

- The seam is the vertical line where the two screens meet, at `x = LeftWidth`.
- If the screens have different heights, the shorter one is centered by default. Use `Offset` to change that.
- The Projection panel shows **Left** and **Right** instead of Wall and Floor.
- Everything else (`drawOnScreens`, `projectionMouse`, the options below) works the same way.

---

## What you need

- **Chrome or Edge.** Screen detection uses a browser feature (the Window Management API) that only Chromium browsers support. In other browsers, the projection windows still open, but you have to drag them to the projectors yourself.
- **p5.js 2.x.** The library does not work with p5.js 1.x.
- **Two projectors** connected as **extended** screens (see below).
- **Pop-ups allowed** for your page. Each projection is a pop-up window.

---

## Projector setup

### macOS

1. Connect **one projector at a time**.
2. Each time you connect one, a pop-up appears. Choose **Extended** (extended screen).
3. If no pop-up appears, click the **display icon in the menu bar** (top right). It shows all connected screens.

### Windows

1. Connect **one projector at a time**.
2. Press **Windows + P** and choose **Extend**.
   Or go to **Settings → System → Display** and set **Multiple displays** to **Extend these displays**.
3. Check that each projector shows up as its own screen in Display settings.

---

## Quick start

### 1. Get the files

Make a folder for your project with these three files:

```
my-sketch/
├── index.html
├── DualProjection.js   (download from this repo)
└── sketch.js
```

Download [`DualProjection.js`](DualProjection.js) from this repo and put it in the folder.

### 2. `index.html`

Load p5.js first, then the library, then your sketch:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <script src="https://cdn.jsdelivr.net/npm/p5@2.3.4/lib/p5.js"></script>
  </head>
  <body>
    <script src="DualProjection.js"></script>
    <script src="sketch.js"></script>
  </body>
</html>
```

### 3. `sketch.js`

This sketch bounces a circle down the wall, onto the floor, and back:

```js
let screens;
let y = 0.25;      // the circle's position, in meters from the top of the wall
let speed = 0.02;  // meters per frame

function setup() {
  // Describe your room. Sizes are in meters.
  screens = config({
    WallWidth: 5,  WallHeight: 5,
    FloorWidth: 5, FloorHeight: 5,
    WallPixelDensityX: 40,  WallPixelDensityY: 40,
    FloorPixelDensityX: 40, FloorPixelDensityY: 40,
  });
}

function draw() {
  // Update your state once per frame, OUTSIDE drawOnScreens.
  y += speed;
  if (y > 9.75 || y < 0.25) speed = -speed;

  // Draw in meters. This runs once for the wall and once for the floor.
  drawOnScreens((g) => {
    g.background(0);
    g.fill(255);
    g.noStroke();
    g.circle(2.5, y, 0.5); // x = 2.5 m, y = y m, 0.5 m wide
  });
}
```

### 4. Open it

Open `index.html` in Chrome or Edge, or serve the folder with a local server (for example the VS Code **Live Server** extension). You should see the preview and the Projection panel.

---

## Running your sketch on the projectors

1. Set up both projectors as **extended** screens ([Projector setup](#projector-setup)).
2. Open your sketch in Chrome or Edge.
3. In the **Projection** panel (top right of the page), click **Detect screens**. Allow the browser's permission prompt.
4. Next to **Wall**, pick the wall projector. Next to **Floor**, pick the floor projector.
5. Click **Open** next to each one. A window opens on that projector.
6. **Click inside each projection window** to make it full screen.

The panel shows each surface's status: `closed`, or `open on <screen>`. Once a window is open, its button changes to **Focus**, which brings that window to the front.

---

## Reference

### `config(options)`

Call it once in `setup()`. It describes your room, creates the preview canvas, and adds the Projection panel to the page. **Don't call `createCanvas()` yourself:** `config()` does it for you.

Returns a [`screens`](#the-screens-object) object.

**Required options**

| Option | Unit | What it is |
|---|---|---|
| `WallWidth`, `WallHeight` | meters | Size of the projected image on the wall. |
| `FloorWidth`, `FloorHeight` | meters | Size of the projected image on the floor. |
| `WallPixelDensityX`, `WallPixelDensityY` | pixels per meter | How many projector pixels fit in one meter on the wall. Must be above 0 and at most 10000. |
| `FloorPixelDensityX`, `FloorPixelDensityY` | pixels per meter | The same, for the floor. |

With `Layout: "horizontal"`, use `Left` and `Right` instead of `Wall` and `Floor` in every name (`LeftWidth`, `RightPixelDensityX`, and so on).

**Working out pixel density:** divide the projector's resolution by the size of its image. A 1920 × 1080 projector throwing an image 4.8 m wide and 2.7 m tall has a density of `1920 / 4.8 = 400` px/m across and `1080 / 2.7 = 400` px/m down.

**Optional options**

| Option | Default | What it does |
|---|---|---|
| `Layout` | `"vertical"` | `"vertical"` for wall and floor, or `"horizontal"` for two screens side by side. See [Side-by-side layout](#side-by-side-layout). |
| `SquarePixels` | `true` | Uses the **smallest** of the four densities for everything, so a circle stays round and sizes match across the seam. It logs a warning if your densities differ by more than 2%. Set it to `false` to use each density as given. |
| `Offset` | centered | Vertical layout, if the wall and floor have different widths: how many meters the narrower surface sits in from the left edge of the wider one. Horizontal layout, if the screens have different heights: how many meters the shorter one sits down from the top of the taller one. Must be between `0` and the difference. |
| `PreviewScale` | `60` | Size of the on-page preview, in pixels per meter. |
| `PopupFPS` | `30` | How many times per second the projection windows update (1 to 60). |
| `Debug` | `false` | Draws a red border and a `WALL` / `FLOOR` (or `LEFT` / `RIGHT`) label in each projection window, so you can tell which is which. |

### `drawOnScreens(callback)`

Call it in `draw()`. Your `callback` gets a graphics object `g` and draws on it in **meters**, using the [unfolded coordinates](#how-it-works). Use it like normal p5: `g.background()`, `g.fill()`, `g.circle()`, and so on.

```js
drawOnScreens((g) => {
  g.background(0);
  g.rect(1, 4, 2, 2); // a 2 m square that crosses the seam if WallHeight is 5
});
```

> **Note:** The callback runs **twice per frame**: once for each surface. Change variables (positions, speeds, counters) **before** `drawOnScreens`, not inside it. Otherwise everything moves twice as fast.

### `projectionMouse()`

Returns where the mouse is on the preview, in meters:

```js
const m = projectionMouse();
// { x: 2.1, y: 6.3, surface: "floor" }
```

- `surface` is `"wall"`, `"floor"` (or `"left"`, `"right"` in the horizontal layout), or `null` if the mouse is over an empty part of the preview.
- Returns `null` if the mouse isn't over the preview at all.

### `destroyProjection()`

Closes the projection windows and removes the Projection panel. This happens automatically when the sketch is removed.

### The `screens` object

`config()` returns this. Use it to place things without hard-coding numbers.

| Property | What it is |
|---|---|
| `screens.layout` | `"vertical"` or `"horizontal"`. |
| `screens.seam` | Where the two surfaces meet. Vertical layout: the `y` of the line between wall and floor (equal to `WallHeight`). Horizontal layout: the `x` of the line between left and right (equal to `LeftWidth`). |
| `screens.wall`, `screens.floor` (or `screens.left`, `screens.right`) | Each has `left`, `right`, `top`, `bottom`, `centerX`, `centerY`, `width`, `height`, in meters. |

```js
// A circle in the middle of the floor:
g.circle(screens.floor.centerX, screens.floor.centerY, 1);
```

---

## Tips

- **Measure your room first.** Project a white image and measure its width and height on the wall and on the floor with a tape measure. Those are your `WallWidth`, `WallHeight`, `FloorWidth`, `FloorHeight`.
- **Use `Debug: true`** the first time you set up, to check the wall window is on the wall projector.
- **Use `screens.seam`** to work out whether something is on the wall (`y < screens.seam`) or the floor (`y >= screens.seam`).
- **Keep densities realistic.** Very high densities make large buffers and can slow the sketch down.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "The browser blocked the projection window" | Allow pop-ups for the page (icon at the right of the address bar), then click **Open** again. |
| **Detect screens** is greyed out | Your browser can't detect screens. Use Chrome or Edge, or open the windows and drag them to the projectors yourself. |
| Only "Current screen" in the list | Click **Detect screens** and allow the permission. Check both projectors are set to **Extend**, not mirror. |
| A window opened on the laptop screen | Drag it onto the projector, then click it to go full screen. |
| Clicking the window doesn't go full screen | The first click may only select the window. Click again. |
| Things move twice as fast as expected | You're changing variables inside `drawOnScreens`. Move that code above it. |
| `Projection: ... must be a number above 0` | One of the required options is missing or not a number. Check the spelling. |
| `p5.registerAddon is not a function` | You're using p5.js 1.x. Switch to p5.js 2.x. |
