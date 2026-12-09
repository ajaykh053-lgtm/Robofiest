import { useEffect, useRef } from 'react';

interface CursorCommandFieldProps {
  isDark: boolean;
}

interface GridNode {
  bx: number;
  by: number;
  depth: number;
  size: number;
}

export function CursorCommandField({ isDark }: CursorCommandFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const darkRef = useRef(isDark);
  darkRef.current = isDark;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (prefersReducedMotion || isCoarsePointer) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let nodes: GridNode[] = [];

    const rebuildNodes = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const spacing = width < 900 ? 110 : 88;
      const cols = Math.ceil(width / spacing) + 2;
      const rows = Math.ceil(height / spacing) + 2;
      const next: GridNode[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const depth = ((r * 7 + c * 13) % 5) * 0.22 + 0.3;
          next.push({
            bx: (c - 0.5) * spacing,
            by: (r - 0.5) * spacing,
            depth,
            size: depth > 0.85 ? 1.6 : 1.1,
          });
        }
      }
      nodes = next;
    };

    rebuildNodes();

    let targetX = width * 0.5;
    let targetY = height * 0.35;
    let smoothX = targetX;
    let smoothY = targetY;
    let activePointer = false;

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;
      activePointer = true;
    };

    const onResize = () => rebuildNodes();

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    const draw = () => {
      smoothX += (targetX - smoothX) * 0.08;
      smoothY += (targetY - smoothY) * 0.08;

      ctx.clearRect(0, 0, width, height);
      const dark = darkRef.current;

      const normX = (smoothX / Math.max(1, width) - 0.5) * 2;
      const normY = (smoothY / Math.max(1, height) - 0.5) * 2;

      if (activePointer) {
        const glow = ctx.createRadialGradient(smoothX, smoothY, 0, smoothX, smoothY, 280);
        glow.addColorStop(0, dark ? 'rgba(6, 182, 212, 0.11)' : 'rgba(2, 132, 199, 0.08)');
        glow.addColorStop(0.5, dark ? 'rgba(6, 182, 212, 0.035)' : 'rgba(2, 132, 199, 0.02)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const px = n.bx - normX * 14 * n.depth;
        const py = n.by - normY * 14 * n.depth;

        const dx = smoothX - px;
        const dy = smoothY - py;
        const distSq = dx * dx + dy * dy;
        const radius = 210;

        let alpha = dark ? 0.14 : 0.12;
        let radiusBoost = 0;

        if (activePointer && distSq < radius * radius) {
          const factor = 1 - Math.sqrt(distSq) / radius;
          alpha += factor * (dark ? 0.52 : 0.4);
          radiusBoost = factor * 1.4;

          if (factor > 0.45) {
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + dx * 0.12, py + dy * 0.12);
            ctx.strokeStyle = dark
              ? `rgba(34, 211, 238, ${factor * 0.25})`
              : `rgba(2, 132, 199, ${factor * 0.22})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(px, py, n.size + radiusBoost, 0, Math.PI * 2);
        ctx.fillStyle = dark
          ? `rgba(148, 163, 184, ${alpha})`
          : `rgba(51, 65, 85, ${alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
    />
  );
}
