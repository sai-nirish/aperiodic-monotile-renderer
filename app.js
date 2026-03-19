const canvas = document.querySelector("#scene");
const ctx = canvas.getContext("2d");

const startButton = document.querySelector("#start-button");
const resetButton = document.querySelector("#reset-button");
const delayInput = document.querySelector("#delay-input");
const delayOutput = document.querySelector("#delay-output");
const tileCount = document.querySelector("#tile-count");

const SQRT3 = Math.sqrt(3);
const HALF_SQRT3 = SQRT3 * 0.5;
const IDENT = [1, 0, 0, 0, 1, 0];
const SUBSTITUTION_LEVEL = 3;

const colors = {
  H1: "#0089d4",
  H: "#94cdeb",
  T: "#fbfbfb",
  P: "#f0efe9",
  F: "#bdbdbd",
};

const state = {
  delay: Number(delayInput.value),
  runId: 0,
  tiles: [],
};

function pt(x, y) {
  return { x, y };
}

function hexPt(x, y) {
  return pt(x + (0.5 * y), HALF_SQRT3 * y);
}

function inv(T) {
  const det = (T[0] * T[4]) - (T[1] * T[3]);
  return [
    T[4] / det,
    -T[1] / det,
    ((T[1] * T[5]) - (T[2] * T[4])) / det,
    -T[3] / det,
    T[0] / det,
    ((T[2] * T[3]) - (T[0] * T[5])) / det,
  ];
}

function mul(A, B) {
  return [
    (A[0] * B[0]) + (A[1] * B[3]),
    (A[0] * B[1]) + (A[1] * B[4]),
    (A[0] * B[2]) + (A[1] * B[5]) + A[2],
    (A[3] * B[0]) + (A[4] * B[3]),
    (A[3] * B[1]) + (A[4] * B[4]),
    (A[3] * B[2]) + (A[4] * B[5]) + A[5],
  ];
}

function padd(a, b) {
  return pt(a.x + b.x, a.y + b.y);
}

function psub(a, b) {
  return pt(a.x - b.x, a.y - b.y);
}

function trot(angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, -s, 0, s, c, 0];
}

function ttrans(tx, ty) {
  return [1, 0, tx, 0, 1, ty];
}

function rotAbout(p, angle) {
  return mul(ttrans(p.x, p.y), mul(trot(angle), ttrans(-p.x, -p.y)));
}

function transPt(M, P) {
  return pt(
    (M[0] * P.x) + (M[1] * P.y) + M[2],
    (M[3] * P.x) + (M[4] * P.y) + M[5],
  );
}

function matchSeg(p, q) {
  return [q.x - p.x, p.y - q.y, p.x, q.y - p.y, q.x - p.x, p.y];
}

function matchTwo(p1, q1, p2, q2) {
  return mul(matchSeg(p2, q2), inv(matchSeg(p1, q1)));
}

function intersect(p1, q1, p2, q2) {
  const d = ((q2.y - p2.y) * (q1.x - p1.x)) - ((q2.x - p2.x) * (q1.y - p1.y));
  const uA = (((q2.x - p2.x) * (p1.y - p2.y)) - ((q2.y - p2.y) * (p1.x - p2.x))) / d;
  return pt(
    p1.x + (uA * (q1.x - p1.x)),
    p1.y + (uA * (q1.y - p1.y)),
  );
}

const hatOutline = [
  hexPt(0, 0),
  hexPt(-1, -1),
  hexPt(0, -2),
  hexPt(2, -2),
  hexPt(2, -1),
  hexPt(4, -2),
  hexPt(5, -1),
  hexPt(4, 0),
  hexPt(3, 0),
  hexPt(2, 2),
  hexPt(0, 3),
  hexPt(0, 2),
  hexPt(-1, 2),
];

class HatTile {
  constructor(label) {
    this.label = label;
    this.shape = hatOutline;
  }
}

class MetaTile {
  constructor(shape) {
    this.shape = shape;
    this.children = [];
  }

  addChild(T, geom) {
    this.children.push({ T, geom });
  }

  evalChild(childIndex, pointIndex) {
    return transPt(this.children[childIndex].T, this.children[childIndex].geom.shape[pointIndex]);
  }

