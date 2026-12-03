import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GRID_COLS, GRID_ROWS } from '../game/lifeEngine';

interface LifeCanvasProps {
  grid: Uint8Array;
  showGridLines: boolean;
  onSetCell: (col: number, row: number, alive: boolean) => void;
}

export const LifeCanvas: React.FC<LifeCanvasProps> = ({
  grid,
  showGridLines,
  onSetCell,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null);
  const dragModeRef = useRef<boolean | null>(null);
  const lastDrawnRef = useRef<string | null>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 550,
  });

  // Measure available container space and maintain exact cell aspect ratio
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;

      // Compute square cell size fitting cleanly inside available width
      const maxWidth = Math.floor(rect.width);
      const cellSize = Math.max(6, Math.floor(maxWidth / GRID_COLS));
      const width = cellSize * GRID_COLS;
      const height = cellSize * GRID_ROWS;
      setSize({ width, height });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Render cells and gridlines on high-DPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.floor(size.width * dpr);
    const targetH = Math.floor(size.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background stage
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size.width, size.height);

    const cellW = size.width / GRID_COLS;
    const cellH = size.height / GRID_ROWS;

    // Subtle gridlines
    if (showGridLines) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < GRID_COLS; c++) {
        const x = Math.round(c * cellW) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size.height);
      }
      for (let r = 1; r < GRID_ROWS; r++) {
        const y = Math.round(r * cellH) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(size.width, y);
      }
      ctx.stroke();
    }

    // Hover indicator
    if (hoverCell) {
      const hx = hoverCell.col * cellW;
      const hy = hoverCell.row * cellH;
      const isAlive = grid[hoverCell.row * GRID_COLS + hoverCell.col] > 0;
      ctx.fillStyle = isAlive ? 'rgba(220, 38, 38, 0.14)' : 'rgba(2, 132, 199, 0.14)';
      ctx.fillRect(hx, hy, cellW, cellH);
    }

    // Draw live cells with subtle age-based clarity (newborn azure -> mature slate)
    const pad = showGridLines && cellW >= 10 ? 1 : 0.5;
    for (let r = 0; r < GRID_ROWS; r++) {
      const rowOffset = r * GRID_COLS;
      for (let c = 0; c < GRID_COLS; c++) {
        const age = grid[rowOffset + c];
        if (age === 0) continue;

        if (age === 1) {
          ctx.fillStyle = '#0284c7'; // Newborn cell: crisp azure
        } else if (age <= 4) {
          ctx.fillStyle = '#0369a1'; // Young active cell
        } else {
          ctx.fillStyle = '#0f172a'; // Settled / mature cell: deep slate ink
        }

        ctx.fillRect(
          c * cellW + pad,
          r * cellH + pad,
          Math.max(1, cellW - pad * 2),
          Math.max(1, cellH - pad * 2)
        );
      }
    }

    ctx.restore();
  }, [grid, size, showGridLines, hoverCell]);

  const getCellFromPointer = useCallback(
    (clientX: number, clientY: number): { col: number; row: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;

      const col = Math.min(GRID_COLS - 1, Math.max(0, Math.floor((x / rect.width) * GRID_COLS)));
      const row = Math.min(GRID_ROWS - 1, Math.max(0, Math.floor((y / rect.height) * GRID_ROWS)));
      return { col, row };
    },
    []
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = getCellFromPointer(e.clientX, e.clientY);
    if (!cell) return;

    const currentlyAlive = grid[cell.row * GRID_COLS + cell.col] > 0;
    const nextAlive = !currentlyAlive;
    dragModeRef.current = nextAlive;
    lastDrawnRef.current = `${cell.col},${cell.row}`;
    onSetCell(cell.col, cell.row, nextAlive);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cell = getCellFromPointer(e.clientX, e.clientY);
    setHoverCell(cell);

    if (dragModeRef.current === null || !cell) return;
    const key = `${cell.col},${cell.row}`;
    if (lastDrawnRef.current === key) return;
    lastDrawnRef.current = key;
    onSetCell(cell.col, cell.row, dragModeRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragModeRef.current = null;
    lastDrawnRef.current = null;
  };

  return (
    <div ref={containerRef} className="w-full flex flex-col items-center">
      <div
        className="border border-slate-200 rounded-lg overflow-hidden bg-white shadow-xs select-none"
        style={{ width: size.width, height: size.height }}
      >
        <canvas
          ref={canvasRef}
          style={{ width: size.width, height: size.height, touchAction: 'none' }}
          className="block cursor-crosshair"
          aria-label="Conway's Game of Life interactive cell grid. Click or drag to draw or erase cells."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => setHoverCell(null)}
        />
      </div>
    </div>
  );
};
