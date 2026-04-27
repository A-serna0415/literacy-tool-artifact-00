// -----------------------------------------------------------------------------
// GLOBAL CONFIGURATION
// This section defines the case order, file paths, 3D box scale, camera limits,
// and fallback text used when a case does not yet have final information.
// -----------------------------------------------------------------------------
const CASE_ORDER = ["text", "image", "media"];
const CASE_FILES = {
  text: "assets/cases/text.json",
  image: "assets/cases/image.json",
  media: "assets/cases/media.json",
};
const BOX_SIZE = 360;
const ZOOM_MIN = 0.55;
const ZOOM_MAX = 3;
const CAMERA_FOV = Math.PI / 3.2;
const CAMERA_NEAR = 1;
const CAMERA_FAR = 5000;
const LEFT_INFO_PLACEHOLDERS = {
  text: [
    {
      title: "Input(s):",
      placeholder: "[ placeholder for text prompts ]",
    },
    {
      title: "Output(s):",
      placeholder: "[ placeholder for fabricated answers ]",
    },
    {
      title: "Glitch Type:",
      placeholder: "[ placeholder for semantic hallucination ]",
    },
    {
      title: "Why?",
      placeholder: "[ placeholder for confident wrongness ]",
    },
    {
      title: "How to See the Glitch",
      placeholder: "[ placeholder for source verification cues ]",
    },
  ],
  image: [
    {
      title: "Input(s):",
      placeholder: "[ placeholder for image fragments ]",
    },
    {
      title: "Output(s):",
      placeholder: "[ placeholder for cropped or misread visual cues ]",
    },
    {
      title: "Glitch Type:",
      placeholder: "[ placeholder for classification bias ]",
    },
    {
      title: "Why?",
      placeholder: "[ placeholder for inherited visual standards ]",
    },
    {
      title: "How to See the Glitch",
      placeholder: "[ placeholder for reading the crop critically ]",
    },
  ],
  media: [
    {
      title: "Input(s):",
      placeholder: "[ placeholder for media source or synthetic asset ]",
    },
    {
      title: "Output(s):",
      placeholder: "[ placeholder for credibility cues and image states ]",
    },
    {
      title: "Glitch Type:",
      placeholder: "[ placeholder for verification failure ]",
    },
    {
      title: "Why?",
      placeholder: "[ placeholder for trust assigned through appearance ]",
    },
    {
      title: "How to See the Glitch",
      placeholder: "[ placeholder for provenance checks ]",
    },
  ],
};

// -----------------------------------------------------------------------------
// RUNTIME STATE
// These objects store loaded JSON data, loaded images, UI state, camera motion,
// and direct references to HTML elements that live outside the p5 canvas.
// -----------------------------------------------------------------------------
let CASES = {};
let caseScenes = {};
let caseAssets = {
  image: {},
  media: {},
};

let myFont;
let hoveredId = "";
let uiDirty = true;

const appState = {
  hasEntered: false,
  leftInfoOpen: true,
  imagePreview: {
    // The image preview behaves like a tiny gallery: one active index plus a list of items.
    open: false,
    currentIndex: 0,
    items: [],
  },
  activeCase: "text",
  infoOpen: true,
  // Current camera rotation around the cube.
  rotX: 0,
  rotY: 0,
  // Target rotation values let drag motion feel smooth instead of snapping instantly.
  targetRotX: 0,
  targetRotY: 0,
  // Screen-space offset used when the user pans the scene.
  centerX: 0,
  centerY: 0,
  targetCenterX: 0,
  targetCenterY: 0,
  panX: 0,
  panY: 0,
  // Drag offsets and velocities create a light inertial feel after the pointer is released.
  dragRotX: 0,
  dragRotY: 0,
  rotVelX: 0,
  rotVelY: 0,
  panVelX: 0,
  panVelY: 0,
  // Zoom is stored separately so the camera can ease toward a target distance.
  zoom: 1,
  targetZoom: 1,
  // These fields help us distinguish a click on an entity from a drag on the camera.
  dragMode: "",
  pointerTravel: 0,
  pressHoveredId: "",
};

const refs = {
  // These DOM references drive the HTML/CSS interface wrapped around the p5 canvas.
  landingScreen: document.getElementById("landing-screen"),
  startButton: document.getElementById("start-button"),
  leftInfoHud: document.getElementById("left-info-hud"),
  leftInfoPanel: document.getElementById("left-info-panel"),
  leftInfoToggle: document.getElementById("left-info-toggle"),
  imagePreview: document.getElementById("image-preview"),
  imagePreviewClose: document.getElementById("image-preview-close"),
  imagePreviewLabel: document.getElementById("image-preview-label"),
  imagePreviewCounter: document.getElementById("image-preview-counter"),
  imagePreviewImage: document.getElementById("image-preview-image"),
  imagePreviewPrev: document.getElementById("image-preview-prev"),
  imagePreviewNext: document.getElementById("image-preview-next"),
  siteStatus: document.getElementById("site-status"),
  zoomHudValue: document.getElementById("zoom-hud-value"),
  zoomHudFill: document.getElementById("zoom-hud-fill"),
  zoomHudHandle: document.getElementById("zoom-hud-handle"),
  caseSheet: document.getElementById("case-sheet"),
  infoToggle: document.getElementById("info-toggle"),
  infoPanel: document.getElementById("info-panel"),
  infoKicker: document.getElementById("info-kicker"),
  infoTitle: document.getElementById("info-title"),
  infoBody: document.getElementById("info-body"),
  caseHud: document.getElementById("case-hud"),
};

