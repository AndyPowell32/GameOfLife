import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GRID_COLS,
  GRID_ROWS,
  PATTERN_PRESETS,
  type CycleInfo,
  type PatternPreset,
  countAliveCells,
  createEmptyGrid,
  createGridFromPreset,
  createRandomGrid,
  serializeBoardState,
  stepGrid,
} from './game/lifeEngine';
import { LifeCanvas } from './components/LifeCanvas';
import { ControlDeck } from './components/ControlDeck';

const INITIAL_PRESET = PATTERN_PRESETS[0]; // Gosper Glider Gun
const MAX_HISTORY_POINTS = 64;
const MAX_SEEN_STATES = 4500;

export default function App() {
  const [initialGrid, setInitialGrid] = useState<Uint8Array>(() =>
    createGridFromPreset(INITIAL_PRESET)
  );
  const [grid, setGrid] = useState<Uint8Array>(() => new Uint8Array(initialGrid));
  const [generation, setGeneration] = useState<number>(0);
  const [population, setPopulation] = useState<number>(() =>
    countAliveCells(initialGrid)
  );
  const [populationHistory, setPopulationHistory] = useState<number[]>(() => [
    countAliveCells(initialGrid),
  ]);
  const [cycleInfo, setCycleInfo] = useState<CycleInfo | null>(null);

  const [isRunning, setIsRunning] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [speed, setSpeed] = useState<number>(12);
  const [wrapEdges, setWrapEdges] = useState<boolean>(true);
  const [showGridLines, setShowGridLines] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    INITIAL_PRESET.id
  );

  const gridRef = useRef(grid);
  gridRef.current = grid;
  const wrapEdgesRef = useRef(wrapEdges);
  wrapEdgesRef.current = wrapEdges;
  const generationRef = useRef(generation);
  generationRef.current = generation;
  const cycleInfoRef = useRef<CycleInfo | null>(cycleInfo);
  cycleInfoRef.current = cycleInfo;
  const seenStatesRef = useRef<Map<string, number>>(
    new Map([[serializeBoardState(initialGrid), 0]])
  );

  const resetCycleTracking = useCallback((board: Uint8Array, gen: number) => {
    seenStatesRef.current = new Map([[serializeBoardState(board), gen]]);
    cycleInfoRef.current = null;
    setCycleInfo(null);
  }, []);

  const advanceGeneration = useCallback(() => {
    const nextGen = generationRef.current + 1;
    generationRef.current = nextGen;

    const { next, population: nextPop } = stepGrid(
      gridRef.current,
      wrapEdgesRef.current
    );
    gridRef.current = next;
    setGrid(next);
    setGeneration(nextGen);
    setPopulation(nextPop);
    setPopulationHistory((prev) => {
      const updated = [...prev, nextPop];
      return updated.length > MAX_HISTORY_POINTS
        ? updated.slice(updated.length - MAX_HISTORY_POINTS)
        : updated;
    });

    if (cycleInfoRef.current === null) {
      const stateKey = serializeBoardState(next);
      const prevGen = seenStatesRef.current.get(stateKey);
      if (prevGen !== undefined) {
        const detected: CycleInfo = {
          period: nextGen - prevGen,
          cycleStartGen: prevGen,
          detectedAtGen: nextGen,
          isExtinct: nextPop === 0,
        };
        cycleInfoRef.current = detected;
        setCycleInfo(detected);
      } else {
        seenStatesRef.current.set(stateKey, nextGen);
        if (seenStatesRef.current.size > MAX_SEEN_STATES) {
          const oldestKey = seenStatesRef.current.keys().next().value;
          if (oldestKey !== undefined) {
            seenStatesRef.current.delete(oldestKey);
          }
        }
      }
    }
  }, []);

  // Simulation loop driven by speed (gen/s)
  useEffect(() => {
    if (!isRunning) return;
    const intervalMs = Math.max(16, Math.round(1000 / speed));
    const timer = window.setInterval(advanceGeneration, intervalMs);
    return () => window.clearInterval(timer);
  }, [isRunning, speed, advanceGeneration]);

  // Keyboard shortcuts: Space (Play/Pause), Right Arrow (Step when paused)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        if (tag === 'BUTTON') return; // Avoid double-toggling focused buttons
        e.preventDefault();
        setIsRunning((prev) => !prev);
      } else if (e.code === 'ArrowRight' && !isRunning) {
        e.preventDefault();
        advanceGeneration();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRunning, advanceGeneration]);

  const handleSetCell = useCallback(
    (col: number, row: number, alive: boolean) => {
      const idx = row * GRID_COLS + col;
      const currentVal = gridRef.current[idx] > 0;
      if (currentVal === alive) return;

      const updated = new Uint8Array(gridRef.current);
      updated[idx] = alive ? 1 : 0;
      gridRef.current = updated;
      setGrid(updated);

      const nextPop = countAliveCells(updated);
      setPopulation(nextPop);
      setActivePresetId(null);
      resetCycleTracking(updated, generationRef.current);

      if (generationRef.current === 0) {
        setInitialGrid(new Uint8Array(updated));
        setPopulationHistory([nextPop]);
      }
    },
    [resetCycleTracking]
  );

  const loadNewBoard = useCallback(
    (nextGrid: Uint8Array, presetId: string | null) => {
      const snapshot = new Uint8Array(nextGrid);
      const pop = countAliveCells(snapshot);
      gridRef.current = snapshot;
      generationRef.current = 0;
      setInitialGrid(snapshot);
      setGrid(new Uint8Array(snapshot));
      setGeneration(0);
      setPopulation(pop);
      setPopulationHistory([pop]);
      setActivePresetId(presetId);
      resetCycleTracking(snapshot, 0);
    },
    [resetCycleTracking]
  );

  const handleSelectPreset = useCallback(
    (preset: PatternPreset) => {
      loadNewBoard(createGridFromPreset(preset), preset.id);
    },
    [loadNewBoard]
  );

  const handleRandomize = useCallback(() => {
    loadNewBoard(createRandomGrid(0.26), null);
  }, [loadNewBoard]);

  const handleClear = useCallback(() => {
    setIsRunning(false);
    loadNewBoard(createEmptyGrid(), null);
  }, [loadNewBoard]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    const snapshot = new Uint8Array(initialGrid);
    const pop = countAliveCells(snapshot);
    gridRef.current = snapshot;
    generationRef.current = 0;
    setGrid(snapshot);
    setGeneration(0);
    setPopulation(pop);
    setPopulationHistory([pop]);
    resetCycleTracking(snapshot, 0);
  }, [initialGrid, resetCycleTracking]);

  const handleToggleWrapEdges = useCallback(() => {
    setWrapEdges((prev) => !prev);
    resetCycleTracking(gridRef.current, generationRef.current);
  }, [resetCycleTracking]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Minimal Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-[1360px] mx-auto px-6 py-4 flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Conway&rsquo;s Game of Life
          </h1>
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              {GRID_COLS} &times; {GRID_ROWS} grid
            </span>
            <span aria-hidden="true">&middot;</span>
            <span>Click or drag cells to draw</span>
            <span aria-hidden="true" className="hidden sm:inline">&middot;</span>
            <span className="hidden sm:inline">Space to play or pause</span>
          </div>
        </div>
      </header>

      {/* Main Two-Zone Simulation Sandbox */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-start gap-6">
        {/* Interactive Stage (Left / Top) */}
        <section
          className="flex-1 w-full min-w-0 flex flex-col gap-3"
          aria-label="Simulation grid"
        >
          <LifeCanvas
            grid={grid}
            showGridLines={showGridLines}
            onSetCell={handleSetCell}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] bg-sky-600 inline-block"
                  aria-hidden="true"
                />
                <span>Newborn cell</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] bg-slate-900 inline-block"
                  aria-hidden="true"
                />
                <span>Settled cell</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] bg-white border border-slate-300 inline-block"
                  aria-hidden="true"
                />
                <span>Dead cell</span>
              </span>
            </div>

            <span>
              Boundary: {wrapEdges ? 'Toroidal wrap' : 'Fixed walls'}
            </span>
          </div>
        </section>

        {/* Control & Pattern Deck (Right / Bottom) */}
        <ControlDeck
          isRunning={isRunning}
          generation={generation}
          population={population}
          populationHistory={populationHistory}
          cycleInfo={cycleInfo}
          speed={speed}
          wrapEdges={wrapEdges}
          showGridLines={showGridLines}
          activePresetId={activePresetId}
          onToggleRun={() => setIsRunning((prev) => !prev)}
          onStep={advanceGeneration}
          onReset={handleReset}
          onRandomize={handleRandomize}
          onClear={handleClear}
          onSpeedChange={setSpeed}
          onToggleWrapEdges={handleToggleWrapEdges}
          onToggleGridLines={() => setShowGridLines((prev) => !prev)}
          onSelectPreset={handleSelectPreset}
        />
      </main>
    </div>
  );
}
