/**
 * Geometry
 */
let cartesianOrigin;

let pixelsPerUnit = 100.000000;
let unitsPerPixel = 1.000000 / pixelsPerUnit;

/**
 * Main figure
 */
const MAX_POINTS = 12;
let numberOfPoints = 5;
const pointX = new Float64Array(MAX_POINTS);
const pointY = new Float64Array(MAX_POINTS);

/**
 * Starting point
 */
let newPoint;

/**
 * Rules
 */
const previousIndexes = new Int8Array(MAX_POINTS);
let previousCount = 0;
const availableIndexes = new Int8Array(MAX_POINTS);

let preventPrevious = 0;
let startEqual = 0;
let endEqual = 2;
let compareIndex = 0;
let removedDistance = 1;
let ignoreRemoved = Math.abs(endEqual - startEqual) === 1;

/**
 * Chaos factor
 */
let chaosFactor = 0.5;

/**
 * Style & render state
 */
let pointWidth = 0.1;
let drawingSpeed = 500;
let isSpeedChosen = false; // true once it is written in the box

let iterations = 1000;
let iterationCounter = iterations;

let isLight = document.documentElement.dataset.theme === "light";
let dpr = 1;
let usePixelBuffer = true;
let imageData = null;
let pixelBuffer = null;
let bufferWidth = 0;
let bufferHeight = 0;
let fgPixel = 0;

function packRGBA(r, g, b, a) {
  const bytes = new Uint8ClampedArray([r, g, b, a]);
  return new Uint32Array(bytes.buffer)[0];
}

const BLACK_PIXEL = packRGBA(0, 0, 0, 255);
const WHITE_PIXEL = packRGBA(255, 255, 255, 255);

/**
 * Input helpers
 */
function convertValueInt(givenValue, minValue, maxValue, defaultValue, id) {
  givenValue = Math.round(parseInt(givenValue, 10));
  givenValue = isNaN(givenValue) ? defaultValue : (
    givenValue < minValue ? minValue : (
      givenValue > maxValue ? maxValue : givenValue
    )
  );
  document.getElementById(id).value = givenValue;
  return givenValue;
}

function convertValueFloat(givenValue, minValue, maxValue, defaultValue, id) {
  givenValue = parseFloat(givenValue);
  givenValue = isNaN(givenValue) ? defaultValue : (
    givenValue < minValue ? minValue : (
      givenValue > maxValue ? maxValue : givenValue
    )
  );
  document.getElementById(id).value = givenValue;
  return givenValue;
}

function changeFigure(num) {
  numberOfPoints = convertValueInt(num, 3, MAX_POINTS, 5, "vertices");
  previousCount = 0;

  createPolygon(numberOfPoints);
  resetRender();
}

function changeRules(newValue, id) {
  switch (id) {
    case "preventPrevious":
      preventPrevious = convertValueInt(newValue, 0, MAX_POINTS, 0, id);
      break;
    case "endEqual":
      endEqual = convertValueInt(newValue, 1, MAX_POINTS, 2, id);
      break;
    case "removedDistance":
      removedDistance = convertValueInt(newValue, 1, MAX_POINTS, 1, id);
      break;
    case "compareIndex":
      compareIndex = convertValueInt(newValue, 1, MAX_POINTS, 1, id) - 1;
      break;
    case "chaosFactor":
      chaosFactor = convertValueFloat(newValue, 0.01, 0.99, 0.5, id);
      break;
  }
  ignoreRemoved = Math.abs(endEqual - startEqual) === 1;

  resetRender();
}

function changeStyle(newValue, id) {
  switch (id) {
    case "pointWidth":
      pointWidth = convertValueFloat(newValue, 0.05, 10, 0.1, id);
      break;
    case "iterations":
      iterations = convertValueInt(newValue, 1, 100000, 1000, id);
      break;
    case "drawingSpeed":
      drawingSpeed = convertValueInt(newValue, 1, 50000, 500, id);
      isSpeedChosen = true;
      break;
  }

  resetRender();
}

/**
 * p5.js lifecycle
 */
function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("main");
  dpr = pixelDensity();

  resetView();
}

// On theme change
addEventListener("themechange", () => {
  isLight = document.documentElement.dataset.theme === "light";
  if (newPoint) resetRender();
});

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  dpr = pixelDensity();

  clear();
  resetView();
}

function resetView() {
  resetGeometry();
  adaptSpeed();
  createPolygon(numberOfPoints);
  resetRender();
}

/**
 * The larger the figure, the more the points, so the pattern appears in the same time on every screen:
 * 9000 for every iteration when it is 800 pixels high.
 */
function adaptSpeed() {
  if (isSpeedChosen) return;
  const area = (min(width, height) / 800) ** 2;
  drawingSpeed = constrain(Math.round(9000 * area / 100) * 100, 5000, 30000);
  document.getElementById("drawingSpeed").value = drawingSpeed;
}

function resetGeometry() {
  let minDim = min(width, height);

  cartesianOrigin = {
    x: width * 0.5,
    // When the screen is upright the figure goes below the settings
    y: height > width ? min(height - minDim * 0.5, (height + 340) * 0.5) : height * 0.5,
  };

  pixelsPerUnit = minDim / 2.2;
  unitsPerPixel = 1.000000 / pixelsPerUnit;
}