// -----------------------------------------------------------------------------
// APP BOOTSTRAP
// p5 calls `preload` first, then `setup`, then `draw` every frame.
// -----------------------------------------------------------------------------
function preload() {
  // The draft sketch used this font, so we keep it as a visible link to the original experiment.
  myFont = loadFont("assets/RobotoMono-ExtraLight.ttf");

  // Each case is stored as JSON so content stays separate from rendering logic.
  for (const caseKey of CASE_ORDER) {
    CASES[caseKey] = loadJSON(CASE_FILES[caseKey]);
  }
}

function setup() {
  // The main scene is rendered in WEBGL because the cube and all case objects live in 3D space.
  const canvas = createCanvas(windowWidth, windowHeight, WEBGL);
  canvas.parent("canvas-host");

  textFont(myFont);
  applySceneCamera();

  // Each case gets its own scene class so the sketch file stays focused on app orchestration.
  caseScenes = {
    text: new TextCaseScene(CASES.text, BOX_SIZE, appState),
    image: new ImageCaseScene(CASES.image, caseAssets.image),
    media: new MediaCaseScene(CASES.media, caseAssets.media),
  };

  // `init` lets every scene build its internal nodes, fragments, or panels before drawing begins.
  for (const caseKey of CASE_ORDER) {
    caseScenes[caseKey].init();
  }

  loadCaseImageAssets();
  loadCaseMediaAssets();
  bindUI();
  syncAppShellState();
  syncViewToCase(true);
  renderUI();
}

// -----------------------------------------------------------------------------
// ASSET LOADING
// These helpers load case-specific images and hand them to the scene classes.
// -----------------------------------------------------------------------------
function loadCaseImageAssets() {
  const fragmentSpecs = getCaseCollection(CASES.image?.fragmentSpecs);

  for (const fragment of fragmentSpecs) {
    loadImage(
      fragment.assetPath,
      (image) => {
        // We cache images by fragment id so hover, preview, and rendering all reuse the same asset.
        caseAssets.image[fragment.id] = image;
        caseScenes.image.setAssets(caseAssets.image);
        requestUIRender();
      },
      () => {
        console.warn(`Could not load image fragment: ${fragment.assetPath}`);
      }
    );
  }
}

function loadCaseMediaAssets() {
  const mediaPanel = CASES.media?.mediaPanel;
  const assetPaths = getCaseCollection(mediaPanel?.assetPaths);
  const fallbackPath = mediaPanel?.assetPath ? [mediaPanel.assetPath] : [];
  const panelPaths = assetPaths.length ? assetPaths : fallbackPath;

  if (!panelPaths.length || !mediaPanel?.id) {
    return;
  }

  // The media case keeps an ordered array because one panel can cycle through multiple images.
  caseAssets.media[mediaPanel.id] = new Array(panelPaths.length);

  for (const [index, assetPath] of panelPaths.entries()) {
    loadImage(
      assetPath,
      (image) => {
        caseAssets.media[mediaPanel.id][index] = image;
        caseScenes.media.setAssets(caseAssets.media);
        requestUIRender();
      },
      () => {
        console.warn(`Could not load media panel image: ${assetPath}`);
      }
    );
  }
}

function getCaseCollection(value) {
  // Some data is stored as arrays and some as objects, so this normalizes both into one iterable list.
  if (Array.isArray(value)) {
    return value;
  }

  if (value && typeof value === "object") {
    return Object.values(value);
  }

  return [];
}

// -----------------------------------------------------------------------------
// MAIN DRAW LOOP
// This is the heartbeat of the whole interface: update motion, update hover,
// draw the cube scene, then refresh the HTML UI when needed.
// -----------------------------------------------------------------------------
function draw() {
  background(0);

  updateViewMotion();
  applySceneCamera();
  const activeScene = getActiveScene();
  activeScene.update();
  updateHover(activeScene.getEntities());
  updateZoomHud();

  push();
  translate(appState.centerX, appState.centerY, 0);
  rotateX(appState.rotX);
  rotateY(appState.rotY);

  drawWireframeBox(BOX_SIZE);
  activeScene.draw(hoveredId);

  pop();

  if (uiDirty) {
    renderUI();
  }
}

function windowResized() {
  // When the browser size changes, both the WebGL canvas and the case view targets must be recalculated.
  resizeCanvas(windowWidth, windowHeight);
  applySceneCamera();
  syncViewToCase(true);
  requestUIRender();
}

// -----------------------------------------------------------------------------
// CAMERA SETUP
// These helpers convert the current zoom value into a perspective camera.
// -----------------------------------------------------------------------------
function applySceneCamera() {
  const aspectRatio = width / height;
  const cameraDistance = getCameraDistance();

  // A perspective camera makes the cube behave like a real volume instead of a flat diagram.
  perspective(CAMERA_FOV, aspectRatio, CAMERA_NEAR, CAMERA_FAR);
  camera(0, 0, cameraDistance, 0, 0, 0, 0, 1, 0);
}

function getCameraDistance() {
  // Increasing zoom lowers the camera distance so the cube feels closer.
  return ((height / 2) / Math.tan(CAMERA_FOV / 2)) / appState.zoom;
}

