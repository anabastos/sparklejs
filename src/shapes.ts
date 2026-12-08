import type { SparkleShape } from './types.js';

/**
 * Draws one sparkle shape centered at (0,0), with the fill/stroke color
 * already set by the caller. `s` is the nominal radius in px.
 *
 * Shared by the cursor, the trail and the ambient animations so a shape
 * looks the same everywhere.
 */
export function drawSparkleShape(
  ctx: CanvasRenderingContext2D,
  shape: SparkleShape,
  s: number,
): void {
  switch (shape) {
    case 'dot':
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;

    case 'cross':
      ctx.lineWidth = Math.max(0.6, s * 0.22);
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.lineTo(s, 0);
      ctx.moveTo(0, -s);
      ctx.lineTo(0, s);
      ctx.stroke();
      return;

    case 'plus': {
      // the 5×5 "tinkerbell" cross: a fat plus, like the old mouse.js
      const arm = s * 1.15;
      const thick = s * 0.5;
      ctx.fillRect(-thick / 2, -arm, thick, arm * 2);
      ctx.fillRect(-arm, -thick / 2, arm * 2, thick);
      return;
    }

    case 'heart':
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.bezierCurveTo(-s * 1.35, -s * 0.15, -s * 0.55, -s * 1.15, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.35, -s * 0.15, 0, s * 0.85);
      ctx.fill();
      return;

    case 'snow':
      ctx.lineWidth = Math.max(0.7, s * 0.22);
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * s * 1.4, Math.sin(angle) * s * 1.4);
        const bx = Math.cos(angle) * s * 0.85;
        const by = Math.sin(angle) * s * 0.85;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle + 0.7) * s * 0.5, by + Math.sin(angle + 0.7) * s * 0.5);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(angle - 0.7) * s * 0.5, by + Math.sin(angle - 0.7) * s * 0.5);
        ctx.stroke();
      }
      return;

    case 'flower': {
      const petals = 5;
      for (let i = 0; i < petals; i += 1) {
        const angle = (Math.PI * 2 * i) / petals - Math.PI / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * s * 0.8, Math.sin(angle) * s * 0.8, s * 0.52, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.34, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    case 'bubble':
      ctx.lineWidth = Math.max(0.8, s * 0.16);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.28, -s * 0.3, Math.max(0.5, s * 0.18), 0, Math.PI * 2);
      ctx.fill();
      return;

    case 'butterfly': {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.15);
      ctx.bezierCurveTo(-s * 1.7, -s * 1.25, -s * 1.85, s * 0.25, -s * 0.18, s * 0.4);
      ctx.bezierCurveTo(-s * 1.2, s * 1.2, -s * 0.2, s * 0.9, 0, s * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, s * 0.15);
      ctx.bezierCurveTo(s * 1.7, -s * 1.25, s * 1.85, s * 0.25, s * 0.18, s * 0.4);
      ctx.bezierCurveTo(s * 1.2, s * 1.2, s * 0.2, s * 0.9, 0, s * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = Math.max(0.8, s * 0.18);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.6);
      ctx.lineTo(0, s * 0.7);
      ctx.stroke();
      return;
    }

    default: {
      // 4-point star: thin diamond with long points (the 90s "sparkle")
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.5);
      ctx.quadraticCurveTo(s * 0.22, -s * 0.22, s * 1.5, 0);
      ctx.quadraticCurveTo(s * 0.22, s * 0.22, 0, s * 1.5);
      ctx.quadraticCurveTo(-s * 0.22, s * 0.22, -s * 1.5, 0);
      ctx.quadraticCurveTo(-s * 0.22, -s * 0.22, 0, -s * 1.5);
      ctx.fill();
    }
  }
}