  recentre() {
    let cx = 0;
    let cy = 0;
    for (const p of this.shape) {
      cx += p.x;
      cy += p.y;
    }
    cx /= this.shape.length;
    cy /= this.shape.length;

    const delta = pt(-cx, -cy);
    for (let index = 0; index < this.shape.length; index += 1) {
      this.shape[index] = padd(this.shape[index], delta);
    }

    const M = ttrans(-cx, -cy);
    for (const child of this.children) {
      child.T = mul(M, child.T);
    }
  }
}

const H1Hat = new HatTile("H1");
const HHat = new HatTile("H");
const THat = new HatTile("T");
const PHat = new HatTile("P");
const FHat = new HatTile("F");

const HInit = (() => {
  const outline = [
    pt(0, 0),
    pt(4, 0),
    pt(4.5, HALF_SQRT3),
    pt(2.5, 5 * HALF_SQRT3),
    pt(1.5, 5 * HALF_SQRT3),
    pt(-0.5, HALF_SQRT3),
  ];
  const meta = new MetaTile(outline);

  meta.addChild(matchTwo(hatOutline[5], hatOutline[7], outline[5], outline[0]), HHat);
  meta.addChild(matchTwo(hatOutline[9], hatOutline[11], outline[1], outline[2]), HHat);
  meta.addChild(matchTwo(hatOutline[5], hatOutline[7], outline[3], outline[4]), HHat);

  meta.addChild(
    mul(
      ttrans(2.5, HALF_SQRT3),
      mul([-0.5, -HALF_SQRT3, 0, HALF_SQRT3, -0.5, 0], [0.5, 0, 0, 0, -0.5, 0]),
    ),
    H1Hat,
  );

  return meta;
})();

const TInit = (() => {
  const outline = [pt(0, 0), pt(3, 0), pt(1.5, 3 * HALF_SQRT3)];
  const meta = new MetaTile(outline);
  meta.addChild([0.5, 0, 0.5, 0, 0.5, HALF_SQRT3], THat);
  return meta;
})();

const PInit = (() => {
  const outline = [pt(0, 0), pt(4, 0), pt(3, 2 * HALF_SQRT3), pt(-1, 2 * HALF_SQRT3)];
  const meta = new MetaTile(outline);

  meta.addChild([0.5, 0, 1.5, 0, 0.5, HALF_SQRT3], PHat);
  meta.addChild(
    mul(
      ttrans(0, 2 * HALF_SQRT3),
      mul([0.5, HALF_SQRT3, 0, -HALF_SQRT3, 0.5, 0], [0.5, 0, 0, 0, 0.5, 0]),
    ),
    PHat,
  );

  return meta;
})();

const FInit = (() => {
  const outline = [
    pt(0, 0),
    pt(3, 0),
    pt(3.5, HALF_SQRT3),
    pt(3, 2 * HALF_SQRT3),
    pt(-1, 2 * HALF_SQRT3),
  ];
  const meta = new MetaTile(outline);

  meta.addChild([0.5, 0, 1.5, 0, 0.5, HALF_SQRT3], FHat);
  meta.addChild(
    mul(
      ttrans(0, 2 * HALF_SQRT3),
      mul([0.5, HALF_SQRT3, 0, -HALF_SQRT3, 0.5, 0], [0.5, 0, 0, 0, 0.5, 0]),
    ),
    FHat,
  );

  return meta;
})();