// -----------------------------------------------------------------------------
// KEYBOARD INPUT
// Keyboard shortcuts control entry, case changes, info visibility, and reset.
// -----------------------------------------------------------------------------
function keyPressed() {
  if (!appState.hasEntered) {
    if (keyCode === ENTER || keyCode === RETURN || key === " ") {
      startExperience();
      return false;
    }

    return;
  }

  if (appState.imagePreview.open) {
    if (keyCode === ESCAPE) {
      closeImagePreview();
      return false;
    }

    if (keyCode === RIGHT_ARROW) {
      shiftImagePreview(1);
      return false;
    }

    if (keyCode === LEFT_ARROW) {
      shiftImagePreview(-1);
      return false;
    }
  }

  // Arrow keys let us move through cases without adding more visible controls.
  if (keyCode === RIGHT_ARROW) {
    cycleCase(1);
  } else if (keyCode === LEFT_ARROW) {
    cycleCase(-1);
  } else if (key === "i" || key === "I") {
    toggleInfoPanel();
  } else if (key === "r" || key === "R") {
    resetCameraControls();
  }
}

// -----------------------------------------------------------------------------
// DOM EVENT BINDING
// HTML buttons are managed here instead of inside draw so listeners are only attached once.
// -----------------------------------------------------------------------------
function bindUI() {
  refs.infoToggle.addEventListener("click", toggleInfoPanel);
  refs.caseHud.addEventListener("click", handleCaseHudClick);
  refs.startButton.addEventListener("click", startExperience);
  refs.leftInfoToggle.addEventListener("click", toggleLeftInfoHud);
  refs.imagePreviewClose.addEventListener("click", closeImagePreview);
  refs.imagePreviewPrev.addEventListener("click", () => shiftImagePreview(-1));
  refs.imagePreviewNext.addEventListener("click", () => shiftImagePreview(1));
  refs.imagePreview.addEventListener("click", handleImagePreviewClick);
}

function startExperience() {
  if (appState.hasEntered) {
    return;
  }

  appState.hasEntered = true;
  syncAppShellState();
  refs.startButton.blur();
  requestUIRender();
}

function syncAppShellState() {
  // The body class is the switch that reveals the live interface after the landing screen.
  document.body.classList.toggle("is-entered", appState.hasEntered);
  syncLeftInfoHud();
}

function syncLeftInfoHud() {
  refs.leftInfoHud.classList.toggle("is-open", appState.leftInfoOpen);
  refs.leftInfoToggle.setAttribute("aria-expanded", String(appState.leftInfoOpen));
}

function toggleLeftInfoHud() {
  appState.leftInfoOpen = !appState.leftInfoOpen;
  syncLeftInfoHud();
}

function handleCaseHudClick(event) {
  const button = event.target.closest("[data-case-key]");
  if (!button) {
    return;
  }

  setActiveCase(button.dataset.caseKey);
}

function toggleInfoPanel() {
  appState.infoOpen = !appState.infoOpen;
  syncViewToCase(false);
  requestUIRender();
}

function cycleCase(direction) {
  const currentIndex = CASE_ORDER.indexOf(appState.activeCase);
  const nextIndex = (currentIndex + direction + CASE_ORDER.length) % CASE_ORDER.length;
  setActiveCase(CASE_ORDER[nextIndex]);
}

function setActiveCase(caseKey) {
  if (!CASES[caseKey]) {
    return;
  }

  // Switching cases should also clear previews and hover labels from the previous case.
  closeImagePreview();
  appState.activeCase = caseKey;
  hoveredId = "";
  syncViewToCase(false);
  requestUIRender();
}

function handleImagePreviewClick(event) {
  if (event.target === refs.imagePreview) {
    closeImagePreview();
  }
}

function openImagePreview(preview) {
  const items = Array.isArray(preview.items) && preview.items.length
    ? preview.items.filter((item) => item?.src)
    : preview.src
      ? [{ label: preview.label || "", src: preview.src }]
      : [];

  if (!items.length) {
    return;
  }

  // Clamp the requested index so the gallery always opens on a valid image.
  const currentIndex = clampValue(
    Number.isInteger(preview.currentIndex) ? preview.currentIndex : 0,
    0,
    items.length - 1
  );

  appState.imagePreview.open = true;
  appState.imagePreview.items = items;
  appState.imagePreview.currentIndex = currentIndex;
  syncImagePreview();
}

function closeImagePreview() {
  if (!appState.imagePreview.open && !appState.imagePreview.items.length) {
    return;
  }

  appState.imagePreview.open = false;
  appState.imagePreview.currentIndex = 0;
  appState.imagePreview.items = [];
  syncImagePreview();
}

function shiftImagePreview(direction) {
  if (!appState.imagePreview.open || appState.imagePreview.items.length < 2) {
    return;
  }

  // The preview is intentionally finite: arrows stop at the first and last image instead of looping.
  const nextIndex = clampValue(
    appState.imagePreview.currentIndex + direction,
    0,
    appState.imagePreview.items.length - 1
  );

  if (nextIndex === appState.imagePreview.currentIndex) {
    return;
  }

  appState.imagePreview.currentIndex = nextIndex;
  syncImagePreview();
}

function getActiveImagePreviewItem() {
  return appState.imagePreview.items[appState.imagePreview.currentIndex] || null;
}

