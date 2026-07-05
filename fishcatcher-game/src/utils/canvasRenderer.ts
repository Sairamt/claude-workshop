import { Fish, Bait, Shark } from '../types/game';

/**
 * Clear the entire canvas
 */
export const clearCanvas = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void => {
  ctx.clearRect(0, 0, width, height);
};

/**
 * Draw pond background
 */
export const drawPond = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void => {
  // Water
  ctx.fillStyle = '#4A90E2';
  ctx.fillRect(0, 0, width, height);

  // Darker water areas (depth effect)
  ctx.fillStyle = 'rgba(42, 80, 122, 0.2)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * width,
      Math.random() * height,
      50 + Math.random() * 100,
      30 + Math.random() * 60,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Border
  ctx.strokeStyle = '#2A4F7A';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, width, height);
};

/**
 * Draw fishing boat at top of pond
 */
export const drawBoat = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number
): void => {
  // Boat body
  ctx.fillStyle = '#8B4513';
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.lineTo(x - 20, y + 15);
  ctx.lineTo(x + 20, y + 15);
  ctx.lineTo(x + 30, y);
  ctx.closePath();
  ctx.fill();

  // Boat interior
  ctx.fillStyle = '#A0522D';
  ctx.fillRect(x - 15, y + 5, 30, 8);

  // Fishing rod
  ctx.strokeStyle = '#654321';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 5);
  ctx.lineTo(x + 25, y - 20);
  ctx.stroke();
};

/**
 * Draw a fish
 */
export const drawFish = (ctx: CanvasRenderingContext2D, fish: Fish): void => {
  if (fish.caught) return;

  const size = 15;

  // Fish body
  ctx.fillStyle = '#FF8C42';
  ctx.beginPath();
  ctx.ellipse(fish.x, fish.y, size, size * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fish tail
  ctx.fillStyle = '#FF6F21';
  ctx.beginPath();
  const tailDir = fish.vx >= 0 ? -1 : 1;
  ctx.moveTo(fish.x + tailDir * size, fish.y);
  ctx.lineTo(fish.x + tailDir * (size + 8), fish.y - 6);
  ctx.lineTo(fish.x + tailDir * (size + 8), fish.y + 6);
  ctx.closePath();
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  const eyeX = fish.x + (fish.vx >= 0 ? 5 : -5);
  ctx.arc(eyeX, fish.y - 3, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(eyeX, fish.y - 3, 1.5, 0, Math.PI * 2);
  ctx.fill();
};

/**
 * Draw swinging bait/hook with visible catch area
 */
export const drawBait = (
  ctx: CanvasRenderingContext2D,
  bait: Bait,
  boatX: number,
  boatY: number,
  catchRadius: number = 50
): void => {
  if (!bait.active) return;

  // Catch area - transparent orange circle (visible zone)
  ctx.fillStyle = 'rgba(255, 140, 66, 0.25)'; // Transparent orange
  ctx.beginPath();
  ctx.arc(bait.x, bait.y, catchRadius, 0, Math.PI * 2);
  ctx.fill();

  // Catch area border - orange outline
  ctx.strokeStyle = 'rgba(255, 140, 66, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Fishing line from boat to bait (swinging line)
  ctx.strokeStyle = 'rgba(101, 67, 33, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(boatX, boatY + 15);
  ctx.lineTo(bait.x, bait.y - 15); // Line connects to handle
  ctx.stroke();

  // Bait handle (animated based on swing)
  const handleLength = 20;
  const handleAngle = Math.atan2(bait.y - boatY, bait.x - boatX);

  ctx.save();
  ctx.translate(bait.x, bait.y);
  ctx.rotate(handleAngle + Math.PI / 2);

  // Handle rod
  ctx.strokeStyle = '#8B4513';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(0, -15 - handleLength);
  ctx.stroke();

  // Handle grip
  ctx.fillStyle = '#654321';
  ctx.fillRect(-4, -15 - handleLength, 8, 10);

  ctx.restore();

  // Bait circle (hook)
  ctx.fillStyle = '#E74C3C';
  ctx.beginPath();
  ctx.arc(bait.x, bait.y, 8, 0, Math.PI * 2);
  ctx.fill();

  // Bait outline
  ctx.strokeStyle = '#C0392B';
  ctx.lineWidth = 2;
  ctx.stroke();
};

/**
 * Draw timer text overlay
 */
export const drawTimer = (
  ctx: CanvasRenderingContext2D,
  timeRemaining: number,
  x: number,
  y: number
): void => {
  if (timeRemaining <= 0) return;

  ctx.save();
  ctx.font = 'bold 48px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Shadow for readability
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillText(timeRemaining.toString(), x + 2, y + 2);

  // Timer text
  const color = timeRemaining <= 3 ? '#E74C3C' : '#2ECC71';
  ctx.fillStyle = color;
  ctx.fillText(timeRemaining.toString(), x, y);

  ctx.restore();
};

/**
 * Draw aggressive bullshark
 */
export const drawShark = (ctx: CanvasRenderingContext2D, shark: Shark): void => {
  if (!shark.active) return;

  const sharkLength = 60;
  const sharkWidth = 25;

  ctx.save();

  // Calculate shark direction based on velocity
  const angle = Math.atan2(shark.vy, shark.vx);
  ctx.translate(shark.x, shark.y);
  ctx.rotate(angle);

  // Shark body (gray-blue)
  ctx.fillStyle = '#5A6C7D';
  ctx.beginPath();
  ctx.ellipse(0, 0, sharkLength / 2, sharkWidth / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shark belly (lighter)
  ctx.fillStyle = '#8B9AA8';
  ctx.beginPath();
  ctx.ellipse(0, 0, sharkLength / 2, sharkWidth / 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dorsal fin (iconic shark fin)
  ctx.fillStyle = '#3E4A59';
  ctx.beginPath();
  ctx.moveTo(-5, -sharkWidth / 2);
  ctx.lineTo(0, -sharkWidth / 2 - 15);
  ctx.lineTo(5, -sharkWidth / 2);
  ctx.closePath();
  ctx.fill();

  // Tail fin
  ctx.fillStyle = '#5A6C7D';
  ctx.beginPath();
  ctx.moveTo(-sharkLength / 2, 0);
  ctx.lineTo(-sharkLength / 2 - 15, -10);
  ctx.lineTo(-sharkLength / 2 - 15, 10);
  ctx.closePath();
  ctx.fill();

  // Eye (predatory red)
  ctx.fillStyle = '#FF0000';
  ctx.beginPath();
  ctx.arc(sharkLength / 3, -sharkWidth / 4, 4, 0, Math.PI * 2);
  ctx.fill();

  // Teeth (aggressive look)
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 5; i++) {
    const toothX = sharkLength / 4 + i * 5;
    ctx.beginPath();
    ctx.moveTo(toothX, 0);
    ctx.lineTo(toothX + 2, 5);
    ctx.lineTo(toothX + 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Add "DANGER" indicator above shark
  ctx.save();
  ctx.font = 'bold 14px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FF0000';
  ctx.fillText('⚠ SHARK', shark.x, shark.y - 40);
  ctx.restore();
};