function constructPatch(H, T, P, F) {
  const rules = [
    ["H"],
    [0, 0, "P", 2],
    [1, 0, "H", 2],
    [2, 0, "P", 2],
    [3, 0, "H", 2],
    [4, 4, "P", 2],
    [0, 4, "F", 3],
    [2, 4, "F", 3],
    [4, 1, 3, 2, "F", 0],
    [8, 3, "H", 0],
    [9, 2, "P", 0],
    [10, 2, "H", 0],
    [11, 4, "P", 2],
    [12, 0, "H", 2],
    [13, 0, "F", 3],
    [14, 2, "F", 1],
    [15, 3, "H", 4],
    [8, 2, "F", 1],
    [17, 3, "H", 0],
    [18, 2, "P", 0],
    [19, 2, "H", 2],
    [20, 4, "F", 3],
    [20, 0, "P", 2],
    [22, 0, "H", 2],
    [23, 4, "F", 3],
    [23, 0, "F", 3],
    [16, 0, "P", 2],
    [9, 4, 0, 2, "T", 2],
    [4, 0, "F", 3],
  ];

  const ret = new MetaTile([]);
  const shapes = { H, T, P, F };

  for (const rule of rules) {
    if (rule.length === 1) {
      ret.addChild(IDENT, shapes[rule[0]]);
      continue;
    }

    if (rule.length === 4) {
      const poly = ret.children[rule[0]].geom.shape;
      const T0 = ret.children[rule[0]].T;
      const P0 = transPt(T0, poly[(rule[1] + 1) % poly.length]);
      const Q0 = transPt(T0, poly[rule[1]]);
      const nextShape = shapes[rule[2]];
      const nextPoly = nextShape.shape;

      ret.addChild(
        matchTwo(nextPoly[rule[3]], nextPoly[(rule[3] + 1) % nextPoly.length], P0, Q0),
        nextShape,
      );
      continue;
    }

    const childP = ret.children[rule[0]];
    const childQ = ret.children[rule[2]];
    const P0 = transPt(childQ.T, childQ.geom.shape[rule[3]]);
    const Q0 = transPt(childP.T, childP.geom.shape[rule[1]]);
    const nextShape = shapes[rule[4]];
    const nextPoly = nextShape.shape;

    ret.addChild(
      matchTwo(nextPoly[rule[5]], nextPoly[(rule[5] + 1) % nextPoly.length], P0, Q0),
      nextShape,
    );
  }

  return ret;
}

function constructMetatiles(patch) {
  const bps1 = patch.evalChild(8, 2);
  const bps2 = patch.evalChild(21, 2);
  const rbps = transPt(rotAbout(bps1, -(2 * Math.PI) / 3), bps2);

  const p72 = patch.evalChild(7, 2);
  const p252 = patch.evalChild(25, 2);

  const llc = intersect(bps1, rbps, patch.evalChild(6, 2), p72);
  let w = psub(patch.evalChild(6, 2), llc);

  const newHOutline = [llc, bps1];
  w = transPt(trot(-Math.PI / 3), w);
  newHOutline.push(padd(newHOutline[1], w));
  newHOutline.push(patch.evalChild(14, 2));
  w = transPt(trot(-Math.PI / 3), w);
  newHOutline.push(psub(newHOutline[3], w));
  newHOutline.push(patch.evalChild(6, 2));

  const newH = new MetaTile(newHOutline);
  for (const child of [0, 9, 16, 27, 26, 6, 1, 8, 10, 15]) {
    newH.addChild(patch.children[child].T, patch.children[child].geom);
  }

  const newPOutline = [p72, padd(p72, psub(bps1, llc)), bps1, llc];
  const newP = new MetaTile(newPOutline);
  for (const child of [7, 2, 3, 4, 28]) {
    newP.addChild(patch.children[child].T, patch.children[child].geom);
  }

  const newFOutline = [
    bps2,
    patch.evalChild(24, 2),
    patch.evalChild(25, 0),
    p252,
    padd(p252, psub(llc, bps1)),
  ];
  const newF = new MetaTile(newFOutline);
  for (const child of [21, 20, 22, 23, 24, 25]) {
    newF.addChild(patch.children[child].T, patch.children[child].geom);
  }

  const AAA = newHOutline[2];
  const BBB = padd(newHOutline[1], psub(newHOutline[4], newHOutline[5]));
  const CCC = transPt(rotAbout(BBB, -Math.PI / 3), AAA);
  const newT = new MetaTile([BBB, CCC, AAA]);
  newT.addChild(patch.children[11].T, patch.children[11].geom);

  newH.recentre();
  newP.recentre();
  newF.recentre();
  newT.recentre();

  return [newH, newT, newP, newF];
}

function buildHierarchy(level) {
  let tiles = [HInit, TInit, PInit, FInit];
  let depth = 1;

  while (depth < level) {
    const patch = constructPatch(...tiles);
    tiles = constructMetatiles(patch);
    depth += 1;
  }

  return { tiles, depth };
}