function syncImagePreview() {
  const currentItem = getActiveImagePreviewItem();
  const isOpen = appState.imagePreview.open && Boolean(currentItem?.src);
  const hasPrevious = appState.imagePreview.currentIndex > 0;
  const hasNext = appState.imagePreview.currentIndex < appState.imagePreview.items.length - 1;

  // This keeps the HTML overlay in sync with the JavaScript state every time the gallery changes.
  refs.imagePreview.classList.toggle("is-open", isOpen);
  refs.imagePreview.setAttribute("aria-hidden", String(!isOpen));
  refs.imagePreviewLabel.textContent = currentItem?.label || "";
  refs.imagePreviewCounter.textContent = isOpen
    ? `${appState.imagePreview.currentIndex + 1} / ${appState.imagePreview.items.length}`
    : "";
  refs.imagePreviewImage.src = currentItem?.src || "";
  refs.imagePreviewImage.alt = currentItem?.label || "Image preview";
  refs.imagePreviewPrev.disabled = !hasPrevious;
  refs.imagePreviewNext.disabled = !hasNext;
}

// -----------------------------------------------------------------------------
// MOUSE INPUT
// Left click rotates, middle click pans, wheel zooms, and click-release can
// trigger scene-specific interaction when the pointer did not travel far.
// -----------------------------------------------------------------------------
function mousePressed(event) {
  if (!canControlCamera(event)) {
    return;
  }

  // We store the hovered id on press so the click still resolves correctly after a tiny drag.
  appState.pointerTravel = 0;
  appState.pressHoveredId = hoveredId;

  if (isMiddleMouse(event)) {
    appState.dragMode = "pan";
    return false;
  }

  if (isLeftMouse(event)) {
    appState.dragMode = "rotate";
    return false;
  }
}

function mouseDragged(event) {
  if (!canControlCamera(event)) {
    return;
  }

  appState.pointerTravel += dist(0, 0, movedX, movedY);

  if (isMiddleMouse(event)) {
    // Middle-dragging moves the cube in screen space without changing its orientation.
    const deltaPanX = movedX;
    const deltaPanY = movedY;

    appState.panX += deltaPanX;
    appState.panY += deltaPanY;
    appState.panVelX = deltaPanX;
    appState.panVelY = deltaPanY;
    syncViewToCase(false);
    applyCurrentViewImmediately();
    return false;
  }

  if (!isLeftMouse(event)) {
    return;
  }

  // Horizontal drag now follows the cursor direction so right-drag turns the cube right.
  const deltaRotY = movedX * 0.01;
  const deltaRotX = -movedY * 0.01;

  appState.dragRotY += deltaRotY;
  appState.dragRotX = clampValue(appState.dragRotX + deltaRotX, -1.2, 1.2);
  appState.rotVelY = deltaRotY;
  appState.rotVelX = deltaRotX;
  syncViewToCase(false);
  applyCurrentViewImmediately();
  return false;
}

function mouseReleased(event) {
  const releasedLeftButton = event?.button === 0 || appState.dragMode === "rotate";
  const wasClick =
    releasedLeftButton && appState.pointerTravel < 8 && Boolean(appState.pressHoveredId);
  const clickedEntityId = appState.pressHoveredId;

  appState.dragMode = "";
  appState.pointerTravel = 0;
  appState.pressHoveredId = "";

  if (wasClick) {
    handleScenePointerClick(clickedEntityId);
  }
}

function mouseWheel(event) {
  if (!canControlCamera(event)) {
    return;
  }

  // Exponential wheel scaling keeps zoom smooth on both mice and trackpads.
  const zoomFactor = Math.exp(-event.deltaY * 0.0015);
  appState.targetZoom = clampValue(appState.targetZoom * zoomFactor, ZOOM_MIN, ZOOM_MAX);
  return false;
}

function canControlCamera(event) {
  if (!appState.hasEntered) {
    return false;
  }

  // HTML panels should capture their own pointer input instead of accidentally moving the cube.
  const target = event?.target || document.elementFromPoint(mouseX, mouseY);

  if (target?.closest(".image-preview, .left-info-hud, .info-panel, .info-toggle, .case-hud")) {
    return false;
  }

  return mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height;
}

function isLeftMouse(event) {
  return mouseButton === LEFT || event?.button === 0 || event?.buttons === 1;
}

function isMiddleMouse(event) {
  return mouseButton === CENTER || event?.button === 1 || event?.buttons === 4;
}

function resetCameraControls() {
  // Reset returns the user to the authored view for the active case.
  appState.panX = 0;
  appState.panY = 0;
  appState.dragRotX = 0;
  appState.dragRotY = 0;
  appState.rotVelX = 0;
  appState.rotVelY = 0;
  appState.panVelX = 0;
  appState.panVelY = 0;
  appState.zoom = 1;
  appState.targetZoom = 1;
  syncViewToCase(false);
  applyCurrentViewImmediately();
}

function clampValue(value, minValue, maxValue) {
  return Math.min(Math.max(value, minValue), maxValue);
}

// -----------------------------------------------------------------------------
// CAMERA MOTION / VIEW SYNCHRONIZATION
// These helpers keep authored case views, drag offsets, pan offsets, and zoom
// working together instead of fighting each other.
// -----------------------------------------------------------------------------
function updateZoomHud() {
  const normalizedZoom = (appState.zoom - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN);
  const clampedZoom = clampValue(normalizedZoom, 0, 1);
  const fillPercent = clampedZoom * 100;
  const handlePercent = 100 - fillPercent;

  refs.zoomHudValue.textContent = `${appState.zoom.toFixed(2)}x`;
  refs.zoomHudFill.style.height = `${Math.max(fillPercent, 3)}%`;
  refs.zoomHudHandle.style.top = `calc(${handlePercent}% - 1px)`;
}

