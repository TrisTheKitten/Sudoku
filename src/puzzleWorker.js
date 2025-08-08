const N = 9;
const BOX = 3;
const range = (n) => [...Array(n).keys()];
const idx = (r, c) => r * N + c;
const rcOf = (i) => [Math.floor(i / N), i % N];

const peers = (() => {
  const arr = Array(81).fill(0).map(() => new Set());
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const i = idx(r, c);
      for (let k = 0; k < N; k++) {
        if (k !== c) arr[i].add(idx(r, k));
        if (k !== r) arr[i].add(idx(k, c));
      }
      const br = Math.floor(r / BOX) * BOX;
      const bc = Math.floor(c / BOX) * BOX;
      for (let rr = 0; rr < BOX; rr++)
        for (let cc = 0; cc < BOX; cc++) {
          const j = idx(br + rr, bc + cc);
          if (j !== i) arr[i].add(j);
        }
    }
  }
  return arr.map((s) => [...s]);
})();

const shuffle = (a) => {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

function isSafe(grid, pos, val) {
  for (const p of peers[pos]) if (grid[p] === val) return false;
  return true;
}

function solveBacktrack(grid, countOnly = false, limit = 2) {
  const g = grid.slice();
  const empties = [];
  for (let i = 0; i < 81; i++) if (!g[i]) empties.push(i);

  let solutions = 0;
  function bt(k) {
    if (solutions >= limit) return;
    if (k === empties.length) {
      solutions += 1;
      return;
    }
    const i = empties[k];
    const nums = shuffle([1,2,3,4,5,6,7,8,9]);
    for (const v of nums) {
      if (isSafe(g, i, v)) {
        g[i] = v;
        bt(k + 1);
        g[i] = 0;
        if (solutions >= limit && countOnly) return;
      }
    }
  }
  bt(0);
  if (countOnly) return solutions;

  const g2 = grid.slice();
  const empties2 = [];
  for (let i = 0; i < 81; i++) if (!g2[i]) empties2.push(i);
  function btFill(k) {
    if (k === empties2.length) return true;
    const i = empties2[k];
    const nums = shuffle([1,2,3,4,5,6,7,8,9]);
    for (const v of nums) {
      if (isSafe(g2, i, v)) {
        g2[i] = v;
        if (btFill(k + 1)) return true;
        g2[i] = 0;
      }
    }
    return false;
  }
  btFill(0);
  return g2;
}

function generateSolved() {
  return solveBacktrack(Array(81).fill(0));
}

function countSolutions(grid, limit = 2) {
  const g = grid.slice();
  const order = [];
  for (let i = 0; i < 81; i++) if (!g[i]) order.push(i);
  let solutions = 0;
  function bt(k) {
    if (solutions >= limit) return;
    if (k === order.length) {
      solutions += 1;
      return;
    }
    const i = order[k];
    for (let v = 1; v <= 9; v++) {
      if (isSafe(g, i, v)) {
        g[i] = v;
        bt(k + 1);
        g[i] = 0;
        if (solutions >= limit) return;
      }
    }
  }
  bt(0);
  return solutions;
}

const DIFF_CLUES = {
  Easy: [36, 49],
  Medium: [32, 35],
  Hard: [28, 31],
  Expert: [26, 27],
  Master: [24, 25],
  Extreme: [22, 23],
};

function symmetricIndex(i) {
  const [r, c] = rcOf(i);
  return idx(8 - r, 8 - c);
}

function makePuzzle(solution, difficulty = "Easy") {
  const [minClues, maxClues] = DIFF_CLUES[difficulty] || DIFF_CLUES.Easy;
  const targetClues = Math.floor(minClues + Math.random() * (maxClues - minClues + 1));
  let bestGrid = null;
  let bestClues = 81;
  const rounds = 30;
  for (let round = 0; round < rounds; round++) {
    const grid = solution.slice();
    let cells = shuffle(range(81));
    let removed = 0;
    const toRemove = 81 - targetClues;
    let attempts = 0;
    while (removed < toRemove && cells.length && attempts < 5000) {
      attempts++;
      const i = cells.pop();
      const j = symmetricIndex(i);
      const wasI = grid[i];
      const wasJ = grid[j];
      if (grid[i] === 0) continue;
      grid[i] = 0;
      if (i !== j) grid[j] = 0;
      const uniq = countSolutions(grid, 2) === 1;
      if (!uniq) {
        grid[i] = wasI;
        if (i !== j) grid[j] = wasJ;
        continue;
      }
      removed += i === j ? 1 : 2;
    }
    const clues = grid.filter((v) => v !== 0).length;
    if (clues < bestClues) { bestClues = clues; bestGrid = grid.slice(); }
    if (clues >= minClues && clues <= maxClues) return grid;
  }
  return bestGrid || solution.slice();
}

function generate(difficulty) {
  const sol = generateSolved();
  const puzzle = makePuzzle(sol, difficulty);
  const given = puzzle.map((v) => v !== 0);
  return { solution: sol, puzzle, given, difficulty };
}

self.onmessage = (e) => {
  const { type, difficulty, requestId } = e.data || {};
  if (type === "generate") {
    const res = generate(difficulty);
    self.postMessage({ type: "generated", requestId: requestId || null, ...res });
  }
};
