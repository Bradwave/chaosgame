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
      drawingSpeed = convertValueInt(newValue, 1, 10000, 500, id);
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
 * The larger the figure and the finer the screen, the more the points:
 * 1000 for every iteration when it is 800 pixels high, 2000 if the screen has double density.
 */
function adaptSpeed() {
  if (isSpeedChosen) return;
  const area = (min(width, height) / 800) ** 2;
  drawingSpeed = constrain(Math.round(1000 * area * pixelDensity() / 50) * 50, 200, 4000);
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
  return {
    x: calcNewCoordinate(newPoint.x, chosenPoint.x),
    y: calcNewCoordinate(newPoint.y, chosenPoint.y)
  }
}

const chooseRandomIndex = () => {
  let removedIndexes = [];

  if (!ignoreRemoved && previousIndexes.slice(startEqual, endEqual).every(v => v === previousIndexes[0])) {
    removedIndexes = [
      (previousIndexes[compareIndex] + removedDistance) % numberOfPoints,
      (numberOfPoints + (previousIndexes[compareIndex] - removedDistance) % numberOfPoints) % numberOfPoints
    ];
  }

  removedIndexes.push(...previousIndexes.slice(0, preventPrevious));

  let availableIndexes = [...Array(numberOfPoints).keys()].filter(
    function (e) {
      return this.indexOf(e) < 0;
    },
    removedIndexes
  );

  // If the rules leave no vertex, any of them will do
  if (availableIndexes.length == 0) availableIndexes = [...Array(numberOfPoints).keys()];

  let newIndex = availableIndexes[Math.floor(Math.random() * (availableIndexes.length))];
  previousIndexes = [newIndex, ...previousIndexes];

  if (previousIndexes.length > numberOfPoints) {
    previousIndexes.pop();
  }

  return newIndex;
}

function draw() {
  let j = drawingSpeed;
  while (j-- > 0) {
    newPoint = calcNewPoint();
    point(newPoint.x, newPoint.y);
  }
  if (iterationCounter-- < 1) noLoop();
}