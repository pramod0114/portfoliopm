/* Orbital Data Rings Around Avatar + Ambient Star Dust Background */
(function initOrbitalRings() {
  const container = document.getElementById('particles-js');
  if (!container) return;

  const hero = container.closest('.home') || container;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.pointerEvents = 'none';
  canvas.setAttribute('aria-hidden', 'true');
  container.innerHTML = '';
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let isVisible = true;
  let time = 0;

  const pointerTarget = { x: 0, y: 0, active: false };
  const pointerSmooth = { x: 0, y: 0 };

  let stars = [];
  let waves = [];

  // Ring definitions (multipliers relative to avatar radius)
  const rings = [
    { scale: 1.24, tilt: 1.0, rot: 0, dash: [], color: [56, 189, 248], alpha: 0.22, width: 1.1, speed: 0.14 },
    { scale: 1.44, tilt: 1.0, rot: 0, dash: [10, 14], color: [96, 165, 250], alpha: 0.28, width: 1.3, speed: -0.18 },
    { scale: 1.66, tilt: 0.42, rot: -0.34, dash: [], color: [168, 85, 247], alpha: 0.24, width: 1.25, speed: 0.22 },
    { scale: 1.72, tilt: 0.42, rot: 0.42, dash: [6, 10], color: [236, 72, 153], alpha: 0.18, width: 1.1, speed: -0.16 },
    { scale: 1.98, tilt: 1.0, rot: 0, dash: [2, 16], color: [129, 140, 248], alpha: 0.24, width: 1.6, speed: 0.08 }
  ];

  // Orbiting glowing nodes along those rings
  const satellites = [
    { ringIdx: 0, angle: 0.4, speed: 0.55, size: 3.0, color: [56, 189, 248], trail: 0.45 },
    { ringIdx: 0, angle: 3.6, speed: 0.55, size: 2.2, color: [125, 211, 252], trail: 0.35 },
    { ringIdx: 1, angle: 1.2, speed: -0.42, size: 3.4, color: [96, 165, 250], trail: 0.52 },
    { ringIdx: 1, angle: 4.5, speed: -0.42, size: 2.6, color: [129, 140, 248], trail: 0.38 },
    { ringIdx: 2, angle: 0.9, speed: 0.68, size: 3.2, color: [168, 85, 247], trail: 0.55 },
    { ringIdx: 2, angle: 4.0, speed: 0.68, size: 2.4, color: [192, 132, 252], trail: 0.40 },
    { ringIdx: 3, angle: 2.2, speed: -0.58, size: 2.8, color: [236, 72, 153], trail: 0.46 },
    { ringIdx: 4, angle: 0.2, speed: 0.28, size: 2.6, color: [96, 165, 250], trail: 0.28 },
    { ringIdx: 4, angle: 2.3, speed: 0.28, size: 2.2, color: [56, 189, 248], trail: 0.25 },
    { ringIdx: 4, angle: 4.4, speed: 0.28, size: 2.5, color: [168, 85, 247], trail: 0.28 }
  ];

  function createStar() {
    const roll = Math.random();
    let color = '226, 232, 240';
    if (roll > 0.72) color = '125, 211, 252';
    else if (roll > 0.52) color = '196, 181, 253';
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.6 + Math.random() * 1.45,
      vx: (Math.random() - 0.5) * 0.16,
      vy: (Math.random() - 0.5) * 0.14 - 0.03,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.015 + Math.random() * 0.025,
      baseAlpha: 0.2 + Math.random() * 0.52,
      color
    };
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width));
    height = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetStars = width < 640 ? 36 : 75;
    if (stars.length === 0) {
      stars = Array.from({ length: targetStars }, createStar);
    } else if (stars.length < targetStars) {
      for (let i = stars.length; i < targetStars; i++) stars.push(createStar());
    } else if (stars.length > targetStars) {
      stars.length = targetStars;
    }
    for (const s of stars) {
      if (s.x > width) s.x = Math.random() * width;
      if (s.y > height) s.y = Math.random() * height;
    }
  }

  function getOrbitAnchor() {
    const avatar = hero.querySelector('.avatar-wrapper');
    if (avatar) {
      const hRect = hero.getBoundingClientRect();
      const aRect = avatar.getBoundingClientRect();
      return {
        cx: aRect.left - hRect.left + aRect.width * 0.5,
        cy: aRect.top - hRect.top + aRect.height * 0.5,
        baseR: aRect.width * 0.5
      };
    }
    return {
      cx: width * 0.72,
      cy: height * 0.5,
      baseR: Math.min(width, height) * 0.22
    };
  }

  function drawStars() {
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!prefersReducedMotion) {
        s.x += s.vx;
        s.y += s.vy;
        s.phase += s.phaseSpeed;
        if (s.x < -4) s.x = width + 4;
        else if (s.x > width + 4) s.x = -4;
        if (s.y < -4) s.y = height + 4;
        else if (s.y > height + 4) s.y = -4;
      }

      const twinkle = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(s.phase));
      const alpha = s.baseAlpha * twinkle;

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.color}, ${alpha})`;
      ctx.fill();
    }
  }

  function drawOrbitAura(cx, cy, baseR) {
    const outerR = baseR * 2.25;
    const aura = ctx.createRadialGradient(cx, cy, baseR * 0.8, cx, cy, outerR);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    aura.addColorStop(0.45, 'rgba(99, 102, 241, 0.11)');
    aura.addColorStop(0.78, 'rgba(168, 85, 247, 0.05)');
    aura.addColorStop(1, 'rgba(15, 23, 42, 0)');

    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawOrbitalSystem(cx, cy, baseR) {
    const isMobile = width < 640;
    const scaleBoost = isMobile ? 0.96 : 1.0;

    // Draw rings with subtle cursor parallax
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const rx = baseR * r.scale * scaleBoost;
      const ry = rx * r.tilt;
      const parFactor = (i + 1) * 2.6;
      const ox = cx + pointerSmooth.x * parFactor;
      const oy = cy + pointerSmooth.y * parFactor;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(r.rot + (r.tilt === 1 ? time * r.speed : Math.sin(time * 0.25 + i) * 0.05));
      if (r.dash.length) ctx.setLineDash(r.dash);
      ctx.strokeStyle = `rgba(${r.color[0]}, ${r.color[1]}, ${r.color[2]}, ${r.alpha})`;
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw orbiting satellites & glowing comet trails
    for (let i = 0; i < satellites.length; i++) {
      const sat = satellites[i];
      const r = rings[sat.ringIdx];
      const rx = baseR * r.scale * scaleBoost;
      const ry = rx * r.tilt;
      const parFactor = (sat.ringIdx + 1) * 2.6;
      const ox = cx + pointerSmooth.x * parFactor;
      const oy = cy + pointerSmooth.y * parFactor;
      const rot = r.rot + (r.tilt === 1 ? time * r.speed : Math.sin(time * 0.25 + sat.ringIdx) * 0.05);
      const angle = sat.angle + time * sat.speed;
      const dir = sat.speed >= 0 ? -1 : 1;

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(rot);

      // Fading arc trail
      const segs = 14;
      for (let s = 0; s < segs; s++) {
        const a0 = angle + dir * (s / segs) * sat.trail;
        const a1 = angle + dir * ((s + 1) / segs) * sat.trail;
        const t = 1 - s / segs;
        ctx.strokeStyle = `rgba(${sat.color[0]}, ${sat.color[1]}, ${sat.color[2]}, ${t * 0.65})`;
        ctx.lineWidth = Math.max(0.8, sat.size * 0.85 * t);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a0) * rx, Math.sin(a0) * ry);
        ctx.lineTo(Math.cos(a1) * rx, Math.sin(a1) * ry);
        ctx.stroke();
      }

      // Glowing head dot
      const sx = Math.cos(angle) * rx;
      const sy = Math.sin(angle) * ry;
      const glowR = sat.size * 4.5;
      const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowR);
      glow.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
      glow.addColorStop(0.35, `rgba(${sat.color[0]}, ${sat.color[1]}, ${sat.color[2]}, 0.65)`);
      glow.addColorStop(1, `rgba(${sat.color[0]}, ${sat.color[1]}, ${sat.color[2]}, 0)`);

      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
      ctx.beginPath();
      ctx.arc(sx, sy, sat.size * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawWaves() {
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.r += 4.2;
      w.alpha -= 0.016;
      if (w.alpha <= 0) {
        waves.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(96, 165, 250, ${w.alpha})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(w.cx, w.cy, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function renderFrame() {
    ctx.clearRect(0, 0, width, height);

    if (!prefersReducedMotion) {
      time += 0.014;
      pointerSmooth.x += (pointerTarget.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointerTarget.y - pointerSmooth.y) * 0.06;
    }

    const { cx, cy, baseR } = getOrbitAnchor();

    drawStars();
    drawOrbitAura(cx, cy, baseR);
    drawOrbitalSystem(cx, cy, baseR);
    drawWaves();

    if (!prefersReducedMotion && isVisible && !document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = null;
    }
  }

  function start() {
    if (prefersReducedMotion) {
      renderFrame();
      return;
    }
    if (rafId === null && isVisible && !document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function stop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  hero.addEventListener('mousemove', (e) => {
    const rect = hero.getBoundingClientRect();
    pointerTarget.x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    pointerTarget.y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    pointerTarget.active = true;
  }, { passive: true });

  hero.addEventListener('mouseleave', () => {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
    pointerTarget.active = false;
  }, { passive: true });

  hero.addEventListener('click', (e) => {
    if (prefersReducedMotion) return;
    if (e.target.closest('a, button')) return;
    const { cx, cy, baseR } = getOrbitAnchor();
    waves.push({ cx, cy, r: baseR, alpha: 0.55 });
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible) start();
      else stop();
    }, { threshold: 0.05 });
    observer.observe(hero);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resize();
      if (prefersReducedMotion) renderFrame();
    }, 150);
  }, { passive: true });

  resize();
  start();
})();