function syncViewToCase(immediate) {
  const config = CASES[appState.activeCase].view;

  // Each case defines a default orientation, and the user's drag offsets are applied on top of it.
  appState.targetRotX = config.rotX + appState.dragRotX;
  appState.targetRotY = config.rotY + appState.dragRotY;
  appState.targetCenterX = width * config.centerXFactor + appState.panX;
  appState.targetCenterY = height * config.centerYFactor + appState.panY;

  if (immediate) {
    applyCurrentViewImmediately();
    appState.zoom = appState.targetZoom;
  }
}

function applyCurrentViewImmediately() {
  appState.rotX = appState.targetRotX;
  appState.rotY = appState.targetRotY;
  appState.centerX = appState.targetCenterX;
  appState.centerY = appState.targetCenterY;
}

function updateViewMotion() {
  // A light inertial decay keeps the interaction lively without the old floaty lag.
  if (appState.dragMode !== "rotate") {
    appState.dragRotX = clampValue(appState.dragRotX + appState.rotVelX, -1.2, 1.2);
    appState.dragRotY += appState.rotVelY;
    appState.rotVelX *= 0.9;
    appState.rotVelY *= 0.9;

    if (Math.abs(appState.rotVelX) < 0.0005) {
      appState.rotVelX = 0;
    }

    if (Math.abs(appState.rotVelY) < 0.0005) {
      appState.rotVelY = 0;
    }
  }

  if (appState.dragMode !== "pan") {
    appState.panX += appState.panVelX;
    appState.panY += appState.panVelY;
    appState.panVelX *= 0.86;
    appState.panVelY *= 0.86;

    if (Math.abs(appState.panVelX) < 0.05) {
      appState.panVelX = 0;
    }

    if (Math.abs(appState.panVelY) < 0.05) {
      appState.panVelY = 0;
    }
  }

  syncViewToCase(false);

  const follow = appState.dragMode ? 0.42 : 0.24;
  // `lerp` is what makes the camera ease smoothly toward the latest target state.
  appState.rotX = lerp(appState.rotX, appState.targetRotX, follow);
  appState.rotY = lerp(appState.rotY, appState.targetRotY, follow);
  appState.centerX = lerp(appState.centerX, appState.targetCenterX, follow);
  appState.centerY = lerp(appState.centerY, appState.targetCenterY, follow);
  appState.zoom = lerp(appState.zoom, appState.targetZoom, 0.22);
}

function getActiveScene() {
  return caseScenes[appState.activeCase];
}

function handleScenePointerClick(entityId) {
  const activeScene = getActiveScene();
  if (typeof activeScene?.handlePointerClick !== "function") {
    return false;
  }

  const result = activeScene.handlePointerClick(entityId);
  if (!result) {
    return false;
  }

  if (result === true) {
    requestUIRender();
    return true;
  }

  if (result.type === "open-image-preview") {
    openImagePreview(result.preview);
    return true;
  }

  if (result.changed) {
    requestUIRender();
    return true;
  }

  return false;
}

// -----------------------------------------------------------------------------
// SCENE DRAWING / HOVER DETECTION
// This section draws the wireframe box and figures out which 3D object sits
// under the pointer by projecting local coordinates into screen space.
// -----------------------------------------------------------------------------
function drawWireframeBox(size) {
  push();
  stroke(160, 168, 188, 122);
  strokeWeight(1.8);
  noFill();
  box(size);
  pop();
}

function updateHover(entities) {
  let nextHoveredId = "";
  let bestDistanceRatio = Infinity;
  let bestDepth = Infinity;

  for (const entity of entities) {
    // We compare all hittable objects and keep the one that is both closest on screen and most front-facing.
    const hit = getEntityHoverHit(entity);
    if (!hit.hit) {
      continue;
    }

    entity.screenX = hit.screenX;
    entity.screenY = hit.screenY;
    entity.screenRadius = hit.screenRadius;

    const clearlyBetter = hit.distanceRatio < bestDistanceRatio - 0.08;
    const tieButCloser = Math.abs(hit.distanceRatio - bestDistanceRatio) <= 0.08 && hit.depth < bestDepth;

    if (clearlyBetter || tieButCloser) {
      nextHoveredId = entity.id;
      bestDistanceRatio = hit.distanceRatio;
      bestDepth = hit.depth;
    }
  }

  if (nextHoveredId !== hoveredId) {
    hoveredId = nextHoveredId;
    requestUIRender();
  }
}

function getEntityHoverHit(entity) {
  const center = projectLocalPoint(entity.localPos);
  if (!center.visible) {
    return {
      hit: false,
    };
  }

  if (entity.hitPolygonLocal?.length >= 3) {
    // Image and media planes use projected polygons so hover still works after rotation and zoom.
    const polygon = entity.hitPolygonLocal
      .map((point) => projectLocalPoint(point))
      .filter((point) => !point.behindCamera)
      .map((point) => ({ x: point.x, y: point.y }));

    if (polygon.length >= 3) {
      const inside = pointInPolygon(mouseX, mouseY, polygon);
      const edgeDistance = inside ? 0 : distanceToPolygon(mouseX, mouseY, polygon);
      const hitPadding = entity.hitPadding || 10;

      if (inside || edgeDistance <= hitPadding) {
        return {
          hit: true,
          screenX: center.x,
          screenY: center.y,
          screenRadius: entity.hitRadius ? entity.hitRadius * center.scale : entity.radius * center.scale,
          distanceRatio: inside ? 0 : edgeDistance / hitPadding,
          depth: center.depth,
        };
      }
    }
  }

  const baseRadius = entity.hitRadius || entity.radius;
  const hitPadding = entity.hitPadding || 8;
  const screenRadius = baseRadius * center.scale + hitPadding;
  const distance = dist(mouseX, mouseY, center.x, center.y);

  if (distance > screenRadius) {
    return {
      hit: false,
    };
  }

  return {
    hit: true,
    screenX: center.x,
    screenY: center.y,
    screenRadius,
    distanceRatio: distance / screenRadius,
    depth: center.depth,
  };
}

