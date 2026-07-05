import { useRef, useEffect } from 'react';
import { Fish, Bait, Shark } from '../types/game';
import {
  clearCanvas,
  drawPond,
  drawBoat,
  drawFish,
  drawBait,
  drawTimer,
  drawShark,
} from '../utils/canvasRenderer';
import './PondCanvas.css';

type PondCanvasProps = {
  fishes: Fish[];
  bait: Bait;
  boatX: number;
  timeRemaining: number;
  width: number;
  height: number;
  onCastBait: (x: number, y: number) => void;
  onAttemptCatch: () => void;
  shark: Shark | null;
};

export const PondCanvas = ({
  fishes,
  bait,
  boatX,
  timeRemaining,
  width,
  height,
  onCastBait,
  onAttemptCatch,
  shark,
}: PondCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();

  // Handle canvas click
  const handleClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (bait.active) {
      // If bait is active, attempt to catch
      onAttemptCatch();
    } else {
      // If no bait, cast new bait
      onCastBait(x, y);
    }
  };

  // Rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // Clear canvas
      clearCanvas(ctx, width, height);

      // Draw pond
      drawPond(ctx, width, height);

      const boatY = 20;

      // Draw boat at current position
      drawBoat(ctx, boatX, boatY);

      // Draw all fish
      fishes.forEach((fish) => {
        drawFish(ctx, fish);
      });

      // Draw shark if active (Level 2)
      if (shark && shark.active) {
        drawShark(ctx, shark);
      }

      // Draw swinging bait with catch radius
      const catchRadius = 50; // Match CATCH_THRESHOLD from fishLogic
      drawBait(ctx, bait, boatX, boatY, catchRadius);

      // Draw timer (always visible when game started)
      if (timeRemaining > 0) {
        drawTimer(ctx, timeRemaining, width / 2, height / 2);
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [fishes, bait, boatX, timeRemaining, width, height, shark]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="pond-canvas"
      onClick={handleClick}
    />
  );
};