function collectHatTiles(geom, T, depth, out) {
  if (geom instanceof HatTile) {
    out.push({ label: geom.label, transform: T });
    return;
  }

  if (depth <= 0) {
    return;
  }

  for (const child of geom.children) {
    collectHatTiles(child.geom, mul(T, child.T), depth - 1, out);
  }
}

function polygonCentroid(poly) {
  let x = 0;
  let y = 0;
  for (const p of poly) {
    x += p.x;
    y += p.y;
  }
  return pt(x / poly.length, y / poly.length);
}

function makeRenderableTiles() {
  const hierarchy = buildHierarchy(SUBSTITUTION_LEVEL);
  const root = hierarchy.tiles[0];
  const hats = [];
  collectHatTiles(root, IDENT, hierarchy.depth, hats);

  const worldTiles = hats.map((hat) => {
    const poly = hatOutline.map((p) => transPt(hat.transform, p));
    return {
      label: hat.label,
      poly,
      center: polygonCentroid(poly),
    };
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const tile of worldTiles) {
    for (const p of tile.poly) {
      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }

  const margin = 60;
  const w = maxX - minX;
  const h = maxY - minY;
  const scale = Math.min((canvas.width - (2 * margin)) / w, (canvas.height - (2 * margin)) / h);

  function toCanvasPoint(p) {
    return pt(
      margin + ((p.x - minX) * scale),
      canvas.height - (margin + ((p.y - minY) * scale)),
    );
  }

  const cx = canvas.width * 0.5;
  const cy = canvas.height * 0.5;

  const renderable = worldTiles.map((tile) => {
    const points = tile.poly.map(toCanvasPoint);
    const center = polygonCentroid(points);
    return {
      label: tile.label,
      color: colors[tile.label],
      points,
      center,
      dist: Math.hypot(center.x - cx, center.y - cy),
      angle: Math.atan2(center.y - cy, center.x - cx),
    };
  });

  renderable.sort((a, b) => {
    if (a.dist !== b.dist) {
      return a.dist - b.dist;
    }
    return a.angle - b.angle;
  });

  return renderable;
}

function drawBackdrop() {
  const step = 56;
  ctx.save();
  ctx.strokeStyle = "rgba(34, 49, 40, 0.08)";
  ctx.lineWidth = 1;

  for (let x = 0; x <= canvas.width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  for (let y = 0; y <= canvas.height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.restore();
}

function clearScene() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackdrop();
}

function tracePolygon(points) {
  for (let index = 0; index < points.length; index += 1) {
    const p = points[index];
    if (index === 0) {
      ctx.moveTo(p.x, p.y);
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.closePath();
}

function drawTile(tile, highlight = false) {
  ctx.save();
  ctx.shadowColor = "rgba(31, 42, 33, 0.14)";
  ctx.shadowBlur = highlight ? 18 : 9;
  ctx.shadowOffsetY = highlight ? 10 : 5;

  ctx.beginPath();
  tracePolygon(tile.points);
  ctx.fillStyle = tile.color;
  ctx.fill();

  ctx.shadowColor = "transparent";
  ctx.lineWidth = highlight ? 3.5 : 1.8;
  ctx.strokeStyle = highlight ? "#111a14" : "#223128";
  ctx.stroke();

  ctx.globalAlpha = 0.14;
  ctx.fillStyle = "#fff8ec";
  ctx.beginPath();
  tracePolygon(tile.points);
  ctx.fill();

  ctx.restore();
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function updateCounter(rendered) {
  tileCount.textContent = `${rendered} / ${state.tiles.length}`;
}

function redrawThrough(index, highlightNewest) {
  clearScene();
  for (let i = 0; i <= index; i += 1) {
    drawTile(state.tiles[i], highlightNewest && i === index);
  }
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

    redrawThrough(index, true);
    updateCounter(index + 1);
    await sleep(state.delay);

    if (runId !== state.runId) {
      return;
    }

    redrawThrough(index, false);
    await sleep(Math.max(16, state.delay * 0.25));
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

state.tiles = makeRenderableTiles();
delayOutput.value = `${state.delay} ms`;
tileCount.textContent = `0 / ${state.tiles.length}`;
clearScene();