function createPolygon(count) {
  for (let i = 0; i < count; i++) {
    const angle = i / count * TWO_PI + ((count % 2 === 0) ? PI / count : HALF_PI);
    pointX[i] = Math.cos(angle) * pixelsPerUnit + cartesianOrigin.x;
    pointY[i] = cartesianOrigin.y - Math.sin(angle) * pixelsPerUnit;
  }
}

function resetRender() {
  isLight = document.documentElement.dataset.theme === "light";
  dpr = pixelDensity();
  background(isLight ? 255 : 0);

  /* Draw main polygon */
  stroke(isLight ? 0 : 255);
  strokeWeight(5);
  for (let i = 0; i < numberOfPoints; i++) {
    point(pointX[i], pointY[i]);
  }

  /* Prepare direct pixel buffer for small dots (preserves the polygon vertices) */
  usePixelBuffer = pointWidth * dpr < 2;
  if (usePixelBuffer) {
    const canvasEl = drawingContext.canvas;
    bufferWidth = canvasEl.width;
    bufferHeight = canvasEl.height;
    imageData = drawingContext.getImageData(0, 0, bufferWidth, bufferHeight);
    pixelBuffer = new Uint32Array(imageData.data.buffer);
    fgPixel = isLight ? BLACK_PIXEL : WHITE_PIXEL;
  } else {
    imageData = null;
    pixelBuffer = null;
  }

  /* Reset starting point and history */
  previousCount = 0;
  newPoint = createVector(cartesianOrigin.x, cartesianOrigin.y);

  iterationCounter = iterations;
  loop();
}

/**
 * Vertex selection
 */
function isSameVertex() {
  if (previousCount < 2) return false;
  const first = previousIndexes[0];
  const stop = endEqual < previousCount ? endEqual : previousCount;
  for (let i = startEqual; i < stop; i++) {
    if (previousIndexes[i] !== first) return false;
  }
  return true;
}

/**
 * Chooses the next vertex among those that the rules allow.
 * Uses a 32-bit bitmask and fixed typed arrays to avoid per-point allocations.
 */
function chooseRandomIndex() {
  let blockedMask = 0;

  // The last vertices were all the same: two of them, at a certain distance, are out
  if (!ignoreRemoved && isSameVertex() && compareIndex < previousCount) {
    const base = previousIndexes[compareIndex];
    const removed1 = (base + removedDistance) % numberOfPoints;
    const removed2 = (numberOfPoints + (base - removedDistance) % numberOfPoints) % numberOfPoints;
    blockedMask |= (1 << removed1) | (1 << removed2);
  }

  const prevStop = preventPrevious < previousCount ? preventPrevious : previousCount;
  for (let i = 0; i < prevStop; i++) {
    blockedMask |= 1 << previousIndexes[i];
  }

  let availableCount = 0;
  for (let i = 0; i < numberOfPoints; i++) {
    if ((blockedMask & (1 << i)) === 0) {
      availableIndexes[availableCount++] = i;
    }
  }

  // If the rules leave no vertex, any of them will do
  const newIndex = availableCount === 0
    ? Math.floor(Math.random() * numberOfPoints)
    : availableIndexes[Math.floor(Math.random() * availableCount)];

  const maxShift = previousCount < numberOfPoints ? previousCount : numberOfPoints - 1;
  for (let k = maxShift; k > 0; k--) {
    previousIndexes[k] = previousIndexes[k - 1];
  }
  previousIndexes[0] = newIndex;
  if (previousCount < numberOfPoints) previousCount++;

  return newIndex;
}

/**
 * Main render loop
 */
function draw() {
  const ctx = drawingContext;
  const invFactor = 1 - chaosFactor;
  let px = newPoint.x;
  let py = newPoint.y;

  if (usePixelBuffer) {
    const buf = pixelBuffer;
    const w = bufferWidth;
    const h = bufferHeight;
    const scale = dpr;
    const color = fgPixel;

    for (let j = drawingSpeed; j > 0; j--) {
      const idx = chooseRandomIndex();
      px = px * chaosFactor + invFactor * pointX[idx];
      py = py * chaosFactor + invFactor * pointY[idx];
      const ix = (px * scale + 0.5) | 0;
      const iy = (py * scale + 0.5) | 0;
      if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
        buf[iy * w + ix] = color;
      }
    }
    ctx.putImageData(imageData, 0, 0);
  } else {
    const radius = pointWidth * 0.5;
    ctx.fillStyle = isLight ? "#000000" : "#ffffff";
    ctx.beginPath();

    for (let j = drawingSpeed; j > 0; j--) {
      const idx = chooseRandomIndex();
      px = px * chaosFactor + invFactor * pointX[idx];
      py = py * chaosFactor + invFactor * pointY[idx];
      ctx.moveTo(px + radius, py);
      ctx.arc(px, py, radius, 0, TWO_PI);
    }
    ctx.fill();
  }

  newPoint.x = px;
  newPoint.y = py;

  if (iterationCounter-- < 1) noLoop();
}
