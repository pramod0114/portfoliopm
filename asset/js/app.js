/* Upgraded Neural Network Background with Data Pulses */
(function initNeuralNetwork() {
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

  const PALETTE = [
    { r: 56, g: 189, b: 248 },  // cyan-400
    { r: 96, g: 165, b: 250 },  // blue-400
    { r: 129, g: 140, b: 248 }, // indigo-400
    { r: 168, g: 85, b: 247 },  // purple-500
    { r: 236, g: 72, b: 153 }   // pink-500 (subtle accent)
  ];

  function pickColor() {
    const roll = Math.random();
    if (roll < 0.30) return PALETTE[0];
    if (roll < 0.60) return PALETTE[1];
    if (roll < 0.80) return PALETTE[2];
    if (roll < 0.94) return PALETTE[3];
    return PALETTE[4];
  }

  function rgba(c, a) {
    return `rgba(${c.r}, ${c.g}, ${c.b}, ${a})`;
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let linkDist = 150;
  let mouseDist = 175;
  let nodes = [];
  let pulses = [];
  let ripples = [];
  let rafId = null;
  let isVisible = true;
  let lastSpawnTime = 0;
  let maxPulses = 18;

  const pointer = { x: null, y: null, active: false };

  function createNode() {
    const color = pickColor();
    const isHub = Math.random() < 0.22;
    const speed = isHub ? 0.22 + Math.random() * 0.2 : 0.3 + Math.random() * 0.35;
    const angle = Math.random() * Math.PI * 2;
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: isHub ? 2.6 + Math.random() * 1.3 : 1.5 + Math.random() * 1.1,
      color,
      phase: Math.random() * Math.PI * 2,
      phaseSpeed: 0.015 + Math.random() * 0.02,
      flare: 0,
      isHub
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

    const isMobile = width < 640;
    const targetCount = isMobile
      ? Math.max(24, Math.min(34, Math.round((width * height) / 14000)))
      : Math.max(48, Math.min(78, Math.round((width * height) / 16500)));

    linkDist = isMobile ? 115 : Math.min(170, Math.max(135, width * 0.12));
    mouseDist = isMobile ? 120 : 185;
    maxPulses = isMobile ? 10 : 20;

    if (nodes.length === 0) {
      nodes = Array.from({ length: targetCount }, createNode);
    } else if (nodes.length < targetCount) {
      for (let i = nodes.length; i < targetCount; i++) nodes.push(createNode());
    } else if (nodes.length > targetCount) {
      nodes.length = targetCount;
    }

    for (const node of nodes) {
      if (node.x > width) node.x = Math.random() * width;
      if (node.y > height) node.y = Math.random() * height;
    }
    pulses = pulses.filter((p) => p.from < nodes.length && p.to < nodes.length);
  }

  function getNeighbors(index) {
    const a = nodes[index];
    const maxSq = linkDist * linkDist;
    const neighbors = [];
    for (let i = 0; i < nodes.length; i++) {
      if (i === index) continue;
      const b = nodes[i];
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      if (dx * dx + dy * dy < maxSq) neighbors.push(i);
    }
    return neighbors;
  }

  function spawnPulse(fromIdx, toIdx) {
    if (pulses.length >= maxPulses || nodes.length < 2) return;
    let from = fromIdx;
    let to = toIdx;

    if (from === undefined || to === undefined) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = Math.floor(Math.random() * nodes.length);
        const neighbors = getNeighbors(candidate);
        if (neighbors.length > 0) {
          from = candidate;
          to = neighbors[Math.floor(Math.random() * neighbors.length)];
          break;
        }
      }
    }

    if (from === undefined || to === undefined) return;
    pulses.push({
      from,
      to,
      t: 0,
      speed: 0.011 + Math.random() * 0.011,
      color: nodes[from].color,
      hops: 0
    });
    nodes[from].flare = Math.max(nodes[from].flare, 0.55);
  }

  function drawConnections() {
    const maxSq = linkDist * linkDist;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dSq = dx * dx + dy * dy;
        if (dSq >= maxSq) continue;

        const strength = 1 - Math.sqrt(dSq) / linkDist;
        const alpha = strength * 0.34;
        const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        grad.addColorStop(0, rgba(a.color, alpha));
        grad.addColorStop(1, rgba(b.color, alpha));

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = strength * 1.15 + 0.35;
        ctx.stroke();
      }
    }

    if (pointer.active && pointer.x !== null && pointer.y !== null) {
      const mSq = mouseDist * mouseDist;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dx = n.x - pointer.x;
        const dy = n.y - pointer.y;
        const dSq = dx * dx + dy * dy;
        if (dSq >= mSq) continue;

        const strength = 1 - Math.sqrt(dSq) / mouseDist;
        const grad = ctx.createLinearGradient(n.x, n.y, pointer.x, pointer.y);
        grad.addColorStop(0, rgba(n.color, strength * 0.55));
        grad.addColorStop(1, `rgba(186, 230, 253, ${strength * 0.2})`);

        ctx.beginPath();
        ctx.moveTo(n.x, n.y);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = strength * 1.2 + 0.4;
        ctx.stroke();
      }
    }
  }

  function drawPulses() {
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      const a = nodes[p.from];
      const b = nodes[p.to];
      if (!a || !b) {
        pulses.splice(i, 1);
        continue;
      }

      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (Math.sqrt(dx * dx + dy * dy) > linkDist * 1.45) {
        pulses.splice(i, 1);
        continue;
      }

      p.t += p.speed;
      if (p.t >= 1) {
        b.flare = 1;
        if (p.hops < 2 && Math.random() < 0.42) {
          const neighbors = getNeighbors(p.to).filter((idx) => idx !== p.from);
          if (neighbors.length > 0) {
            p.from = p.to;
            p.to = neighbors[Math.floor(Math.random() * neighbors.length)];
            p.t = 0;
            p.color = nodes[p.from].color;
            p.hops += 1;
            continue;
          }
        }
        pulses.splice(i, 1);
        continue;
      }

      const headX = a.x + dx * p.t;
      const headY = a.y + dy * p.t;
      const tailT = Math.max(0, p.t - 0.26);
      const tailX = a.x + dx * tailT;
      const tailY = a.y + dy * tailT;

      const trailGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
      trailGrad.addColorStop(0, rgba(p.color, 0));
      trailGrad.addColorStop(0.65, rgba(p.color, 0.72));
      trailGrad.addColorStop(1, 'rgba(224, 242, 254, 0.98)');

      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(headX, headY);
      ctx.strokeStyle = trailGrad;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.stroke();

      const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, 9);
      glow.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
      glow.addColorStop(0.35, rgba(p.color, 0.55));
      glow.addColorStop(1, rgba(p.color, 0));
      ctx.beginPath();
      ctx.arc(headX, headY, 9, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();
    }
  }

  function drawRipples() {
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.radius += 3.2;
      r.alpha -= 0.022;
      if (r.alpha <= 0) {
        ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(96, 165, 250, ${r.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function drawNodes() {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.phase += n.phaseSpeed;
      const breathe = 0.5 + 0.5 * Math.sin(n.phase);
      n.flare = Math.max(0, n.flare - 0.025);

      const glowRadius = n.radius * (n.isHub ? 5.2 : 4.0) + n.flare * 10;
      const haloAlpha = (n.isHub ? 0.34 : 0.22) + breathe * 0.14 + n.flare * 0.42;

      const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, glowRadius);
      glow.addColorStop(0, rgba(n.color, Math.min(0.95, haloAlpha)));
      glow.addColorStop(0.45, rgba(n.color, Math.min(0.35, haloAlpha * 0.4)));
      glow.addColorStop(1, rgba(n.color, 0));

      ctx.beginPath();
      ctx.arc(n.x, n.y, glowRadius, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(n.x, n.y, n.radius + n.flare * 1.1, 0, Math.PI * 2);
      ctx.fillStyle = n.flare > 0.35
        ? `rgba(240, 249, 255, ${0.85 + n.flare * 0.15})`
        : rgba(n.color, 0.72 + breathe * 0.26);
      ctx.fill();
    }
  }

  function updateNodes() {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (pointer.active && pointer.x !== null && pointer.y !== null) {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 30 && dist < mouseDist) {
          const pull = (1 - dist / mouseDist) * 0.015;
          n.x += dx * pull;
          n.y += dy * pull;
        }
      }

      if (n.x < 0) {
        n.x = 0;
        n.vx = Math.abs(n.vx);
      } else if (n.x > width) {
        n.x = width;
        n.vx = -Math.abs(n.vx);
      }
      if (n.y < 0) {
        n.y = 0;
        n.vy = Math.abs(n.vy);
      } else if (n.y > height) {
        n.y = height;
        n.vy = -Math.abs(n.vy);
      }
    }
  }

  function renderFrame(timestamp) {
    ctx.clearRect(0, 0, width, height);

    if (!prefersReducedMotion) {
      updateNodes();
      if (timestamp - lastSpawnTime > (width < 640 ? 480 : 280)) {
        spawnPulse();
        lastSpawnTime = timestamp;
      }
    }

    drawConnections();
    drawRipples();
    drawPulses();
    drawNodes();

    if (!prefersReducedMotion && isVisible && !document.hidden) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      rafId = null;
    }
  }

  function start() {
    if (prefersReducedMotion) {
      renderFrame(0);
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
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  }, { passive: true });

  hero.addEventListener('mouseleave', () => {
    pointer.active = false;
  }, { passive: true });

  hero.addEventListener('click', (e) => {
    if (prefersReducedMotion) return;
    if (e.target.closest('a, button')) return;
    const rect = hero.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    ripples.push({ x: cx, y: cy, radius: 8, alpha: 0.55 });
    const nearest = nodes
      .map((n, idx) => ({ idx, d: (n.x - cx) ** 2 + (n.y - cy) ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 3);

    for (const item of nearest) {
      const neighbors = getNeighbors(item.idx);
      if (neighbors.length > 0) {
        spawnPulse(item.idx, neighbors[Math.floor(Math.random() * neighbors.length)]);
      }
    }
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
      if (prefersReducedMotion) renderFrame(0);
    }, 150);
  }, { passive: true });

  resize();
  if (!prefersReducedMotion) {
    for (let i = 0; i < (width < 640 ? 4 : 8); i++) {
      spawnPulse();
    }
  }
  start();
})();
