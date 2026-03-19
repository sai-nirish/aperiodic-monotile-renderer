const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");

const startButton = document.querySelector("#start-button");
const resetButton = document.querySelector("#reset-button");
const delayInput = document.querySelector("#delay-input");
const delayOutput = document.querySelector("#delay-output");
const tileCount = document.querySelector("#tile-count");

const basePolygon = [
  [0, 0],
  [54, 0],
  [68, 24],
  [112, 24],
  [126, 0],
  [180, 0],
  [166, 24],
  [182, 52],
  [166, 80],
  [126, 80],
  [112, 104],
  [54, 104],
  [40, 80],
  [0, 80],
  [16, 52],
  [0, 24],
];

const palette = ["#bd5d38", "#d48952", "#e0a95e", "#8a9a5b", "#5e7a61", "#6f8c78"];

const state = {
  delay: Number(delayInput.value),
  runId: 0,
  tiles: [],
};

function fibonacciWord(minLength) {
  let word = "A";
  while (word.length < minLength) {
    let next = "";
    for (const symbol of word) {
      next += symbol === "A" ? "AB" : "A";
    }
    word = next;
  }
  return word;
}

function createTiles() {
  const rows = 8;
  const cols = 9;
  const rowWord = fibonacciWord(rows + cols + 6);
  const colWord = fibonacciWord(rows * cols + 12);
  const tiles = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const rowSymbol = rowWord[row];
      const colSymbol = colWord[(row * cols + col) % colWord.length];
      const rotation =
        ((row * 2 + col) % 6) * (Math.PI / 3) + (colSymbol === "B" ? Math.PI / 6 : 0);
      const mirror = rowSymbol === "B" && col % 2 === 0;
      const x = 100 + col * 118 + (rowSymbol === "B" ? 44 : 0);
      const y = 90 + row * 96 + (colSymbol === "B" ? 14 : 0);

      tiles.push({
        x,
        y,
        rotation,
        mirror,
        fill: palette[(row + col) % palette.length],
        stroke: "#223128",
      });
    }
  }

  tiles.sort((a, b) => {
    const distA = a.x * 0.9 + a.y * 1.1;
    const distB = b.x * 0.9 + b.y * 1.1;
    return distA - distB;
  });

  return tiles;
}

function clearScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackdrop();
}

function drawBackdrop() {
  const gridStep = 56;
  ctx.save();
  ctx.strokeStyle = "rgba(34, 49, 40, 0.08)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= canvas.width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= canvas.height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.restore();
}

function tracePolygon() {
  ctx.beginPath();
  basePolygon.forEach(([x, y], index) => {
    if (index === 0) {
      ctx.moveTo(x, y);
      return;
    }
    ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawTile(tile, highlight = false) {
  ctx.save();
  ctx.translate(tile.x, tile.y);
  ctx.rotate(tile.rotation);
  ctx.scale(tile.mirror ? -1 : 1, 1);
  ctx.translate(-90, -52);

  ctx.shadowColor = "rgba(31, 42, 33, 0.14)";
  ctx.shadowBlur = highlight ? 18 : 10;
  ctx.shadowOffsetY = highlight ? 10 : 6;

  tracePolygon();
  ctx.fillStyle = tile.fill;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.lineWidth = highlight ? 4 : 2.2;
  ctx.strokeStyle = highlight ? "#111a14" : tile.stroke;
  ctx.stroke();

  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#fff8ec";
  tracePolygon();
  ctx.fill();

  ctx.restore();
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function updateCounter(rendered) {
  tileCount.textContent = `${rendered} / ${state.tiles.length}`;
}

async function renderSequence() {
  state.runId += 1;
  const runId = state.runId;

  clearScene();
  updateCounter(0);

  for (let index = 0; index < state.tiles.length; index += 1) {
    if (runId !== state.runId) {
      return;
    }

    const tile = state.tiles[index];
    drawTile(tile, true);
    updateCounter(index + 1);
    await sleep(state.delay);

    if (runId !== state.runId) {
      return;
    }

    clearScene();
    for (let drawn = 0; drawn <= index; drawn += 1) {
      drawTile(state.tiles[drawn], drawn === index);
    }
    await sleep(Math.max(12, state.delay * 0.35));
    clearScene();
    for (let drawn = 0; drawn <= index; drawn += 1) {
      drawTile(state.tiles[drawn], false);
    }
  }
}

function resetScene() {
  state.runId += 1;
  clearScene();
  updateCounter(0);
}

delayInput.addEventListener("input", () => {
  state.delay = Number(delayInput.value);
  delayOutput.value = `${state.delay} ms`;
});

startButton.addEventListener("click", () => {
  renderSequence();
});

resetButton.addEventListener("click", () => {
  resetScene();
});

state.tiles = createTiles();
delayOutput.value = `${state.delay} ms`;
tileCount.textContent = `0 / ${state.tiles.length}`;
clearScene();
