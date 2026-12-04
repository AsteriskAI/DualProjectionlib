function ProjectionScreens(p5, fn, lifecycles) {
  const PANEL_ID = "dualprojection-panel";
  const MAX_DENSITY = 10000;
  const LAYOUTS = {
    vertical: { keys: ["wall", "floor"], labels: ["Wall", "Floor"] },
    horizontal: { keys: ["left", "right"], labels: ["Left", "Right"] },
  };

  let popupAlertShown = false;

  let screenDetails = null;
  let screenDetailsRequested = false;

  let activePanel = null;

  function availableScreens() {
    if (screenDetails && screenDetails.screens && screenDetails.screens.length) {
      return screenDetails.screens;
    }
    return null;
  }

  function screenKey(screen) {
    return screen.left + "," + screen.top + "," + screen.width + "," + screen.height;
  }

  function onScreensChange() {
    if (activePanel && document.body.contains(activePanel)) {
      fillScreenSelects(activePanel);
      updatePanel(activePanel);
    }
  }

  async function requestScreenDetails(panel) {
    if (screenDetailsRequested) return;
    screenDetailsRequested = true;
    if (typeof window.getScreenDetails !== "function") return;
    try {
      screenDetails = await window.getScreenDetails();

      if (
        screenDetails &&
        typeof screenDetails.addEventListener === "function" &&
        !screenDetails._dualProjectionListening
      ) {
        screenDetails.addEventListener("screenschange", onScreensChange);
        screenDetails._dualProjectionListening = true;
      }
    } catch (error) {
      console.warn("Projection: screen details unavailable, using the current screen.", error);
      screenDetails = null;
    }
    if (document.body.contains(panel)) {
      fillScreenSelects(panel);
      updatePanel(panel);
    }
  }

  function screenLabel(screen, index) {
    let label = screen.label || "Screen " + (index + 1);
    label += " (" + screen.width + "x" + screen.height + ")";
    if (screen.isPrimary) label += " primary";
    return label;
  }

  function fillScreenSelects(panel) {
    const list = availableScreens();
    for (const dimension of panel._keys) {
      const select = panel._controls[dimension].select;
      const previous = select.value;
      select.innerHTML = "";
      if (list) {
        list.forEach(function (screen, index) {
          const option = document.createElement("option");
          option.value = screenKey(screen);
          option.textContent = screenLabel(screen, index);
          select.appendChild(option);
        });
      } else {
        const option = document.createElement("option");
        option.value = "current";
        option.textContent = "Current screen";
        select.appendChild(option);
      }
      if ([...select.options].some((o) => o.value === previous)) {
        select.value = previous;
      } else if (previous && previous !== "current") {
        select.selectedIndex = 0;
        panel._notes[dimension] = "screen removed, using first";
      } else if (list && dimension === panel._keys[1] && list.length > 1) {
        select.value = screenKey(list[1]);
      }
    }
  }

  function selectedScreen(panel, dimension) {
    const list = availableScreens();
    const value = panel._controls[dimension].select.value;
    if (!list || value === "current") return null;
    return list.find((screen) => screenKey(screen) === value) ?? null;
  }

  function isOpen(surface) {
    return !!(surface && surface.popup && !surface.popup.closed);
  }

  function updatePanel(panel) {
    const screens = panel._sketch._screens;
    if (!screens) return;
    const [first, second] = panel._keys;
    let anyOpen = false;
    const firstValue = panel._controls[first].select.value;
    const sameScreen = firstValue !== "" && firstValue === panel._controls[second].select.value;
    panel._keys.forEach(function (dimension, index) {
      const surface = screens[dimension];
      const controls = panel._controls[dimension];
      if (surface.popup && surface.popup.closed) {
        surface.context = null;
      }
      let status;
      if (isOpen(surface)) {
        anyOpen = true;
        controls.button.textContent = "Focus";
        status = "open on " + (surface.screenName || "current screen");
      } else {
        controls.button.textContent = surface.popup ? "Reopen" : "Open";
        status = "closed";
      }
      const notes = [];
      if (sameScreen) {
        notes.push("same screen as " + panel._labels[1 - index].toLowerCase());
      }
      if (panel._notes[dimension]) notes.push(panel._notes[dimension]);
      controls.status.textContent = notes.length ? status + " (" + notes.join("; ") + ")" : status;
    });
    if (!anyOpen && panel._timer) {
      clearInterval(panel._timer);
      panel._timer = null;
    }
  }

  function startPolling(panel) {
    if (panel._timer) return;
    panel._timer = setInterval(function () {
      if (!document.body.contains(panel)) {
        clearInterval(panel._timer);
        panel._timer = null;
        return;
      }
      updatePanel(panel);
    }, 500);
  }

  function removeControlPanel() {
    const panels = [document.getElementById(PANEL_ID), activePanel];
    for (const panel of panels) {
      if (!panel) continue;
      if (panel._timer) {
        clearInterval(panel._timer);
        panel._timer = null;
      }
      panel.remove();
    }
    activePanel = null;
  }

  function injectStyles() {
    if (document.getElementById("dualprojection-style")) return;
    const style = document.createElement("style");
    style.id = "dualprojection-style";
    style.textContent = `
      .dp-panel {
        position: fixed; right: 12px; top: 12px; z-index: 1000;
        width: 310px; padding: 14px; box-sizing: border-box;
        background: #ffffff; color: #111111; border-radius: 4px;
        border: 1px solid #dddddd;
        font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
      }
      .dp-title { font-weight: 600; margin-bottom: 12px; }
      .dp-row { display: flex; align-items: center; gap: 6px; margin: 8px 0; flex-wrap: wrap; }
      .dp-label { width: 40px; color: #666666; }
      .dp-select {
        flex: 1; min-width: 0; padding: 4px; border-radius: 3px;
        background: #ffffff; color: #111111; border: 1px solid #cccccc;
        font: inherit;
      }
      .dp-btn {
        padding: 4px 10px; border-radius: 3px; cursor: pointer;
        background: #111111; color: #ffffff; border: 1px solid #111111; font: inherit;
      }
      .dp-btn:hover { background: #333333; }
      .dp-btn:disabled { opacity: 0.35; cursor: default; }
      .dp-ghost { background: #ffffff; color: #111111; border: 1px solid #cccccc; }
      .dp-ghost:hover { background: #f4f4f4; }
      .dp-wide { width: 100%; margin-bottom: 4px; }
      .dp-status { width: 100%; padding-left: 46px; font-size: 12px; color: #777777; box-sizing: border-box; }
    `;
    document.head.appendChild(style);
  }

  function makeControlPanel(sketch) {
    removeControlPanel();

    for (const button of document.querySelectorAll("button[data-dualprojection]")) {
      button.remove();
    }

    injectStyles();
    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.className = "dp-panel";
    const title = document.createElement("div");
    title.className = "dp-title";
    title.textContent = "Projection";
    panel.appendChild(title);
    panel._sketch = sketch;
    panel._keys = sketch._screens.keys;
    panel._labels = sketch._screens.labels;
    panel._controls = {};
    panel._notes = {};
    panel._timer = null;

    const detect = document.createElement("button");
    detect.textContent = "Detect screens";
    detect.className = "dp-btn dp-ghost dp-wide";
    detect.onclick = function () {
      screenDetailsRequested = false;
      requestScreenDetails(panel);
    };
    if (typeof window.getScreenDetails !== "function") detect.disabled = true;
    panel.appendChild(detect);

    panel._keys.forEach(function (dimension, index) {
      panel._notes[dimension] = "";

      const row = document.createElement("div");
      row.className = "dp-row";

      const name = document.createElement("span");
      name.className = "dp-label";
      name.textContent = panel._labels[index];

      const select = document.createElement("select");
      select.className = "dp-select";
      select.onchange = function () {
        panel._notes[dimension] = "";
        updatePanel(panel);
      };
      const button = document.createElement("button");
      button.className = "dp-btn";
      button.textContent = "Open";

      const status = document.createElement("span");
      status.className = "dp-status";
      status.textContent = "closed";

      button.onclick = function () {
        const surface = sketch._screens && sketch._screens[dimension];
        if (!surface) return;
        if (isOpen(surface)) {
          surface.popup.focus();
          return;
        }

        openDimensionWindow(sketch, dimension, selectedScreen(panel, dimension));
        updatePanel(panel);
        if (isOpen(surface)) startPolling(panel);
      };

      row.appendChild(name);
      row.appendChild(select);
      row.appendChild(button);
      row.appendChild(status);
      panel.appendChild(row);
      panel._controls[dimension] = { select, button, status };
    });

    document.body.appendChild(panel);
    activePanel = panel;
    fillScreenSelects(panel);
    updatePanel(panel);
    return panel;
  }

  function openDimensionWindow(sketch, dimension, screen) {
    const screens = sketch._screens;
    const dimensionCanvas = screens[dimension].buffer.elt;

    let features = "width=800,height=600";
    let screenName = "current screen";
    if (screen) {
      features =
        "left=" + screen.left +
        ",top=" + screen.top +
        ",width=" + screen.width +
        ",height=" + screen.height;
      const list = availableScreens();
      screenName = screen.label || "screen " + (list ? list.indexOf(screen) + 1 : "?");
    }

    const popup = window.open("", dimension, features);
    if (!popup) {
      if (!popupAlertShown) {
        popupAlertShown = true;
        alert("Projection: the browser blocked the projection window. Allow popups for this page.");
      } else {
        console.warn("Projection: the browser blocked the " + dimension + " window.");
      }
      return;
    }

    popup.document.title = dimension;
    popup.document.body.innerHTML = "";
    popup.document.body.style.margin = "0";
    popup.document.body.style.background = "black";

    const popupCanvas = popup.document.createElement("canvas");
    popupCanvas.width = dimensionCanvas.width;
    popupCanvas.height = dimensionCanvas.height;
    popupCanvas.style.width = "100vw";
    popupCanvas.style.height = "100vh";
    popupCanvas.style.display = "block";
    popupCanvas.style.objectFit = "contain";
    popup.document.body.appendChild(popupCanvas);

    const message = popup.document.createElement("div");
    message.textContent = "Click anywhere to go fullscreen (" + dimension + ")";
    message.style.position = "fixed";
    message.style.top = "10px";
    message.style.left = "10px";
    message.style.color = "white";
    message.style.font = "16px sans-serif";
    message.style.background = "rgba(0,0,0,0.7)";
    message.style.padding = "6px 10px";
    popup.document.body.appendChild(message);

    popup.document.addEventListener("fullscreenchange", function () {
      if (popup.document.fullscreenElement) {
        message.remove();
      } else {
        message.textContent = "Click again to go fullscreen (" + dimension + ")";
      }
    });

    popup.document.body.addEventListener("click", async function () {
      try {
        await popup.document.documentElement.requestFullscreen();
      } catch (error) {
        message.textContent = "Fullscreen blocked (" + error.name + "). Click again (" + dimension + ")";
        console.warn("Projection: fullscreen blocked for " + dimension, error);
      }
    });

    setTimeout(function () {
      if (!popup.closed && !popup.document.hasFocus()) {
        message.textContent = "Click here once to activate, then again to go fullscreen (" + dimension + ")";
      }
    }, 300);

    screens[dimension].popup = popup;
    screens[dimension].context = popupCanvas.getContext("2d");
    screens[dimension].screenName = screenName;

    screens[dimension]._lastPopupDraw = -Infinity;
  }

  function releaseScreens(screens) {
    if (!screens) return;
    for (const dimension of screens.keys) {
      const surface = screens[dimension];
      if (!surface) continue;
      if (surface.popup) {
        try {
          if (!surface.popup.closed) surface.popup.close();
        } catch (error) {}
      }
      surface.popup = null;
      surface.context = null;
      if (surface.buffer && typeof surface.buffer.remove === "function") {
        surface.buffer.remove();
      }
    }
  }

  function checkPositiveNumber(configuration, parameter) {
    const value = configuration[parameter];
    if (typeof value !== "number" || !Number.isFinite(value) || !(value > 0)) {
      throw new Error("Projection: " + parameter + " must be a number above 0, but got " + value);
    }
  }

  function makeSurface(x, y, width, height, buffer, densityX, densityY) {
    return {
      left: x,
      right: x + width,
      top: y,
      bottom: y + height,
      centerX: x + width / 2,
      centerY: y + height / 2,
      width: width,
      height: height,
      buffer: buffer,
      densityX: densityX,
      densityY: densityY,
    };
  }

  fn.config = function (configuration) {
    configuration = configuration ?? {};

    const layoutName = configuration.Layout ?? "vertical";
    const layout = LAYOUTS[layoutName];
    if (!layout) {
      throw new Error('Projection: Layout must be "vertical" or "horizontal", but got ' + layoutName);
    }
    const horizontal = layoutName === "horizontal";
    const [a, b] = layout.labels;

    for (const parameter of [a + "Width", a + "Height", b + "Width", b + "Height"]) {
      checkPositiveNumber(configuration, parameter);
    }

    const densityParameters = [
      a + "PixelDensityX",
      a + "PixelDensityY",
      b + "PixelDensityX",
      b + "PixelDensityY",
    ];
    for (const parameter of densityParameters) {
      checkPositiveNumber(configuration, parameter);
      if (configuration[parameter] > MAX_DENSITY) {
        throw new Error(
          "Projection: " + parameter + " must be at most " + MAX_DENSITY +
            " px/m, but got " + configuration[parameter]
        );
      }
    }

    const popupFPS = configuration.PopupFPS ?? 30;
    if (typeof popupFPS !== "number" || !Number.isFinite(popupFPS) || popupFPS < 1 || popupFPS > 60) {
      throw new Error("Projection: PopupFPS must be a number between 1 and 60, but got " + popupFPS);
    }

    const widthA = configuration[a + "Width"];
    const heightA = configuration[a + "Height"];
    const widthB = configuration[b + "Width"];
    const heightB = configuration[b + "Height"];

    const debug = configuration.Debug ?? false;
    const squarePixels = configuration.SquarePixels ?? true;
    const previewScale = configuration.PreviewScale ?? 60;
    const difference = horizontal ? Math.abs(heightA - heightB) : Math.abs(widthA - widthB);
    const offset = configuration.Offset ?? difference / 2;

    if (!Number.isFinite(offset)) {
      throw new Error("Projection: Offset must be a number in meters, but got " + offset);
    }

    if (offset < 0 || offset > difference) {
      const meaning = horizontal
        ? "how many meters the shorter surface sits down from the taller surface's top edge"
        : "how many meters the narrower surface sits in from the wider surface's left edge";
      throw new Error(
        "Projection: Offset is " + meaning + ". It must be between 0 and " +
          difference + ", but got " + offset
      );
    }

    let xA, yA, xB, yB;
    if (horizontal) {
      xA = 0;
      xB = widthA;
      if (heightA >= heightB) {
        yA = 0;
        yB = offset;
      } else {
        yA = offset;
        yB = 0;
      }
    } else {
      yA = 0;
      yB = heightA;
      if (widthA >= widthB) {
        xA = 0;
        xB = offset;
      } else {
        xA = offset;
        xB = 0;
      }
    }

    const seam = horizontal ? widthA : heightA;

    const requested = densityParameters.map((parameter) => configuration[parameter]);

    let densityAX, densityAY, densityBX, densityBY;

    if (squarePixels) {
      const S = Math.min(...requested);
      const largest = Math.max(...requested);
      if (largest / S > 1.02) {
        console.warn(
          "Projection: pixel densities differ by more than 2% (" +
            requested.map((d) => d.toFixed(1)).join(", ") +
            " px/m). Using one shared scale S = " +
            S.toFixed(3) +
            " px/m on both axes of both surfaces so angles and sizes match across the seam. Pass SquarePixels: false to use the per-axis densities."
        );
      }
      densityAX = densityAY = densityBX = densityBY = S;
    } else {
      [densityAX, densityAY, densityBX, densityBY] = requested;
    }

    releaseScreens(this._screens);
    removeControlPanel();

    const bufferA = this.createGraphics(
      Math.round(densityAX * widthA),
      Math.round(densityAY * heightA)
    );
    const bufferB = this.createGraphics(
      Math.round(densityBX * widthB),
      Math.round(densityBY * heightB)
    );
    bufferA.background(0);
    bufferB.background(0);

    const totalWidth = horizontal ? widthA + widthB : Math.max(widthA, widthB);
    const totalHeight = horizontal ? Math.max(heightA, heightB) : heightA + heightB;
    this.createCanvas(totalWidth * previewScale, totalHeight * previewScale);

    const result = {
      layout: layoutName,
      keys: layout.keys,
      labels: layout.labels,
      seam: seam,
      previewScale: previewScale,
      debug: debug,
    };
    result[layout.keys[0]] = makeSurface(xA, yA, widthA, heightA, bufferA, densityAX, densityAY);
    result[layout.keys[1]] = makeSurface(xB, yB, widthB, heightB, bufferB, densityBX, densityBY);

    this._screens = result;
    this._projectionPopupInterval = 1000 / popupFPS;
    makeControlPanel(this);
    return result;
  };

  fn.drawOnScreens = function (callback) {
    if (!this._screens) {
      throw new Error("Projection: call config() before drawOnScreens()");
    }
    for (const dimension of this._screens.keys) {
      const surface = this._screens[dimension];
      surface.buffer.push();
      surface.buffer.scale(surface.densityX, surface.densityY);
      surface.buffer.translate(-surface.left, -surface.top);
      callback(surface.buffer);
      surface.buffer.pop();
    }
  };

  fn.destroyProjection = function () {
    removeControlPanel();
    releaseScreens(this._screens);
    this._screens = null;
  };

  fn.projectionMouse = function () {
    const screens = this._screens;
    if (!screens) return null;
    const mx = this.mouseX;
    const my = this.mouseY;
    if (
      typeof mx !== "number" || typeof my !== "number" ||
      mx < 0 || my < 0 || mx >= this.width || my >= this.height
    ) {
      return null;
    }
    const x = mx / screens.previewScale;
    const y = my / screens.previewScale;
    let surface = null;
    for (const dimension of screens.keys) {
      const s = screens[dimension];
      if (x >= s.left && x < s.right && y >= s.top && y < s.bottom) {
        surface = dimension;
        break;
      }
    }
    return { x: x, y: y, surface: surface };
  };

  function drawDebugOverlay(context, label) {
    const w = context.canvas.width;
    const h = context.canvas.height;
    context.save();
    context.strokeStyle = "rgb(255,0,0)";
    context.lineWidth = 4;
    context.strokeRect(2, 2, w - 4, h - 4);
    context.fillStyle = "rgb(255,0,0)";
    context.font = "24px sans-serif";
    context.textBaseline = "alphabetic";
    context.fillText(label, 12, 32);
    context.restore();
  }

  function projectionPostdraw() {
    if (!this._screens) return;

    const screens = this._screens;
    const previewScale = screens.previewScale;
    const now = performance.now();
    const interval = this._projectionPopupInterval ?? 1000 / 30;

    for (const dimension of screens.keys) {
      const surface = screens[dimension];
      this.image(
        surface.buffer,
        surface.left * previewScale,
        surface.top * previewScale,
        surface.width * previewScale,
        surface.height * previewScale
      );
    }

    for (const dimension of screens.keys) {
      const surface = screens[dimension];
      if (surface.popup && !surface.popup.closed && surface.context) {
        if (now - (surface._lastPopupDraw ?? -Infinity) >= interval) {
          surface._lastPopupDraw = now;
          surface.context.drawImage(surface.buffer.elt, 0, 0);
          if (screens.debug) {
            drawDebugOverlay(surface.context, dimension.toUpperCase());
          }
        }
      } else if (surface.popup && surface.popup.closed) {
        surface.context = null;
      }
    }
  }

  const previousPostdraw = lifecycles.postdraw;
  lifecycles.postdraw = function () {
    if (typeof previousPostdraw === "function") previousPostdraw.call(this);
    projectionPostdraw.call(this);
  };

  const previousRemove = lifecycles.remove;
  lifecycles.remove = function () {
    if (typeof previousRemove === "function") previousRemove.call(this);
    if (this._screens) this.destroyProjection();
  };
}

p5.registerAddon(ProjectionScreens);
