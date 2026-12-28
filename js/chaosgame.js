// I know, it's a mess. I need to clean the global namespace.

/**
 * Geometry
 */
let cartesianOrigin;

let pixelsPerUnit = 100.000000;
let unitsPerPixel = 1.000000 / pixelsPerUnit;

/**
 * Main figure
 */
let numberOfPoints = 5;
let points = [];

/**
 * Starting point
 */
let newPoint;

/**
 * Rules
 */
let previousIndexes = [];
let preventPrevious = 0;
let startEqual = 0;
let endEqual = 2;
let compareIndex = 0;
let removedDistance = 1;
let ignoreRemoved = Math.abs(endEqual - startEqual) == 1;

/**
 * Chaos factor
 */
let chaosFactor = 0.5;

/**
 * Style
 */
let pointWidth = .1;
let drawingSpeed = 500;

let iterations = 1000;
let iterationCounter = iterations;

// There are two almost identical functions because I couldn't figure out a weird bug.
// Send help!
const convertValueInt = (givenValue, minValue, maxValue, defaultValue, id) => {
  givenValue = Math.round(parseInt(givenValue));
  givenValue = isNaN(givenValue) ? defaultValue : (
    givenValue < minValue ? minValue : (
      givenValue > maxValue ? maxValue : givenValue
    )
  );
  document.getElementById(id).value = givenValue;
  return givenValue;
}

const convertValueFloat = (givenValue, minValue, maxValue, defaultValue, id) => {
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
  numberOfPoints = convertValueInt(num, 3, 12, 0, "vertices");

  createPolygon(numberOfPoints);
  resetRender();
}

function changeRules(newValue, id) {
  switch (id) {
    case "preventPrevious":
      preventPrevious = convertValueInt(newValue, 0, 12, 0, id);
      break;
    case "endEqual":
      endEqual = convertValueInt(newValue, 1, 12, 2, id);
      break;
    case "removedDistance":
      removedDistance = convertValueInt(newValue, 1, 12, 1, id);
      break;
    case "compareIndex":
      compareIndex = convertValueInt(newValue, 1, 12, 1, id) - 1;
      break;
    case "chaosFactor":
      chaosFactor = convertValueFloat(newValue, 0.01, 0.99, 0.5, id)
  }
  ignoreRemoved = Math.abs(endEqual - startEqual) == 1;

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
      drawingSpeed = convertValueInt(newValue, 1, 10000, 500, id)
      break;
    default:
  }

  resetRender();
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("main");

  resetView();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

  clear();
  resetView();
}

function resetView() {
  resetGeometry();
  createPolygon(numberOfPoints);
  resetRender();
}

function resetGeometry() {
  let minDim = min(width, height);

  cartesianOrigin = {
    x: width * 0.5,
    y: height * 0.5,
  };

  pixelsPerUnit = minDim / 2.2;
  unitsPerPixel = 1.000000 / pixelsPerUnit;
}

function createPolygon(numberOfPoints) {
  points = [];
  for (let i = 0; i < numberOfPoints; i++) {
    const angle = i / numberOfPoints * TWO_PI + ((numberOfPoints % 2 == 0) ? PI / (numberOfPoints) : HALF_PI);
    points.push(toScreenCoordinates({
      x: Math.cos(angle),
      y: Math.sin(angle)
    }));
  }
}

function resetRender() {
  background(0);

  /* Draw main polygon */
  stroke(255);
  strokeWeight(5);
  points.forEach(p => point(p.x, p.y));

  /* Draw first point */
  strokeWeight(pointWidth);
  newPoint = createVector(width * 0.5, height * 0.5);

  iterationCounter = iterations;
  loop();
}

function toCartesian(p) {
  return {
    x: (p.x - cartesianOrigin.x) * unitsPerPixel,
    y: (cartesianOrigin.y - p.y) * unitsPerPixel
  }
}

function toScreenCoordinates(p) {
  return {
    x: p.x * pixelsPerUnit + cartesianOrigin.x,
    y: cartesianOrigin.y - p.y * pixelsPerUnit
  }
}

const calcNewCoordinate = (c1, c2) => {
  return c1 * chaosFactor + (1 - chaosFactor) * c2;
}

const calcNewPoint = () => {
  const chosenPoint = points[chooseRandomIndex()];
  return {
    x: calcNewCoordinate(newPoint.x, chosenPoint.x),
    y: calcNewCoordinate(newPoint.y, chosenPoint.y)
  }
}

const blockedMask = new Uint8Array(12);
const availableBuf = new Int8Array(12);

const chooseRandomIndex = () => {
  blockedMask.fill(0, 0, numberOfPoints);

  if (!ignoreRemoved && previousIndexes.length > 0) {
    const first = previousIndexes[0];
    let allEqual = true;
    const stop = Math.min(endEqual, previousIndexes.length);
    for (let k = startEqual; k < stop; k++) {
      if (previousIndexes[k] !== first) {
        allEqual = false;
        break;
      }
    }
    if (allEqual && compareIndex < previousIndexes.length) {
      const base = previousIndexes[compareIndex];
      blockedMask[(base + removedDistance) % numberOfPoints] = 1;
      blockedMask[(numberOfPoints + (base - removedDistance) % numberOfPoints) % numberOfPoints] = 1;
    }
  }

  const prevStop = Math.min(preventPrevious, previousIndexes.length);
  for (let k = 0; k < prevStop; k++) {
    blockedMask[previousIndexes[k]] = 1;
  }

  let availCount = 0;
  for (let i = 0; i < numberOfPoints; i++) {
    if (!blockedMask[i]) availableBuf[availCount++] = i;
  }

  const newIndex = availableBuf[Math.floor(Math.random() * availCount)];

  const maxLen = Math.min(previousIndexes.length, numberOfPoints - 1);
  for (let k = maxLen; k > 0; k--) {
    previousIndexes[k] = previousIndexes[k - 1];
  }
  previousIndexes[0] = newIndex;

  return newIndex;
}

function draw() {
  const ctx = drawingContext;
  const invFactor = 1 - chaosFactor;
  const radius = pointWidth * 0.5;
  let px = newPoint.x;
  let py = newPoint.y;

  ctx.fillStyle = "#ffffff";
  let j = drawingSpeed;
  while (j-- > 0) {
    const chosenPoint = points[chooseRandomIndex()];
    px = px * chaosFactor + invFactor * chosenPoint.x;
    py = py * chaosFactor + invFactor * chosenPoint.y;
    // Same round dot as p5 point(), without its per-call overhead
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, TWO_PI);
    ctx.fill();
  }
  newPoint.x = px;
  newPoint.y = py;

  if (iterationCounter-- < 1) noLoop();
}