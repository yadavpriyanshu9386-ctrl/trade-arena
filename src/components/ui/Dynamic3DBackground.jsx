import { useEffect, useRef } from 'react';

export default function Dynamic3DBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });

    let animationFrameId;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isMobile = false;

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

    function handlePointerMove(e) {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      pointer.targetX = (clientX / Math.max(1, width) - 0.5) * 2;
      pointer.targetY = (clientY / Math.max(1, height) - 0.5) * 2;
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handlePointerMove, { passive: true });

    let candles = [];
    let nodes = [];

    function getViewportSize() {
      // Use max available height so mobile address bar collapse never leaves a black gap
      const w = Math.max(
        document.documentElement.clientWidth || 0,
        window.innerWidth || 0
      );
      const h = Math.max(
        document.documentElement.clientHeight || 0,
        window.innerHeight || 0,
        window.screen?.height || 0
      );
      return { w, h: Math.min(h, (window.innerHeight || h) + 120) };
    }

    function initScene() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = getViewportSize();
      width = size.w;
      height = size.h;
      isMobile = width < 768;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const candleCount = isMobile ? 18 : 32;
      candles = Array.from({ length: candleCount }, (_, i) => {
        const isBullish = i % 3 !== 0;
        return {
          x: (Math.random() - 0.5) * (isMobile ? 900 : 1800),
          y: (Math.random() - 0.5) * (isMobile ? 750 : 950),
          z: Math.random() * 900 + 150,
          bodyHeight: Math.random() * 44 + 18,
          wickTop: Math.random() * 24 + 8,
          wickBottom: Math.random() * 24 + 8,
          width: isMobile ? 9 : 12,
          speedZ: Math.random() * 0.65 + 0.25,
          floatPhase: Math.random() * Math.PI * 2,
          isBullish,
        };
      });

      const nodeCount = isMobile ? 24 : 45;
      nodes = Array.from({ length: nodeCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        radius: Math.random() * 1.8 + 0.8,
        accent: Math.random() > 0.45 ? 'pink' : 'orange',
      }));
    }

    initScene();
    window.addEventListener('resize', initScene);
    window.addEventListener('orientationchange', initScene);

    let time = 0;

    function render() {
      time += 0.016;

      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      // 1. Deep Obsidian & Midnight Quant Base Gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.5 + pointer.x * 40,
        height * 0.35 + pointer.y * 30,
        40,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.95
      );
      bgGrad.addColorStop(0, '#140b1e');
      bgGrad.addColorStop(0.48, '#09080f');
      bgGrad.addColorStop(1, '#040407');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Ambient Top Neon Glow Orbs
      const orb1 = ctx.createRadialGradient(
        width * 0.2,
        height * 0.18,
        10,
        width * 0.2,
        height * 0.18,
        isMobile ? 240 : 420
      );
      orb1.addColorStop(0, 'rgba(236, 72, 153, 0.12)');
      orb1.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.fillStyle = orb1;
      ctx.fillRect(0, 0, width, height);

      const orb2 = ctx.createRadialGradient(
        width * 0.82,
        height * 0.25,
        10,
        width * 0.82,
        height * 0.25,
        isMobile ? 220 : 380
      );
      orb2.addColorStop(0, 'rgba(249, 115, 22, 0.11)');
      orb2.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = orb2;
      ctx.fillRect(0, 0, width, height);

      // 3. 3D Perspective Holographic Trading Floor Grid
      const horizonY = height * (isMobile ? 0.58 : 0.56) + pointer.y * 18;
      const vanishX = width * 0.5 + pointer.x * 35;
      const gridBottom = height + 40;
      const gridHeight = gridBottom - horizonY;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonY, width, gridHeight);
      ctx.clip();

      const horizonGrad = ctx.createLinearGradient(0, horizonY, width, horizonY);
      horizonGrad.addColorStop(0, 'rgba(236, 72, 153, 0)');
      horizonGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.35)');
      horizonGrad.addColorStop(1, 'rgba(236, 72, 153, 0)');
      ctx.strokeStyle = horizonGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY);
      ctx.lineTo(width, horizonY);
      ctx.stroke();

      const rows = isMobile ? 11 : 14;
      const scrollOffset = (time * 0.45) % 1;
      for (let r = 0; r < rows; r++) {
        const progress = (r + scrollOffset) / rows;
        const eased = Math.pow(progress, 2.15);
        const y = horizonY + eased * gridHeight;
        const alpha = Math.min(0.25, eased * 0.28);

        ctx.strokeStyle = `rgba(236, 72, 153, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      const cols = isMobile ? 10 : 18;
      const spread = isMobile ? width * 1.4 : width * 1.7;
      for (let c = -cols / 2; c <= cols / 2; c++) {
        const ratio = c / (cols / 2);
        const bottomX = vanishX + ratio * spread;
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(vanishX, horizonY);
        ctx.lineTo(bottomX, gridBottom);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Live Multi-Layer Price Wave Curve
      const waveBaseY = height * 0.44 + pointer.y * 14;
      const waveAmp = isMobile ? 28 : 44;

      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += isMobile ? 12 : 8) {
        const normX = x / Math.max(1, width);
        const y =
          waveBaseY +
          Math.sin(normX * 6 + time * 1.1) * waveAmp * 0.65 +
          Math.cos(normX * 11 - time * 0.7) * (waveAmp * 0.35);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const waveFill = ctx.createLinearGradient(0, waveBaseY - waveAmp, 0, height);
      waveFill.addColorStop(0, 'rgba(16, 185, 129, 0.08)');
      waveFill.addColorStop(0.5, 'rgba(236, 72, 153, 0.03)');
      waveFill.addColorStop(1, 'rgba(4, 4, 7, 0)');
      ctx.fillStyle = waveFill;
      ctx.fill();

      ctx.beginPath();
      for (let x = 0; x <= width; x += isMobile ? 10 : 6) {
        const normX = x / Math.max(1, width);
        const y =
          waveBaseY +
          Math.sin(normX * 6 + time * 1.1) * waveAmp * 0.65 +
          Math.cos(normX * 11 - time * 0.7) * (waveAmp * 0.35);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
      lineGrad.addColorStop(0, 'rgba(249, 115, 22, 0.15)');
      lineGrad.addColorStop(0.5, 'rgba(16, 185, 129, 0.42)');
      lineGrad.addColorStop(1, 'rgba(236, 72, 153, 0.2)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = isMobile ? 1.5 : 2;
      ctx.stroke();

      // 5. Liquidity Data Network Nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        n.x += n.vx;
        n.y += n.vy;

        if (n.x < 0) n.x = width;
        if (n.x > width) n.x = 0;
        if (n.y < 0) n.y = height;
        if (n.y > height) n.y = 0;

        ctx.fillStyle =
          n.accent === 'pink' ? 'rgba(244, 114, 182, 0.35)' : 'rgba(251, 146, 60, 0.35)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
        ctx.fill();

        const maxDist = isMobile ? 85 : 130;
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            ctx.strokeStyle = `rgba(236, 72, 153, ${(1 - dist / maxDist) * 0.12})`;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.stroke();
          }
        }
      }

      // 6. 3D Floating Holographic Candlesticks
      const fov = isMobile ? 320 : 480;
      candles.sort((a, b) => b.z - a.z);

      for (let i = 0; i < candles.length; i++) {
        const c = candles[i];
        c.z -= c.speedZ;
        if (c.z <= 80) {
          c.z = 1050;
          c.x = (Math.random() - 0.5) * (isMobile ? 900 : 1800);
          c.y = (Math.random() - 0.5) * (isMobile ? 750 : 950);
        }

        const scale = fov / c.z;
        const bobY = Math.sin(time * 1.4 + c.floatPhase) * 14;
        const screenX = width * 0.5 + (c.x - pointer.x * 110) * scale;
        const screenY = height * 0.44 + (c.y + bobY - pointer.y * 75) * scale;

        if (screenX < -60 || screenX > width + 60 || screenY < -80 || screenY > height + 80) {
          continue;
        }

        const depthAlpha = Math.min(0.45, Math.max(0.05, (1 - c.z / 1050) * 0.55));
        const cw = Math.max(2, c.width * scale);
        const ch = Math.max(6, c.bodyHeight * scale);
        const wt = c.wickTop * scale;
        const wb = c.wickBottom * scale;

        const mainColor = c.isBullish
          ? `rgba(16, 185, 129, ${depthAlpha})`
          : `rgba(244, 63, 94, ${depthAlpha})`;
        const borderColor = c.isBullish
          ? `rgba(52, 211, 153, ${Math.min(0.75, depthAlpha * 1.4)})`
          : `rgba(251, 113, 133, ${Math.min(0.75, depthAlpha * 1.4)})`;

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = Math.max(1, 1.4 * scale);
        ctx.beginPath();
        ctx.moveTo(screenX, screenY - ch / 2 - wt);
        ctx.lineTo(screenX, screenY + ch / 2 + wb);
        ctx.stroke();

        ctx.fillStyle = mainColor;
        ctx.fillRect(screenX - cw / 2, screenY - ch / 2, cw, ch);

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1;
        ctx.strokeRect(screenX - cw / 2, screenY - ch / 2, cw, ch);
      }

      // 7. Soft Vignette Overlay
      const vignette = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        Math.min(width, height) * 0.25,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.8
      );
      vignette.addColorStop(0, 'rgba(5, 5, 8, 0)');
      vignette.addColorStop(1, 'rgba(3, 3, 6, 0.58)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);

      animationFrameId = requestAnimationFrame(render);
    }

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', initScene);
      window.removeEventListener('orientationchange', initScene);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('touchmove', handlePointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100lvh',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}