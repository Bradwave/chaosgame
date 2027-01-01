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
let isSpeedChosen = false; // true once it is written in the box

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
  numberOfPoints = convertValueInt(num, 3, 12, 5, "vertices");
  previousIndexes = [];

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
      drawingSpeed = convertValueInt(newValue, 1, 50000, 500, id);
      isSpeedChosen = true;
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

// On theme change
addEventListener("themechange", () => {
  if (newPoint) resetRender();
});

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);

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
  const isLight = document.documentElement.dataset.theme === "light";
  background(isLight ? 255 : 0);

  /* Draw main polygon */
  stroke(isLight ? 0 : 255);
  strokeWeight(5);
  points.forEach(p => point(p.x, p.y));

  /* Draw first point */
  strokeWeight(pointWidth);
  newPoint = createVector(cartesianOrigin.x, cartesianOrigin.y);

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
  newPoint.x = calcNewCoordinate(newPoint.x, chosenPoint.x);
  newPoint.y = calcNewCoordinate(newPoint.y, chosenPoint.y);
}

/**
 * Chooses the next vertex among those that the rules allow.
 * It runs for every point, so it makes no new arrays.
 */
const availableIndexes = [];

const chooseRandomIndex = () => {
  // The last vertices were all the same: two of them, at a certain distance, are out
  let removed1 = -1, removed2 = -1;
  if (!ignoreRemoved && isSameVertex()) {
    removed1 = (previousIndexes[compareIndex] + removedDistance) % numberOfPoints;
    removed2 = (numberOfPoints + (previousIndexes[compareIndex] - removedDistance) % numberOfPoints) % numberOfPoints;
  }

  availableIndexes.length = 0;
  for (let i = 0; i < numberOfPoints; i++) {
    if (i !== removed1 && i !== removed2 && !isPrevented(i)) availableIndexes.push(i);
  }

  // If the rules leave no vertex, any of them will do
  const newIndex = availableIndexes.length == 0 ?
    Math.floor(Math.random() * numberOfPoints) :
    availableIndexes[Math.floor(Math.random() * availableIndexes.length)];

  previousIndexes.unshift(newIndex);
  if (previousIndexes.length > numberOfPoints) {
    previousIndexes.pop();
  }

  return newIndex;
}

const isSameVertex = () => {
  for (let i = startEqual; i < endEqual && i < previousIndexes.length; i++) {
    if (previousIndexes[i] !== previousIndexes[0]) return false;
  }
  return true;
}

const isPrevented = (index) => {
  for (let i = 0; i < preventPrevious && i < previousIndexes.length; i++) {
    if (previousIndexes[i] === index) return true;
  }
  return false;
}

function draw() {
  // Straight on the canvas: with p5's point() the same time is enough for a tenth of the points
  const isSmall = pointWidth * pixelDensity() < 2;
  drawingContext.fillStyle = document.documentElement.dataset.theme === "light" ? "#000000" : "#ffffff";

  for (let j = drawingSpeed; j > 0; j--) {
    calcNewPoint();
    if (isSmall) {
      drawingContext.fillRect(newPoint.x - pointWidth / 2, newPoint.y - pointWidth / 2, pointWidth, pointWidth);
    } else {
      drawingContext.beginPath();
      drawingContext.arc(newPoint.x, newPoint.y, pointWidth / 2, 0, TWO_PI);
      drawingContext.fill();
    }
  }
  if (iterationCounter-- < 1) noLoop();
}