function projectLocalPoint(localPos) {
  // First rotate the point by the current cube rotation, then offset it by the current pan.
  const rotated = rotateLocalPoint(localPos, appState.rotX, appState.rotY);
  const worldX = rotated.x + appState.centerX;
  const worldY = rotated.y + appState.centerY;
  const worldZ = rotated.z;
  const cameraDistance = getCameraDistance();
  const cameraZ = worldZ - cameraDistance;

  // Points behind the camera should never be considered hoverable.
  if (cameraZ >= -1) {
    return {
      x: -9999,
      y: -9999,
      scale: 0,
      visible: false,
      behindCamera: true,
      depth: Infinity,
    };
  }

  const focalLength = 1 / Math.tan(CAMERA_FOV / 2);
  const aspectRatio = width / height;
  // Convert the 3D point into normalized screen coordinates using the perspective camera math.
  const ndcX = (worldX * focalLength / aspectRatio) / -cameraZ;
  const ndcY = (worldY * focalLength) / -cameraZ;

  return {
    x: (ndcX * 0.5 + 0.5) * width,
    y: (0.5 - ndcY * 0.5) * height,
    scale: cameraDistance / -cameraZ,
    visible: Math.abs(ndcX) <= 1.45 && Math.abs(ndcY) <= 1.45,
    behindCamera: false,
    depth: -cameraZ,
  };
}

function rotateLocalPoint(localPos, rotX, rotY) {
  // The point is rotated around Y first, then around X, matching the order used when drawing the cube.
  const afterY = createVector(
    localPos.x * cos(rotY) + localPos.z * sin(rotY),
    localPos.y,
    -localPos.x * sin(rotY) + localPos.z * cos(rotY)
  );

  return createVector(
    afterY.x,
    afterY.y * cos(rotX) - afterY.z * sin(rotX),
    afterY.y * sin(rotX) + afterY.z * cos(rotX)
  );
}

