import React from 'react';
import {
  Play,
  Pause,
  SkipForward,
  Shuffle,
  Trash2,
  RotateCcw,
  Repeat,
  Lock,
  CircleOff,
  Activity,
} from 'lucide-react';
import { PATTERN_PRESETS, type CycleInfo, type PatternPreset } from '../game/lifeEngine';

interface ControlDeckProps {
  isRunning: boolean;
  generation: number;
  population: number;
  populationHistory: number[];
  cycleInfo: CycleInfo | null;
  speed: number;
  wrapEdges: boolean;
  showGridLines: boolean;
  activePresetId: string | null;
  onToggleRun: () => void;
  onStep: () => void;
  onReset: () => void;
  onRandomize: () => void;
  onClear: () => void;
  onSpeedChange: (speed: number) => void;
  onToggleWrapEdges: () => void;
  onToggleGridLines: () => void;
  onSelectPreset: (preset: PatternPreset) => void;
}

const PopulationSparkline: React.FC<{ history: number[] }> = ({ history }) => {
  if (history.length < 2) {
    return (
      <div className="h-10 w-full flex items-center justify-center border border-slate-200 rounded-md bg-slate-50/70">
        <span className="text-xs text-slate-400">Population trend appears as generations run</span>
      </div>
    );
  }

  const width = 280;
  const height = 40;
  const minVal = Math.min(...history);
  const maxVal = Math.max(...history);
  const span = Math.max(1, maxVal - minVal);

  const points = history
    .map((val, idx) => {
      const x = (idx / Math.max(1, history.length - 1)) * (width - 8) + 4;
      const y = height - 5 - ((val - minVal) / span) * (height - 10);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="w-full border border-slate-200 rounded-md bg-slate-50/70 px-2 py-1">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-8 overflow-visible"
        role="img"
        aria-label={`Population history ranging from ${minVal} to ${maxVal} cells`}
      >
        <polyline
          fill="none"
          stroke="#0284c7"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
        />
      </svg>
    </div>
  );
};

export const ControlDeck: React.FC<ControlDeckProps> = ({
  isRunning,
  generation,
  population,
  populationHistory,
  cycleInfo,
  speed,
  wrapEdges,
  showGridLines,
  activePresetId,
  onToggleRun,
  onStep,
  onReset,
  onRandomize,
  onClear,
  onSpeedChange,
  onToggleWrapEdges,
  onToggleGridLines,
  onSelectPreset,
}) => {
  const activePreset = PATTERN_PRESETS.find((p) => p.id === activePresetId);
  const isExtinct = population === 0 || cycleInfo?.isExtinct === true;

  return (
    <aside className="w-full lg:w-[360px] shrink-0 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5">
      {/* Live Simulation Metrics */}
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs font-medium text-slate-500">Generation</div>
            <div className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
              {generation.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Alive cells</div>
            <div className="mt-0.5 text-2xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
              {population.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Cycle & State Detection Readout */}
        <div className="border-t border-slate-100 pt-2.5 flex flex-col gap-0.5">
          {isExtinct ? (
            <>
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <CircleOff className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                <span>Extinct</span>
                <span aria-hidden="true">&middot;</span>
                <span>0 live cells remaining</span>
              </div>
              {cycleInfo && (
                <div className="text-xs text-slate-500 pl-5 font-mono tabular-nums">
                  Reached empty state at gen {cycleInfo.cycleStartGen.toLocaleString()}
                </div>
              )}
            </>
          ) : cycleInfo ? (
            cycleInfo.period === 1 ? (
              <>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Still life</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="font-mono tabular-nums">Period 1</span>
                </div>
                <div className="text-xs text-slate-500 pl-5 font-mono tabular-nums">
                  Stabilized at gen {cycleInfo.cycleStartGen.toLocaleString()}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-700">
                  <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Cyclic state</span>
                  <span aria-hidden="true">&middot;</span>
                  <span className="font-mono tabular-nums">
                    Period {cycleInfo.period.toLocaleString()}
                  </span>
                </div>
                <div className="text-xs text-slate-500 pl-5 font-mono tabular-nums">
                  Entered cycle at gen {cycleInfo.cycleStartGen.toLocaleString()} (matched gen {cycleInfo.detectedAtGen.toLocaleString()})
                </div>
              </>
            )
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Activity className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span>Evolving</span>
              <span aria-hidden="true">&middot;</span>
              <span className="text-slate-500">No cycle detected yet</span>
            </div>
          )}
        </div>

        <PopulationSparkline history={populationHistory} />
      </div>

      <hr className="border-slate-200" />

      {/* Playback Controls */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleRun}
            className={`flex-1 min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer ${
              isRunning
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStep}
            disabled={isRunning}
            title="Advance one generation (Right Arrow)"
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Step</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset to initial state"
            className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium inline-flex items-center justify-center hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
            aria-label="Reset pattern"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* Speed Slider */}
        <div className="pt-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <label htmlFor="speed-slider" className="font-medium text-slate-700">
              Speed: <span className="font-mono tabular-nums font-semibold text-slate-900">{speed} gen/s</span>
            </label>
            <span className="text-slate-400 font-mono tabular-nums">1–60</span>
          </div>
          <input
            id="speed-slider"
            type="range"
            min={1}
            max={60}
            step={1}
            value={speed}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
            className="w-full h-2 bg-slate-200 rounded-lg cursor-pointer"
          />
        </div>

        {/* Board Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onRandomize}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Randomize</span>
          </button>
          <button
            type="button"
            onClick={onClear}
            className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Clear Grid</span>
          </button>
        </div>
      </div>

      <hr className="border-slate-200" />

      {/* Classic Patterns */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Classic Patterns</h2>
          <span className="text-xs text-slate-500">Click to load</span>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {PATTERN_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`min-h-[40px] px-2.5 py-2 rounded-lg text-left text-xs font-medium transition-colors border flex items-center justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 cursor-pointer ${
                  isSelected
                    ? 'bg-sky-50 border-sky-300 text-sky-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
                title={`${preset.name}${preset.period !== null ? ` (Period ${preset.period})` : ''} — ${preset.summary}`}
              >
                <span className="truncate">{preset.name}</span>
                <span
                  className={`font-mono tabular-nums text-[11px] shrink-0 ${
                    isSelected ? 'text-sky-700' : 'text-slate-400'
                  }`}
                >
                  {preset.period !== null ? `p${preset.period}` : '—'}
                </span>
              </button>
            );
          })}
        </div>

        {activePreset && (
          <p className="text-xs text-slate-600 leading-relaxed pt-0.5">
            <span className="font-medium text-slate-800">{activePreset.category}</span>
            {activePreset.period !== null && (
              <>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums text-slate-800">
                  Period {activePreset.period}
                </span>
              </>
            )}
            <span aria-hidden="true"> · </span>
            {activePreset.summary}
          </p>
        )}
      </div>

      <hr className="border-slate-200" />

      {/* Grid Options */}
      <div className="flex flex-col gap-2.5">
        <h2 className="text-sm font-semibold text-slate-900">Grid Options</h2>
        <label className="flex items-center justify-between min-h-[36px] text-xs text-slate-700 cursor-pointer select-none">
          <span>Wrap around edges (toroidal)</span>
          <input
            type="checkbox"
            checked={wrapEdges}
            onChange={onToggleWrapEdges}
            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer"
          />
        </label>
        <label className="flex items-center justify-between min-h-[36px] text-xs text-slate-700 cursor-pointer select-none">
          <span>Show cell gridlines</span>
          <input
            type="checkbox"
            checked={showGridLines}
            onChange={onToggleGridLines}
            className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer"
          />
        </label>
      </div>

      <hr className="border-slate-200" />

      {/* Concise Rules */}
      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-semibold text-slate-900">Rules (B3 / S23)</h2>
        <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
          <li>
            <span className="font-medium text-slate-800">Underpopulation:</span> Live cell with &lt; 2 neighbors dies.
          </li>
          <li>
            <span className="font-medium text-slate-800">Survival:</span> Live cell with 2 or 3 neighbors lives on.
          </li>
          <li>
            <span className="font-medium text-slate-800">Overpopulation:</span> Live cell with &gt; 3 neighbors dies.
          </li>
          <li>
            <span className="font-medium text-slate-800">Reproduction:</span> Dead cell with exactly 3 neighbors becomes alive.
          </li>
        </ul>
      </div>
    </aside>
  );
};
