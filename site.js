(() => {
  const nav = document.querySelector('#navigation');
  const menu = document.querySelector('.menu');
  const extra = document.querySelector('#more');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('span').textContent = open ? '×' : '☰';
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.site-header')) setMenu(false);
  });
  matchMedia('(max-width:960px)').addEventListener('change', () => setMenu(false));
  document.querySelectorAll('[data-more]').forEach(button => {
    button.onclick = () => {
      if (nav.classList.contains('open')) menu.focus();
      extra.showModal();
      extra.scrollTop = button.dataset.more ? document.getElementById('earlier').offsetTop - 75 : 0;
    };
  });
  extra.querySelector('button').onclick = () => extra.close();
  extra.addEventListener('click', event => {
    if (event.target !== extra) return;
    const r = extra.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) extra.close();
  });
  const fromFigma = () => {
    if (location.hash === '#compare') {
      document.getElementById('research').scrollIntoView({behavior:'instant'});
      document.querySelector('[data-compare]').click();
    }
  };
  window.addEventListener('hashchange', fromFigma);
  window.addEventListener('DOMContentLoaded', fromFigma);
})();

/* Density motion — progressive enhancement of the original 720 × 340 SVG. */
(() => {
  const image = document.querySelector('img.density');
  const hero = image?.closest('.hero');
  if (!hero || typeof Path2D === 'undefined') return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const W = 720, H = 340, base = 267, tau = 2 * Math.PI;
  canvas.className = image.className;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.display = 'block';
  canvas.style.aspectRatio = '720 / 340';
  const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(tau * Math.random());
  const bell = z => Math.exp(-0.5 * z * z);

  const duration = 24, steps = duration * 10;
  let seconds = 0;

  // Sample underdamped Langevin paths in a harmonic potential. Replay
  // one period of noise during warm-up to settle onto a closed orbit.
  // Cyclic cubic interpolation matches both position and velocity at 0.
  function langevin(speed, friction) {
    const dt = speed * duration / steps, decay = Math.exp(-friction * dt);
    const noise = Float32Array.from({length:steps}, () => Math.sqrt(1 - decay * decay) * normal());
    const path = new Float32Array(steps);
    let q = 0, v = 0;
    for (let cycle = 0; cycle < 4; cycle++) {
      for (let i = 0; i < steps; i++) {
        path[i] = q;
        v -= dt * q / 2;
        q += dt * v / 2;
        v = decay * v + noise[i];
        q += dt * v / 2;
        v -= dt * q / 2;
      }
    }
    return phase => {
      const u = phase * steps, i = Math.floor(u), f = u - i;
      const a = path[(i + steps - 1) % steps], b = path[i % steps];
      const c = path[(i + 1) % steps], d = path[(i + 2) % steps];
      return b + f * 0.5 * (c - a + f * (2*a - 5*b + 4*c - d + f * (3*(b - c) + d - a)));
    };
  }
  function fluctuation(speed) {
    const path = langevin(speed, 1.1);
    return phase => Math.tanh((path(phase) - path(0)) * 0.65);
  }
  // Each color is a mixture. Its components coincide at the start, then
  // separate smoothly. Scaling by 1 / width preserves the area throughout.
  function mixture(color, tint, kernel, weight) {
    const c = {color, tint, weight, drift:fluctuation(0.68), spread:fluctuation(0.91)};
    c.height = x => (1 - weight) * kernel((x - c.first) / c.scale) / c.scale
      + weight * kernel((x - c.second) / c.width) / c.width;
    return c;
  }
  const coral = mixture('#ffac94', '#ffa285', x =>
    x <= -177 ? 0 : 137 * bell(Math.log1p(x / 177) / 0.5), 0.40);
  const cyan = mixture('#92efff', '#8edfff', x => 224 * bell(x / 61), 0.44);
  const curves = [coral, cyan];
  function evolve(phase) {
    const t = tau * phase, wave = Math.sin(t), sway = Math.sin(2 * t);
    for (const c of curves) {
      const blue = c === cyan;
      const split = Math.max(0, blue ? wave : -wave) ** 2;
      const separation = (blue ? -154 : 164) * split;
      c.center = (blue ? 457 - 29*sway - 16*wave : 297 + 32*sway - 8*wave)
        + 12 * c.drift(phase);
      c.first = c.center - c.weight * separation;
      c.second = c.first + separation;
      c.scale = blue
        ? 1 + 0.20 * wave * wave + 0.024 * c.spread(phase) - 0.38 * split
        : 1 - 0.10 * sway + 0.13 * wave * wave + 0.06 * c.spread(phase) - 0.42 * split;
      c.width = c.scale * (1 - (blue ? 0.07 : 0.15) * split);
    }
  }

  const grid = [];
  for (let x = 10; x < W; x += 12) {
    const dots = [];
    for (let y = 6; y < H; y += 12) {
      const wash = 0.68 * bell((x - 538 + y * 0.51) / 128) + 0.54 * bell((x - 590 - y * 0.45) / 158);
      dots.push({y, wash, size:1.2 + 0.42 * Math.random(), white:Math.random() > 0.63});
    }
    grid.push({x, dots});
  }
  // The latent sample coordinates also follow Langevin paths. For coral
  // the lognormal mode is exp(mu - sigma²), hence the 0.25 shift.
  const samples = Array.from({length:560}, (_, i) => ({
    curve:curves[i % 2], path:langevin(0.46, 1.25),
    secondary:Math.random() < curves[i % 2].weight,
    offset:(Math.random() - 0.4) * Math.random() * 93,
    radius:0.32 + Math.random() * 1.1, alpha:0.27 + Math.random() * 0.6
  }));
  function glow(x, y, w, h, color, opacity) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.globalAlpha = opacity;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  function dot(x, y, r, color, alpha) {
    ctx.fillStyle = color;
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
  }
  function halftone(phase) {
    ctx.save();
    for (const {x, dots} of grid) {
      const yBlue = base - cyan.height(x), yRed = base - coral.height(x);
      const cool = 0.9 * bell((x - cyan.center - 13) / 185);
      const warm = 0.84 * bell((x - coral.center - 37) / 129);
      for (const d of dots) {
        const a = cool * bell((d.y - yBlue) / 28);
        const b = warm * bell((d.y - yRed) / 23);
        const strength = (d.wash + a + b) * Math.min(1, x / 210);
        const hue = d.white ? '#fff' : b > a && x < 410 ? (x < 318 ? '#ff99ab' : '#ffe0b5')
          : (x > 455 ? '#c6f9ff' : '#80cfff');
        dot(x, d.y, 0.34 + strength * d.size, hue, 0.1 + strength * 0.46);
      }
    }
    for (const p of samples) {
      const c = p.curve, q = p.path(phase);
      const z = c === cyan ? 61 * q : 177 * Math.expm1(0.25 + 0.5 * q);
      const x = p.secondary ? c.second + c.width * z : c.first + c.scale * z;
      if (x < 130 || x > W) continue;
      dot(x, base - c.height(x) + p.offset, p.radius, c === cyan ? '#c6f9ff' : '#ffe0b5', p.alpha);
    }
    ctx.restore();
  }
  function trace(c) {
    const ridge = new Path2D();
    let top = base;
    for (let x = 46; x <= W + 2; x += 2) {
      const y = base - c.height(x);
      top = Math.min(top, y);
      ridge.lineTo(x, y);
    }
    const shade = new Path2D(ridge);
    shade.lineTo(W + 2, base + 10);
    shade.lineTo(46, base + 10);
    shade.closePath();
    const fill = ctx.createLinearGradient(0, top, 0, base + 10);
    fill.addColorStop(0, c.tint + '66');
    fill.addColorStop(1, c.tint + '00');
    ctx.save();
    ctx.fillStyle = fill;
    ctx.fill(shade);
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 0.72;
    for (let i = -9; i <= 7; i++) {
      if (!i) continue;
      ctx.save();
      ctx.translate(0, base + 0.95 * i);
      ctx.scale(1, 1 + 0.025 * i);
      ctx.translate(0, -base);
      ctx.globalAlpha = 0.04 + (10 - Math.abs(i)) * 0.028;
      ctx.stroke(ridge);
      ctx.restore();
    }
    for (const [width, opacity] of [[10, 0.06], [5, 0.16], [2.5, 1]]) {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = width;
      ctx.stroke(ridge);
    }
    ctx.restore();
  }
  function draw(dt) {
    seconds = (seconds + dt) % duration;
    const phase = seconds / duration;
    evolve(phase);
    ctx.clearRect(0, 0, W, H);
    glow(427, 174, 264, 211, '#163ca7', 0.74);
    glow(cyan.center + 93, 98, 196, 218, '#2fbaff', 0.39);
    glow(coral.first - 29, 175, 170 * coral.scale, 153, '#f24776', 0.44);
    glow(coral.second + 59, 223, 219, 164, '#ff8657', 0.44);
    glow(cyan.first + 16, 179, 110 * cyan.scale, 182, '#83e8ff', 0.55);
    glow(679, 236, 130, 132, '#1f62c3', 0.43);
    halftone(dt);
    curves.forEach(trace);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.style.cssText = 'position:absolute;bottom:12px;right:max(14px,50% - 650px);width:34px;height:34px;display:grid;place-items:center;border:1px solid #cde7ff55;color:#e0f5ff;background:#000e2f88;border-radius:50%';
  hero.style.position = 'relative';
  let paused = false, visible = true, mounted = false, frame = null, last = null;
  function label() {
    button.title = (paused ? 'Play' : 'Pause') + ' density animation';
    button.setAttribute('aria-label', button.title);
    const path = paused ? 'M5 3L14 9L5 15Z' : 'M4 3h3v12H4zM11 3h3v12h-3z';
    button.innerHTML = '<svg width="15" height="15" viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="' + path + '"/></svg>';
  }
  function resize() {
    if (!mounted) return;
    const width = canvas.getBoundingClientRect().width;
    const scale = Math.min(2, Math.max(1, Math.ceil(width * window.devicePixelRatio / W)));
    if (canvas.width === W * scale) return;
    canvas.width = W * scale;
    canvas.height = H * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(0);
  }
  function tick(time) {
    if (last === null) last = time;
    const elapsed = time - last;
    if (elapsed >= 1000 / 30 - 0.5) {
      draw(Math.min(elapsed / 1000, 0.08));
      last = time;
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    const active = mounted && visible && !paused && !document.hidden;
    if (active && frame === null) frame = requestAnimationFrame(tick);
    if (!active && frame !== null) {
      cancelAnimationFrame(frame);
      frame = last = null;
    }
  }
  function preference() {
    if (reduced.matches && mounted) {
      mounted = false;
      canvas.replaceWith(image);
      button.remove();
    } else if (!reduced.matches && !mounted) {
      mounted = true;
      image.replaceWith(canvas);
      label();
      hero.append(button);
      resize();
    }
    sync();
  }
  button.addEventListener('click', () => { paused = !paused; label(); sync(); });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
  }
  window.addEventListener('resize', resize);
  reduced.addEventListener('change', preference);
  preference();
})();