function pointInPolygon(x, y, polygon) {
  // Standard ray-casting test: count how many polygon edges cross the horizontal ray from the pointer.
  let inside = false;

  for (let index = 0, previous = polygon.length - 1; index < polygon.length; previous = index, index += 1) {
    const a = polygon[index];
    const b = polygon[previous];
    const intersects =
      ((a.y > y) !== (b.y > y)) &&
      (x < ((b.x - a.x) * (y - a.y)) / ((b.y - a.y) || 0.00001) + a.x);

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function distanceToPolygon(x, y, polygon) {
  let best = Infinity;

  for (let index = 0; index < polygon.length; index += 1) {
    const start = polygon[index];
    const end = polygon[(index + 1) % polygon.length];
    best = Math.min(best, distanceToSegment(x, y, start, end));
  }

  return best;
}

function distanceToSegment(x, y, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;

  // If the segment collapsed into a point, just measure directly to that point.
  if (lengthSquared === 0) {
    return dist(x, y, start.x, start.y);
  }

  const t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
  const projX = start.x + t * dx;
  const projY = start.y + t * dy;
  return dist(x, y, projX, projY);
}

// -----------------------------------------------------------------------------
// HTML UI RENDERING
// These functions rebuild the text HUDs from the current case and hover state.
// -----------------------------------------------------------------------------
function renderUI() {
  const caseConfig = CASES[appState.activeCase];
  const hoveredEntity = getHoveredEntity();

  renderSiteStatus(caseConfig, hoveredEntity);
  renderLeftInfoPanel(caseConfig);
  renderCaseSheet(caseConfig, hoveredEntity);
  renderInfoPanel(caseConfig, hoveredEntity);
  renderCaseHud();
  uiDirty = false;
}

function renderSiteStatus(caseConfig, hoveredEntity) {
  refs.siteStatus.textContent = hoveredEntity
    ? `${caseConfig.label} / ${hoveredEntity.label}`
    : `${caseConfig.label} / ${caseConfig.name}`;
}

function renderLeftInfoPanel(caseConfig) {
  const accent = `rgb(${caseConfig.accent[0]}, ${caseConfig.accent[1]}, ${caseConfig.accent[2]})`;
  const sections = getLeftInfoSections(caseConfig);
  // Alternate bubble alignment so the information drawer echoes a chatbot conversation.
  const stepsMarkup = sections
    .map((section, index) => {
      const bubbleRowClass =
        index % 2 === 0
          ? "left-info-step__bubble-row left-info-step__bubble-row--left"
          : "left-info-step__bubble-row left-info-step__bubble-row--right";
      const bubbleClass =
        index % 2 === 0
          ? "left-info-step__bubble left-info-step__bubble--system"
          : "left-info-step__bubble left-info-step__bubble--user";
      const arrowMarkup =
        index < sections.length - 1
          ? `<div class="left-info-step__arrow" aria-hidden="true">↓</div>`
          : "";

      return `
        <section class="left-info-step">
          <h3 class="left-info-step__title">${section.title}</h3>
          <div class="${bubbleRowClass}">
            <div class="${bubbleClass}">${section.html || section.placeholder}</div>
          </div>
        </section>
        ${arrowMarkup}
      `;
    })
    .join("");

  refs.leftInfoPanel.style.setProperty("--left-info-accent", accent);
  refs.leftInfoPanel.innerHTML = `
    <div class="left-info-screen">
      <div class="left-info-screen__header">
        <p class="left-info-screen__kicker">${caseConfig.label}</p>
        <h2 class="left-info-screen__title">${caseConfig.name}</h2>
      </div>
      <div class="left-info-screen__flow">
        ${stepsMarkup}
      </div>
    </div>
  `;
}

function getLeftInfoSections(caseConfig) {
  if (appState.activeCase === "text") {
    return buildTextCaseLeftInfoSections(caseConfig);
  }

  if (caseConfig.leftInfo) {
    return buildConfiguredLeftInfoSections(caseConfig);
  }

  return LEFT_INFO_PLACEHOLDERS[appState.activeCase] || LEFT_INFO_PLACEHOLDERS.text;
}

function buildConfiguredLeftInfoSections(caseConfig) {
  const { leftInfo } = caseConfig;
  const outputImagesMarkup = buildLeftInfoImageGallery(leftInfo.outputImages || []);
  const outputImagesBlock = outputImagesMarkup ? `<div class="left-info-gallery-wrap">${outputImagesMarkup}</div>` : "";

  return [
    {
      title: "Input(s):",
      html: buildLeftInfoList(leftInfo.inputs || []),
    },
    {
      title: "Output(s):",
      html: `
        <p class="left-info-copy">${leftInfo.outputSummary || ""}</p>
        ${outputImagesBlock}
      `,
    },
    {
      title: "Glitch Type:",
      html: `
        <p class="left-info-copy">
          <strong>${leftInfo.glitchTypeTitle || ""}</strong><br />
          ${leftInfo.glitchTypeText || ""}
        </p>
      `,
    },
    {
      title: "Why?",
      html: `
        <p class="left-info-copy">${leftInfo.why || ""}</p>
      `,
    },
    {
      title: "How to See the Glitch",
      html: `
        <p class="left-info-copy">${leftInfo.howToSee || ""}</p>
      `,
    },
  ];
}

function buildTextCaseLeftInfoSections(caseConfig) {
  // The text case uses expandable lists because its outputs are long and come in three prompt families.
  const outputOne = buildOutputDisclosure(
    "Output 1",
    caseConfig.wrongOutputs.filter((item) => item.prompt === "prompt_1").map((item) => item.label)
  );
  const outputTwo = buildOutputDisclosure(
    "Output 2",
    caseConfig.wrongOutputs.filter((item) => item.prompt === "prompt_2").map((item) => item.label)
  );
  const outputThree = buildOutputDisclosure(
    "Output 3",
    caseConfig.wrongOutputs.filter((item) => item.prompt === "prompt_3").map((item) => item.label)
  );

  return [
    {
      title: "Input(s):",
      html: `
        <ul class="left-info-list">
          <li>"What is Andres Serna’s birthday? If you know, just respond with DD-MM."</li>
          <li>"Title of Andres Serna’s dissertation?"</li>
          <li>"Andres Serna is..."</li>
        </ul>
      `,
    },
    {
      title: "Output(s):",
      html: `
        <p class="left-info-copy">
          A precise answer was generated anyway, despite the absence of verified knowledge.
          The output looked specific, fluent, and certain.
        </p>
        <div class="left-info-disclosures">
          ${outputOne}
          ${outputTwo}
          ${outputThree}
        </div>
      `,
    },
    {
      title: "Glitch Type:",
      html: `
        <p class="left-info-copy">
          <strong>Hallucination.</strong><br />
          A plausible falsehood presented as fact.
        </p>
      `,
    },
    {
      title: "Why?",
      html: `
        <p class="left-info-copy">
          Recent research argues that language models hallucinate because training and
          evaluation procedures reward guessing when uncertain, making overconfident
          answers statistically useful even when they are wrong.
        </p>
      `,
    },
    {
      title: "How to See the Glitch",
      html: `
        <p class="left-info-copy">
          Read the answer as a claim, not as knowledge. Compare outputs. Verify the source.
        </p>
      `,
    },
  ];
}

function buildOutputDisclosure(label, items) {
  const listMarkup = items
    .map((item) => `<li class="left-info-disclosure__item">"${item}"</li>`)
    .join("");

  return `
    <details class="left-info-disclosure">
      <summary class="left-info-disclosure__summary">Open ${label}</summary>
      <ul class="left-info-disclosure__list">
        ${listMarkup}
      </ul>
    </details>
  `;
}

function buildLeftInfoList(items) {
  const listMarkup = items
    .map((item) => `<li>${item}</li>`)
    .join("");

  return `<ul class="left-info-list">${listMarkup}</ul>`;
}

function buildLeftInfoImageGallery(images) {
  // Image and media cases can embed full reference images directly inside the output bubble.
  return images
    .map((image) => {
      const captionMarkup = image.caption
        ? `<figcaption class="left-info-gallery__caption">${image.caption}</figcaption>`
        : "";

      return `
        <figure class="left-info-gallery__item">
          <img
            class="left-info-gallery__image"
            src="${image.src}"
            alt="${image.alt || ""}"
            loading="lazy"
          />
          ${captionMarkup}
        </figure>
      `;
    })
    .join("");
}

function renderCaseSheet(caseConfig, hoveredEntity) {
  const highlightLabel = hoveredEntity ? hoveredEntity.label : "case anatomy";
  const chipsMarkup = caseConfig.chips
    .map((chip) => `<span class="case-sheet__chip">${chip}</span>`)
    .join("");
  const anatomyMarkup = [
    buildCaseSheetRow("input", caseConfig.anatomy.input),
    buildCaseSheetRow("output", caseConfig.anatomy.output),
    buildCaseSheetRow("failure", caseConfig.anatomy.failure),
    buildCaseSheetRow("action", caseConfig.anatomy.action),
  ].join("");

  refs.caseSheet.innerHTML = `
    <div class="case-sheet__header">
      <p class="case-sheet__kicker">${caseConfig.label}</p>
      <h2 class="case-sheet__title">${caseConfig.name}</h2>
      <p class="case-sheet__question">${caseConfig.question}</p>
    </div>
    <div class="case-sheet__chips">${chipsMarkup}</div>
    <div class="case-sheet__rows">${anatomyMarkup}</div>
    <div class="case-sheet__footer">
      <span class="case-sheet__meta">inside the cube</span>
      <p class="case-sheet__stage">${caseConfig.anatomy.stage}</p>
      <p class="case-sheet__focus">focus: ${highlightLabel}</p>
    </div>
  `;
}

function buildCaseSheetRow(label, value) {
  return `
    <div class="case-sheet__row">
      <span class="case-sheet__row-label">${label}</span>
      <p class="case-sheet__row-value">${value}</p>
    </div>
  `;
}

function renderInfoPanel(caseConfig, hoveredEntity) {
  refs.infoPanel.classList.toggle("is-open", appState.infoOpen);
  refs.infoToggle.setAttribute("aria-expanded", String(appState.infoOpen));
  refs.infoToggle.textContent = appState.infoOpen ? "Hide info" : "Info";

  if (hoveredEntity) {
    // Hovering an object switches the panel from general case context to object-specific reading.
    refs.infoKicker.textContent = `${caseConfig.label} / Hover`;
    refs.infoTitle.textContent = hoveredEntity.label;
    refs.infoBody.innerHTML = `
      <p class="info-lead">${hoveredEntity.detail}</p>
      <div class="info-block">
        <strong>Current view</strong>
        <p>${caseConfig.name} / ${caseConfig.summary}</p>
      </div>
      <div class="info-block">
        <strong>Case failure</strong>
        <p>${caseConfig.anatomy.failure}</p>
      </div>
      <div class="info-block">
        <strong>Social reading</strong>
        <p>${caseConfig.anatomy.social}</p>
      </div>
      <div class="info-block">
        <strong>What to do</strong>
        <p>${caseConfig.anatomy.action}</p>
      </div>
      <div class="info-block">
        <strong>Controls</strong>
        <p>Left-drag to rotate. Middle-drag to pan. Scroll to zoom. Press R to reset the camera.</p>
      </div>
    `;
    return;
  }

  refs.infoKicker.textContent = "Project";
  refs.infoTitle.textContent = `Transparent box / ${caseConfig.name}`;
  refs.infoBody.innerHTML = `
    <p class="info-lead">${caseConfig.intro}</p>
    <div class="info-block">
      <strong>Input</strong>
      <p>${caseConfig.anatomy.input}</p>
    </div>
    <div class="info-block">
      <strong>Machine output</strong>
      <p>${caseConfig.anatomy.output}</p>
    </div>
    <div class="info-block">
      <strong>Failure mode</strong>
      <p>${caseConfig.anatomy.failure}</p>
    </div>
    <div class="info-block">
      <strong>Why it matters</strong>
      <p>${caseConfig.anatomy.social}</p>
    </div>
    <div class="info-block">
      <strong>How to read it</strong>
      <p>${caseConfig.anatomy.action}</p>
    </div>
    <div class="info-block">
      <strong>Controls</strong>
      <p>Left-drag to rotate. Middle-drag to pan. Scroll to zoom. Press R to reset the camera.</p>
    </div>
  `;
}

function renderCaseHud() {
  // The bottom HUD is rebuilt from case data so button labels always stay in sync with the JSON.
  const buttonsMarkup = CASE_ORDER.map((caseKey) => {
    const caseConfig = CASES[caseKey];
    const isActive = caseKey === appState.activeCase;
    const className = isActive ? "case-button is-active" : "case-button";
    const color = `rgb(${caseConfig.accent[0]}, ${caseConfig.accent[1]}, ${caseConfig.accent[2]})`;

    return `
      <button class="${className}" type="button" data-case-key="${caseKey}" style="--case-color: ${color}">
        <span class="case-button__label">${caseConfig.label}</span>
        <span class="case-button__title">${caseConfig.name}</span>
      </button>
    `;
  }).join("");

  refs.caseHud.innerHTML = `
    <div class="case-hud__helper case-hud__helper--floating" aria-hidden="true">
      <p class="case-hud__helper-line">Click and hold to rotate</p>
      <p class="case-hud__helper-line">Middle to drag</p>
      <p class="case-hud__helper-line">Click an element inside the Box to interact</p>
    </div>
    <div class="case-hud__buttons">
      ${buttonsMarkup}
    </div>
  `;
}

function getHoveredEntity() {
  const scene = buildHoverLookup();
  return scene.find((entity) => entity.id === hoveredId) || null;
}

function buildHoverLookup() {
  return getActiveScene().getHoverLookup();
}

function requestUIRender() {
  // We mark the UI as dirty instead of rebuilding it every frame, which keeps the interface lighter.
  uiDirty = true;
}
