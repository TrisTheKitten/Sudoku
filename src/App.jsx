import React, { useEffect, useMemo, useRef, useState } from "react";

const N = 9;
const BOX = 3;
const range = (n) => [...Array(n).keys()];
const idx = (r, c) => r * N + c;
const rcOf = (i) => [Math.floor(i / N), i % N];

const peers = (() => {
  const arr = Array(81)
    .fill(0)
    .map(() => new Set());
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
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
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
    const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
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

const LS_KEY = "sudoku_state_v2";
const saveState = (obj) => { try { localStorage.setItem(LS_KEY, JSON.stringify(obj)); } catch {} };
const loadState = () => { try { const s = localStorage.getItem(LS_KEY); return s ? JSON.parse(s) : null; } catch { return null; } };
const THEME_KEY = "sudoku_theme";
const LEADERBOARD_KEY = "sudoku_leaderboard_v1";
const DIFF_WEIGHTS = { Easy: 1, Medium: 1.3, Hard: 1.7, Expert: 2, Master: 2.4, Extreme: 2.8 };
const PAR_TIME = { Easy: 600, Medium: 1200, Hard: 2400, Expert: 3600, Master: 5400, Extreme: 7200 };
const loadLeaderboard = () => { try { const s = localStorage.getItem(LEADERBOARD_KEY); return s ? JSON.parse(s) : []; } catch { return []; } };
const saveLeaderboard = (arr) => { try { localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(arr)); } catch {} };
function computeScore(difficulty, elapsed, mistakes, usedHints, progress) {
  const w = DIFF_WEIGHTS[difficulty] || 1;
  const base = Math.round(1000 * w);
  const par = PAR_TIME[difficulty] || 1200;
  const timeRatio = Math.sqrt(par / Math.max(1, elapsed));
  const timeFactor = Math.max(0.5, Math.min(1.5, timeRatio));
  const mistakePenalty = Math.max(0.5, 1 - mistakes * 0.1);
  const hintPenalty = Math.max(0.5, 1 - usedHints * 0.1);
  const p = Math.max(0, Math.min(1, progress));
  return Math.max(0, Math.round(base * p * timeFactor * mistakePenalty * hintPenalty));
}

function rowOf(i) { return Math.floor(i / 9); }
function colOf(i) { return i % 9; }
function boxStart(r) { return Math.floor(r / 3) * 3; }
function boxIndex(i) { const r = rowOf(i), c = colOf(i); return idx(boxStart(r), boxStart(c)); }
function cellsInRow(r) { return range(9).map((c)=>idx(r,c)); }
function cellsInCol(c) { return range(9).map((r)=>idx(r,c)); }
function cellsInBoxRC(br, bc) { const out=[]; for (let rr=0; rr<3; rr++) for (let cc=0; cc<3; cc++) out.push(idx(br*3+rr, bc*3+cc)); return out; }

function candidatesFor(values, i) {
  if (values[i]) return new Set();
  const used = new Set();
  for (const p of peers[i]) if (values[p]) used.add(values[p]);
  const s = new Set();
  for (let v = 1; v <= 9; v++) if (!used.has(v)) s.add(v);
  return s;
}

export default function SudokuApp() {
  const [difficulty, setDifficulty] = useState("Easy");
  const [solution, setSolution] = useState(Array(81).fill(0));
  const [values, setValues] = useState(Array(81).fill(0));
  const [given, setGiven] = useState(Array(81).fill(false));
  const [locked, setLocked] = useState(Array(81).fill(false));
  const [notes, setNotes] = useState(Array(81).fill(0).map(() => new Set()));
  const [selected, setSelected] = useState(null);
  const [notesMode, setNotesMode] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [paused, setPaused] = useState(false);
  const [won, setWon] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [history, setHistory] = useState([]);
  const [theme, setTheme] = useState("dark");
  const [leaderboard, setLeaderboard] = useState([]);
  const [mobileLbOpen, setMobileLbOpen] = useState(false);

  const [hint, setHint] = useState(null); 
  const [hintStep, setHintStep] = useState(0);
  const [displayedScore, setDisplayedScore] = useState(0);
  const scoreAnimRef = useRef(null);

  const [cellScoreBursts, setCellScoreBursts] = useState([]);
  const burstIdRef = useRef(1);

  const [scoreBump, setScoreBump] = useState(false);
  const prevScoreRef = useRef(0);

  const [animCells, setAnimCells] = useState(new Set());
  const prevCompletedUnitsRef = useRef(new Set());
  const suppressNextUnitAnimRef = useRef(true);

  const workerRef = useRef(null);
  const pendingRef = useRef(new Map());
  const reqIdRef = useRef(1);
  const cacheRef = useRef({ Easy: [], Medium: [], Hard: [], Expert: [], Master: [], Extreme: [] });
  const activeReqRef = useRef(0);
  const savedWinRef = useRef(false);

  useEffect(() => {
    const w = new Worker(new URL("./puzzleWorker.js", import.meta.url), { type: "module" });
    workerRef.current = w;
    w.onmessage = (e) => {
      const { type, requestId, difficulty: diff, solution: sol, puzzle, given: giv } = e.data || {};
      if (type !== "generated") return;
      const resolver = pendingRef.current.get(requestId);
      if (resolver) {
        pendingRef.current.delete(requestId);
        resolver({ solution: sol, puzzle, given: giv, difficulty: diff });
      } else if (diff && cacheRef.current[diff]) {
        cacheRef.current[diff].push({ solution: sol, puzzle, given: giv, difficulty: diff });
      }
    };
    return () => { try { w.terminate(); } catch {} workerRef.current = null; };
  }, []);

  const requestPuzzle = (diff) => new Promise((resolve) => {
    const id = reqIdRef.current++;
    pendingRef.current.set(id, resolve);
    workerRef.current?.postMessage({ type: "generate", difficulty: diff, requestId: id });
  });

  const prefill = (diff, n) => {
    const bucket = cacheRef.current[diff];
    if (!bucket) return;
    const need = Math.max(0, n - bucket.length);
    for (let k = 0; k < need; k++) requestPuzzle(diff).then((p) => { cacheRef.current[diff].push(p); });
  };

  useEffect(() => {
    const t = setInterval(() => { if (!paused && !won) setElapsed((e) => e + 1); }, 1000);
    return () => clearInterval(t);
  }, [paused, won]);

  const fmt = (s) => `${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;

  const newGame = async (diff = difficulty) => {
    const token = ++activeReqRef.current;
    let pack = cacheRef.current[diff]?.shift();
    if (!pack) pack = await requestPuzzle(diff);
    if (activeReqRef.current !== token) return;
    const sol = pack.solution;
    const puzzle = pack.puzzle;
    const giv = pack.given;
    setSolution(sol);
    setValues(puzzle);
    setGiven(giv);
    setLocked(giv.slice());
    setNotes(Array(81).fill(0).map(() => new Set()));
    setSelected(null);
    setNotesMode(false);
    setMistakes(0);
    setHintsLeft(3);
    setPaused(false);
    setWon(false);
    setElapsed(0);
    setHistory([]);
    setHint(null);
    prevCompletedUnitsRef.current = new Set();
    setAnimCells(new Set());
    suppressNextUnitAnimRef.current = true;
    const target = (diff === "Expert" || diff === "Master" || diff === "Extreme") ? 2 : 1;
    prefill(diff, target);
  };

  useEffect(() => {
    const saved = loadState();
    if (saved && saved.solution) {
      setSolution(saved.solution);
      setValues(saved.values);
      setGiven(saved.given);
      setLocked(saved.locked);
      setNotes(saved.notes.map((a) => new Set(a)));
      setSelected(saved.selected);
      setNotesMode(saved.notesMode);
      setMistakes(saved.mistakes);
      setHintsLeft(saved.hintsLeft);
      setPaused(saved.paused ?? false);
      setWon(saved.won);
      setElapsed(saved.elapsed || 0);
      setDifficulty(saved.difficulty || "Easy");
      try { setTheme(saved.theme || localStorage.getItem(THEME_KEY) || "dark"); } catch { setTheme("dark"); }
    } else {
      newGame("Easy");
      try { setTheme(localStorage.getItem(THEME_KEY) || "dark"); } catch { setTheme("dark"); }
    }
  }, []);

  useEffect(() => { setLeaderboard(loadLeaderboard()); }, []);

  useEffect(() => {
    saveState({ solution, values, given, locked, notes: notes.map((s)=>[...s]), selected, notesMode, mistakes, hintsLeft, paused, won, elapsed, difficulty, theme });
  }, [solution, values, given, locked, notes, selected, notesMode, mistakes, hintsLeft, paused, won, elapsed, difficulty, theme]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") root.classList.add("dark"); else root.classList.remove("dark");
    try { localStorage.setItem(THEME_KEY, theme); } catch {}
  }, [theme]);

  useEffect(() => {
    prefill("Expert", 2);
    prefill("Master", 2);
    prefill("Extreme", 2);
    prefill("Hard", 1);
  }, []);

  useEffect(() => { prefill(difficulty, 1); }, [difficulty]);

  const pushHistory = () => setHistory((h)=>[...h, {values:values.slice(), notes:notes.map(s=>new Set([...s])), mistakes, hintsLeft, locked:locked.slice(), selected}].slice(-200));
  const undo = () => setHistory((h)=>{ if(!h.length) return h; const p=h[h.length-1]; setValues(p.values); setNotes(p.notes.map(s=>new Set([...s]))); setMistakes(p.mistakes); setHintsLeft(p.hintsLeft); setLocked(p.locked); setSelected(p.selected); return h.slice(0,-1); });

  const selRow = selected != null ? rowOf(selected) : null;
  const selCol = selected != null ? colOf(selected) : null;
  const selBox = selected != null ? [Math.floor(selRow/3), Math.floor(selCol/3)] : null;
  const sameGroup = (i) => {
    if (selected == null) return false;
    const r = rowOf(i), c = colOf(i);
    const inRow = r === selRow;
    const inCol = c === selCol;
    const inBox = Math.floor(r/3)===selBox[0] && Math.floor(c/3)===selBox[1];
    return inRow || inCol || inBox;
  };

  const setDigit = (d) => {
    if (selected == null || paused || won || locked[selected]) return;
    pushHistory();
    if (notesMode) {
      setNotes((ns)=>{ const cp = ns.map((s)=>new Set([...s])); if (cp[selected].has(d)) cp[selected].delete(d); else cp[selected].add(d); return cp; });
      return;
    }
    if (d === solution[selected] && values[selected] !== solution[selected] && !given[selected] && !locked[selected]) {
      const nextCorrect = progressCorrect + 1;
      const nextRatio = totalPlayable ? nextCorrect / totalPlayable : 0;
      const nextScore = computeScore(difficulty, elapsed, mistakes, usedHints, nextRatio);
      const delta = nextScore - scorePoints;
      if (delta > 0) {
        const id = burstIdRef.current++;
        setCellScoreBursts((arr) => [...arr, { id, index: selected, amount: delta }]);
        setTimeout(() => setCellScoreBursts((arr) => arr.filter((b) => b.id !== id)), 900);
      }
    }
    setValues((v)=>{ const cp=v.slice(); cp[selected]=d; return cp; });
    setNotes((ns)=>{ const cp=ns.map((s)=>new Set([...s])); cp[selected].clear(); return cp; });
    if (d !== solution[selected]) setMistakes((m)=>m+1);
  };
  const erase = () => {
    if (selected == null || paused || won || locked[selected]) return;
    if (values[selected]===0 && notes[selected].size===0) return;
    pushHistory();
    setValues((v)=>{ const cp=v.slice(); cp[selected]=0; return cp; });
    setNotes((ns)=>{ const cp=ns.map((s)=>new Set([...s])); cp[selected].clear(); return cp; });
  };

  function computeHiddenSingle() {
    for (let br=0; br<3; br++) {
      for (let bc=0; bc<3; bc++) {
        const unit = cellsInBoxRC(br, bc);
        for (let d=1; d<=9; d++) {
          const poss = unit.filter((i)=>!locked[i] && values[i]===0 && candidatesFor(values,i).has(d));
          if (poss.length===1) {
            const only = poss[0];
            const digitPositions = range(81).filter((k)=>values[k]===d);
            return { type:"hidden-single", unit:"box", unitCells: unit, cell: only, digit: d, digitPositions };
          }
        }
      }
    }
    for (let r=0; r<9; r++) {
      const unit = cellsInRow(r);
      for (let d=1; d<=9; d++) {
        const poss = unit.filter((i)=>!locked[i] && values[i]===0 && candidatesFor(values,i).has(d));
        if (poss.length===1) {
          const only = poss[0];
          const digitPositions = range(81).filter((k)=>values[k]===d);
          return { type:"hidden-single", unit:"row", unitCells: unit, cell: only, digit: d, digitPositions };
        }
      }
    }
    for (let c=0; c<9; c++) {
      const unit = cellsInCol(c);
      for (let d=1; d<=9; d++) {
        const poss = unit.filter((i)=>!locked[i] && values[i]===0 && candidatesFor(values,i).has(d));
        if (poss.length===1) {
          const only = poss[0];
          const digitPositions = range(81).filter((k)=>values[k]===d);
          return { type:"hidden-single", unit:"col", unitCells: unit, cell: only, digit: d, digitPositions };
        }
      }
    }
    return null;
  }

  function computeNakedSingle() {
    const order = range(81).filter((i)=>!locked[i] && values[i]===0);
    if (selected!=null && values[selected]===0 && !locked[selected]) order.unshift(selected);
    for (const i of order) {
      const cand = [...candidatesFor(values, i)];
      if (cand.length === 1) {
        const d = cand[0];
        const peerHit = peers[i].filter((p)=>values[p]===d);
        const [rr, cc] = rcOf(i);
        const unitCells = cellsInBoxRC(Math.floor(rr/3), Math.floor(cc/3));
        const digitPositions = range(81).filter((k)=>values[k]===d);
        return { type: "naked-single", cell: i, digit: d, peerHit, unit:"box", unitCells, digitPositions };
      }
    }
    return null;
  }

  const showHint = () => {
    if (paused || won || hintsLeft<=0) return;
    const hs = computeHiddenSingle();
    if (hs) { setHintStep(0); setHint(hs); return; }
    const h = computeNakedSingle();
    if (h) { setHintStep(0); setHint(h); }
  };

  const applyHint = () => {
    if (!hint) return;
    const i = hint.cell; const d = hint.digit;
    setValues((v)=>{ const cp=v.slice(); cp[i]=d; return cp; });
    setLocked((l)=>{ const cp=l.slice(); cp[i]=true; return cp; });
    setNotes((ns)=>{ const cp=ns.map((s)=>new Set([...s])); cp[i].clear(); return cp; });
    setHintsLeft((h)=>h-1);
    setHint(null);
  };

  useEffect(()=>{ if (mistakes>=3 && !won) setPaused(true); },[mistakes,won]);
  useEffect(()=>{ const allFilled = values.every((v)=>v!==0); if(!allFilled||won) return; if(values.every((v,i)=>v===solution[i])) setWon(true); },[values,solution,won]);

  useEffect(()=>{
    const onKey=(e)=>{
      if (paused) return;
      const k=e.key;
      if (k>="1"&&k<="9") setDigit(parseInt(k,10));
      else if (k==="Backspace"||k==="Delete"||k==="0") erase();
      else if (["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(k)){
        e.preventDefault();
        if (selected==null) return; const [r,c]=rcOf(selected);
        let rr=r, cc=c; if(k==="ArrowUp") rr=(r+8)%9; if(k==="ArrowDown") rr=(r+1)%9; if(k==="ArrowLeft") cc=(c+8)%9; if(k==="ArrowRight") cc=(c+1)%9; setSelected(idx(rr,cc));
      } else if (k==="n"||k==="N") setNotesMode((x)=>!x);
      else if (k==="z"&&(e.ctrlKey||e.metaKey)) { e.preventDefault(); undo(); }
      else if (k==="h"||k==="H") showHint();
      else if (k==="Escape") setHint(null);
    };
    window.addEventListener("keydown", onKey); return ()=>window.removeEventListener("keydown", onKey);
  },[selected,paused,notesMode,values,locked]);
  const sameValueAsSelected = selected!=null && values[selected] ? values[selected] : null;
  const totalPlayable = useMemo(() => 81 - given.filter(Boolean).length, [given]);
  const progressCorrect = useMemo(() => values.reduce((s, v, i) => s + (v !== 0 && v === solution[i] && !given[i] && !locked[i] ? 1 : 0), 0), [values, solution, given, locked]);
  const usedHints = useMemo(() => Math.max(0, 3 - hintsLeft), [hintsLeft]);
  const progressRatio = useMemo(() => totalPlayable ? progressCorrect / totalPlayable : 0, [progressCorrect, totalPlayable]);
  const scorePoints = useMemo(() => computeScore(difficulty, elapsed, mistakes, usedHints, progressRatio), [difficulty, elapsed, mistakes, usedHints, progressRatio]);
  const sortedLeaderboard = useMemo(() => (Array.isArray(leaderboard) ? leaderboard.slice().sort((a,b)=>b.score - a.score) : []), [leaderboard]);

  useEffect(() => {
    if (scorePoints > prevScoreRef.current) {
      setScoreBump(true);
      setTimeout(() => setScoreBump(false), 180);
    }
    prevScoreRef.current = scorePoints;
  }, [scorePoints]);

  useEffect(() => {
    const from = typeof displayedScore === "number" ? displayedScore : 0;
    const to = scorePoints;
    const durationMs = 600;
    let startTs = null;
    if (scoreAnimRef.current) cancelAnimationFrame(scoreAnimRef.current);
    const step = (ts) => {
      if (startTs == null) startTs = ts;
      const t = Math.min(1, (ts - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(from + (to - from) * eased);
      setDisplayedScore(val);
      if (t < 1) scoreAnimRef.current = requestAnimationFrame(step);
    };
    scoreAnimRef.current = requestAnimationFrame(step);
    return () => { if (scoreAnimRef.current) cancelAnimationFrame(scoreAnimRef.current); };
  }, [scorePoints]);

  useEffect(() => {
    if (won && !savedWinRef.current) {
      const rec = { id: Date.now(), score: scorePoints, difficulty, time: elapsed };
      const next = [rec, ...loadLeaderboard()];
      setLeaderboard(next);
      saveLeaderboard(next);
      savedWinRef.current = true;
    }
    if (!won) savedWinRef.current = false;
  }, [won, scorePoints, difficulty, elapsed]);

  useEffect(() => {
    const completed = new Set();
    for (let r = 0; r < 9; r++) {
      const unit = cellsInRow(r);
      if (unit.every((i) => values[i] !== 0 && values[i] === solution[i])) completed.add(`r-${r}`);
    }
    for (let c = 0; c < 9; c++) {
      const unit = cellsInCol(c);
      if (unit.every((i) => values[i] !== 0 && values[i] === solution[i])) completed.add(`c-${c}`);
    }
    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        const unit = cellsInBoxRC(br, bc);
        if (unit.every((i) => values[i] !== 0 && values[i] === solution[i])) completed.add(`b-${br}-${bc}`);
      }
    }
    if (suppressNextUnitAnimRef.current) {
      prevCompletedUnitsRef.current = completed;
      suppressNextUnitAnimRef.current = false;
      return;
    }
    const prev = prevCompletedUnitsRef.current;
    const newlyCompleted = [...completed].filter((k) => !prev.has(k));
    if (newlyCompleted.length) {
      const toHighlight = new Set();
      for (const key of newlyCompleted) {
        if (key.startsWith("r-")) {
          const r = parseInt(key.split("-")[1], 10);
          cellsInRow(r).forEach((i) => toHighlight.add(i));
        } else if (key.startsWith("c-")) {
          const c = parseInt(key.split("-")[1], 10);
          cellsInCol(c).forEach((i) => toHighlight.add(i));
        } else if (key.startsWith("b-")) {
          const parts = key.split("-");
          const br = parseInt(parts[1], 10);
          const bc = parseInt(parts[2], 10);
          cellsInBoxRC(br, bc).forEach((i) => toHighlight.add(i));
        }
      }
      setAnimCells((prevSet) => new Set([...(prevSet || new Set()), ...toHighlight]));
      setTimeout(() => {
        setAnimCells((prevSet) => {
          const next = new Set(prevSet || new Set());
          toHighlight.forEach((i) => next.delete(i));
          return next;
        });
      }, 700);
    }
    prevCompletedUnitsRef.current = completed;
  }, [values, solution]);

  function cellClasses(i) {
    const [r,c] = rcOf(i);
    const boxRowBorder = r===0
      ? "border-t-4 border-t-slate-400 dark:border-t-[#64748b]"
      : (r===2 || r===5)
        ? "border-b-4 border-b-slate-400 dark:border-b-[#64748b]"
        : (r===8 ? "border-b-4 border-b-slate-400 dark:border-b-[#64748b]" : "");
    const boxColBorder = c===0
      ? "border-l-4 border-l-slate-400 dark:border-l-[#64748b]"
      : (c===2 || c===5)
        ? "border-r-4 border-r-slate-400 dark:border-r-[#64748b]"
        : (c===8 ? "border-r-4 border-r-slate-400 dark:border-r-[#64748b]" : "");

    let bg = "bg-white dark:bg-[#191D24]";
    let ring = "";
    if (selected!=null) {
      if (i===selected) bg = "bg-white dark:bg-[#191D24] ring-4 ring-blue-500 ring-offset-2 ring-offset-white dark:ring-[#93B8EC] dark:ring-offset-[#1F242D]";
      else if (sameGroup(i)) bg = "bg-blue-50 dark:bg-[#262B36]";
    }
    if (sameValueAsSelected && values[i]===sameValueAsSelected && i!==selected) bg = "bg-amber-50 dark:bg-[#2a3f61]";

    if (animCells.has(i)) { bg = "bg-emerald-100 dark:bg-[#1A2E2B]"; ring = " ring-2 ring-emerald-400 dark:ring-emerald-500"; }

    if (hint) {
      bg = "bg-slate-900/20 dark:bg-black/40";
      const inRow = rowOf(i)===rowOf(hint.cell);
      const inCol = colOf(i)===colOf(hint.cell);
      const inBox = Math.floor(rowOf(i)/3)===Math.floor(rowOf(hint.cell)/3) && Math.floor(colOf(i)/3)===Math.floor(colOf(hint.cell)/3);
      const inUnit = Array.isArray(hint.unitCells) && hint.unitCells.includes(i);
      const isDigitPos = Array.isArray(hint.digitPositions) && hint.digitPositions.includes(i);
      if (hintStep===0) {
        if (isDigitPos) bg = "bg-green-200 dark:bg-[#57DBAF]";
        else if (inRow||inCol||inBox) bg = "bg-sky-100 dark:bg-[#2a3f61]";
      } else {
        if (inUnit) { bg = "bg-sky-100 dark:bg-[#2a3f61]"; ring = " ring-2 ring-blue-500 dark:ring-[#93B8EC]"; }
        if (i===hint.cell) bg = "bg-white dark:bg-[#191D24] ring-2 ring-blue-500 dark:ring-[#93B8EC]";
      }
    }

    const wrong = values[i]!==0 && values[i]!==solution[i] && !given[i] && !locked[i] ? "text-red-600 dark:text-[#E06C6C]" : "";
    const lockedCls = locked[i] ? "text-slate-900 dark:text-[#E3E8F2] font-semibold" : "";
    return `relative aspect-square flex items-center justify-center border border-slate-300 dark:border-[#47536B66] transition-colors duration-200${ring} ${boxRowBorder} ${boxColBorder} ${bg} ${wrong} ${lockedCls}`;
  }

  const completedDigits = useMemo(() => {
    const res = {};
    for (let d = 1; d <= 9; d++) {
      const idxs = range(81).filter((i) => solution[i] === d);
      res[d] = idxs.length > 0 && idxs.every((i) => values[i] === d);
    }
    return res;
  }, [solution, values]);

  const numberButton = (n) => (
    <button
      key={n}
      onClick={()=>setDigit(n)}
      className="relative h-14 md:h-16 rounded-xl text-xl font-medium shadow-sm border w-full hover:bg-slate-100 active:scale-[0.98] transition duration-150 ease-out dark:bg-[#1F242D] dark:text-[#E3E8F2] dark:border-[#47536B66] dark:hover:bg-[#212630]"
    >
      {n}
      {completedDigits[n] && (
        <span className="absolute right-2 top-1 text-emerald-600 dark:text-emerald-400" aria-label="completed">
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.707a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        </span>
      )}
    </button>
  );

  const difficulties = ["Easy","Medium","Hard","Expert","Master","Extreme"];

  const toggleTheme = () => setTheme((t)=> (t === "dark" ? "light" : "dark"));

  return (
    <div className="min-h-screen w-full bg-slate-50 text-slate-900 dark:bg-[#191D24] dark:text-[#E3E8F2] transition-colors duration-300 motion-safe:animate-fade-in">
      <div className="max-w-7xl mx-auto p-3 sm:p-4 md:p-6 grid grid-cols-1 lg:grid-cols-[minmax(0,560px)_1fr] gap-4 md:gap-6 motion-safe:animate-fade-in-up">
        <div className="flex flex-col">
          <div className="flex flex-wrap gap-3 justify-between items-center mb-3">
            <div className="flex flex-nowrap gap-1 overflow-x-auto -mx-1 px-1 text-xs sm:text-sm sm:flex-wrap sm:overflow-visible">
              {difficulties.map((d)=>(
                <button
                  key={d}
                  onClick={()=>{setDifficulty(d); newGame(d);}}
                  className={`px-2 sm:px-3 py-1 rounded-full border whitespace-nowrap shrink-0 dark:border-[#47536B66] transition-colors duration-200 ${d===difficulty?"bg-blue-600 text-white dark:bg-[#709DDB]":"bg-white hover:bg-slate-100 dark:bg-[#1F242D] dark:hover:bg-[#212630] dark:text-[#E3E8F2]"}`}
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="flex gap-2 sm:gap-3 items-center text-xs sm:text-sm flex-wrap">
              <div>Mistakes <span className="font-semibold">{mistakes}/3</span></div>
              <div>Progress <span className="font-semibold">{progressCorrect}/{totalPlayable}</span></div>
              <div>Score <span className={`font-semibold inline-block ${scoreBump ? 'motion-safe:animate-pop-in' : ''}`}>{displayedScore}</span></div>
              <div className="flex gap-2 items-center"><span>Time</span><span className="font-semibold">{fmt(elapsed)}</span>
                <button onClick={()=>setPaused((p)=>!p)} className="ml-1 px-2 py-1 rounded border bg-white hover:bg-slate-100 transition-colors duration-200 dark:bg-[#1F242D] dark:border-[#47536B66] dark:hover:bg-[#212630] dark:text-[#E3E8F2]">{paused?"Resume":"Pause"}</button>
                <button onClick={toggleTheme} className="ml-1 px-2 py-1 rounded border bg-white hover:bg-slate-100 transition-colors duration-200 dark:bg-[#1F242D] dark:border-[#47536B66] dark:hover:bg-[#212630] dark:text-[#E3E8F2]">{theme==="dark"?"🌙 Dark":"☀️ Classic"}</button>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full" style={{maxWidth:"560px"}}>
            <div className="grid grid-cols-9 w-full bg-white dark:bg-[#1F242D] rounded-lg overflow-hidden shadow border border-slate-200 dark:border-[#47536B66] transition-colors duration-200 motion-safe:animate-fade-in">
              {range(81).map((i)=>(
                <button key={i} onClick={()=>setSelected(i)} className={cellClasses(i)}>
                  {values[i] ? (
                    <span className={`text-2xl ${given[i]?"text-slate-700 dark:text-[#E3E8F2]":""}`}>{values[i]}</span>
                  ) : notes[i].size ? (
                    <div className="grid grid-cols-3 gap-0.5 text-[10px] leading-none select-none w-full h-full p-1">
                      {range(9).map((k)=>(
                        <div key={k} className="flex justify-center items-center opacity-80">{notes[i].has(k+1)?k+1:""}</div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-transparent">0</span>
                  )}
                  {cellScoreBursts.filter((b)=>b.index===i).map((b)=> (
                    <div key={b.id} className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded text-xs font-semibold bg-white/90 dark:bg-[#1F242D]/90 border border-slate-200 dark:border-[#47536B66] text-blue-600 dark:text-[#93B8EC] shadow-sm motion-safe:animate-score-float">+{b.amount}</div>
                  ))}
                </button>
              ))}
            </div>

            {paused && mistakes<3 && !won && (
              <div className="absolute inset-0 bg-white/80 dark:bg-[#191D24CC] backdrop-blur-sm flex items-center justify-center text-center p-6 rounded-lg motion-safe:animate-fade-in">
                <div className="motion-safe:animate-pop-in">
                  <div className="mb-2 text-xl">Paused</div>
                  <button onClick={()=>setPaused(false)} className="px-4 py-2 rounded bg-blue-600 text-white hover:brightness-110 dark:bg-[#709DDB] dark:text-[#F8F9FC]">Resume</button>
                </div>
              </div>
            )}

            {mistakes>=3 && !won && (
              <div className="absolute inset-0 bg-white/90 dark:bg-[#191D24E6] backdrop-blur flex items-center justify-center text-center p-6 rounded-lg motion-safe:animate-fade-in">
                <div className="motion-safe:animate-pop-in">
                  <div className="mb-2 text-2xl font-semibold">Game Over</div>
                  <div className="mb-3 text-sm">You reached the mistakes limit.</div>
                  <button onClick={()=>newGame(difficulty)} className="px-4 py-2 rounded bg-blue-600 text-white hover:brightness-110 dark:bg-[#709DDB] dark:text-[#F8F9FC]">New game</button>
                </div>
              </div>
            )}

            {won && (
              <div className="absolute inset-0 bg-white/90 dark:bg-[#191D24E6] backdrop-blur flex items-center justify-center text-center p-6 rounded-lg motion-safe:animate-fade-in">
                <div className="motion-safe:animate-pop-in">
                  <div className="mb-2 text-2xl font-semibold">You win!</div>
                  <div className="mb-3 text-sm">Score: {scorePoints} · Time: {fmt(elapsed)} · Mistakes: {mistakes}</div>
                  <button onClick={()=>newGame(difficulty)} className="px-4 py-2 rounded bg-blue-600 text-white hover:brightness-110 dark:bg-[#709DDB] dark:text-[#F8F9FC]">Play again</button>
                </div>
              </div>
            )}

            {hint && (
              <div className="absolute inset-0 rounded-lg pointer-events-none z-40">
                <div className="absolute inset-0 rounded-lg bg-slate-900/60 motion-safe:animate-fade-in z-40"/>
                <div className="pointer-events-auto absolute right-2 top-2 md:right-[-18rem] md:top-6 w-[min(92vw,18rem)] md:w-72 bg-white dark:bg-[#1F242D] dark:text-[#E3E8F2] rounded-xl shadow-xl p-4 flex flex-col gap-3 border border-slate-200 dark:border-[#47536B66] motion-safe:animate-fade-in-up z-50">
                  <div className="text-base font-semibold">Last Remaining Cell</div>
                  {hintStep===0 && (
                    <div className="text-sm text-slate-700">Pay attention to <span className="font-medium text-blue-600">these cells</span> and the highlighted areas</div>
                  )}
                  {hintStep===1 && (
                    <div className="text-sm text-slate-700">In <span className="font-medium text-blue-600">this {hint.unit === 'box' ? 'block' : hint.unit === 'row' ? 'row' : 'column'}</span>, there is only one cell remaining that can contain <span className="font-semibold">{hint.digit}</span></div>
                  )}
                  {hintStep===2 && (
                    <div className="text-sm text-slate-700">Since it is the only possible option, this cell must be <span className="font-semibold">{hint.digit}</span>.</div>
                  )}
                  <div className="flex justify-between items-center">
                    <button onClick={()=>setHintStep((s)=>Math.max(0,s-1))} disabled={hintStep===0} className={`grid place-items-center w-9 h-9 rounded-full border ${hintStep===0?"bg-white text-slate-400":"bg-white hover:bg-slate-100 text-slate-700"}`}>←</button>
                    <div className="flex gap-1" aria-hidden>
                      <span className={`h-1.5 w-1.5 rounded-full ${hintStep===0?"bg-blue-500":"bg-slate-300"}`}/>
                      <span className={`h-1.5 w-1.5 rounded-full ${hintStep===1?"bg-blue-500":"bg-slate-300"}`}/>
                      <span className={`h-1.5 w-1.5 rounded-full ${hintStep===2?"bg-blue-500":"bg-slate-300"}`}/>
                    </div>
                    {hintStep<2 ? (
                      <button onClick={()=>setHintStep((s)=>Math.min(2,s+1))} className="h-9 w-9 grid place-items-center rounded-full bg-blue-600 text-white hover:brightness-110 dark:bg-[#709DDB] dark:text-[#F8F9FC]">→</button>
                    ) : (
                      <button onClick={applyHint} className="h-9 w-9 grid place-items-center rounded-full bg-blue-600 text-white hover:brightness-110 dark:bg-[#709DDB] dark:text-[#F8F9FC]">✓</button>
                    )}
                  </div>
                  <button onClick={()=>setHint(null)} className="text-xs text-slate-500 dark:text-[#94A0B8] underline self-center">Close</button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-3 text-center text-xs sm:text-sm text-slate-600 dark:text-[#94A0B8] hidden sm:block">Select a cell, then tap a number to fill in the cell</div>
        </div>

        <div className="flex flex-col gap-3 md:gap-4 motion-safe:animate-fade-in-up">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <button onClick={undo} className="flex items-center justify-center gap-2 h-11 sm:h-12 rounded-xl border bg-white hover:bg-slate-100 transition-colors duration-150 dark:bg-[#1F242D] dark:text-[#E3E8F2] dark:border-[#47536B66] dark:hover:bg-[#212630]" title="Undo (Ctrl/Cmd+Z)"><span className="text-xl">↶</span><span>Undo</span></button>
            <button onClick={erase} className="flex items-center justify-center gap-2 h-11 sm:h-12 rounded-xl border bg-white hover:bg-slate-100 transition-colors duration-150 dark:bg-[#1F242D] dark:text-[#E3E8F2] dark:border-[#47536B66] dark:hover:bg-[#212630]" title="Erase (Del)"><span className="text-xl">⌫</span><span>Erase</span></button>
            <button onClick={()=>setNotesMode((x)=>!x)} className={`flex items-center justify-center gap-2 h-11 sm:h-12 rounded-xl border transition-colors duration-150 ${notesMode?"bg-blue-600 text-white dark:bg-[#709DDB] dark:text-[#F8F9FC]":"bg-white hover:bg-slate-100 dark:bg-[#1F242D] dark:hover:bg-[#212630] dark:text-[#E3E8F2] dark:border-[#47536B66]"}`} title="Toggle notes (N)"><span className="text-xl">✎</span><span>Notes {notesMode?"ON":"OFF"}</span></button>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[1,2,3,4,5,6,7,8,9].map(numberButton)}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:gap-3">
            <button onClick={showHint} disabled={hintsLeft<=0} className="h-12 sm:h-14 rounded-xl border bg-white hover:bg-slate-100 transition-colors duration-150 flex items-center justify-center gap-2 dark:bg-[#1F242D] dark:text-[#E3E8F2] dark:border-[#47536B66] dark:hover:bg-[#212630]"><span className="text-xl">💡</span><span>Hint ({hintsLeft})</span></button>
            <button onClick={()=>newGame(difficulty)} className="h-12 sm:h-14 rounded-xl bg-blue-600 text-white hover:brightness-110 transition-colors duration-150 dark:bg-[#709DDB] dark:text-[#F8F9FC]">New Game</button>
          </div>

          <div className="text-xs text-slate-500 hidden sm:block">Shortcuts: 1–9 to enter, 0/Delete to erase, arrows to move, N for notes, H for hint, Ctrl/Cmd+Z undo.</div>

          <div className="sm:hidden">
            <button onClick={()=>setMobileLbOpen(v=>!v)} className="w-full h-11 rounded-xl border bg-white hover:bg-slate-100 transition-colors duration-150 dark:bg-[#1F242D] dark:text-[#E3E8F2] dark:border-[#47536B66] dark:hover:bg-[#212630] flex items-center justify-between px-3 text-sm">
              <span>Leaderboard</span>
              <span>{mobileLbOpen?"▲":"▼"}</span>
            </button>
            {mobileLbOpen && (
              <div className="mt-2 rounded-xl border bg-white dark:bg-[#1F242D] dark:border-[#47536B66] p-3">
                {sortedLeaderboard.length ? (
                  <ul className="divide-y divide-slate-200 dark:divide-[#47536B66]">
                    {sortedLeaderboard.slice(0, 10).map((r, i) => (
                      <li key={r.id ?? i} className="py-2 text-sm grid grid-cols-[1fr_auto_auto] gap-2 items-center">
                        <span className="truncate">{i+1}. {r.difficulty}</span>
                        <span className="tabular-nums">{fmt(r.time || 0)}</span>
                        <span className="font-semibold">{r.score}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-sm text-slate-500 dark:text-[#94A0B8]">No completed games yet</div>
                )}
              </div>
            )}
          </div>

          <div className="hidden sm:block rounded-xl border bg-white dark:bg-[#1F242D] dark:border-[#47536B66] p-3">
            <div className="mb-2 font-semibold">Leaderboard</div>
            {sortedLeaderboard.length ? (
              <ul className="divide-y divide-slate-200 dark:divide-[#47536B66]">
                {sortedLeaderboard.slice(0, 10).map((r, i) => (
                  <li key={r.id ?? i} className="py-2 text-sm grid grid-cols-[1fr_auto_auto] gap-2 items-center">
                    <span className="truncate">{i+1}. {r.difficulty}</span>
                    <span className="tabular-nums">{fmt(r.time || 0)}</span>
                    <span className="font-semibold">{r.score}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-sm text-slate-500 dark:text-[#94A0B8]">No completed games yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
