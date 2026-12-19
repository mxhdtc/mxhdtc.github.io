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

  // Kinetic Langevin in a quadratic potential, in dimensionless time.
  // A symmetric kick–drift–OU–drift–kick step gives continuous-looking
  // position paths without putting independent jitter on the rendered line.
  function advance(s, dt, friction) {
    const half = dt / 2;
    s.v -= half * s.q;
    s.q += half * s.v;
    const decay = Math.exp(-friction * dt);
    s.v = decay * s.v + Math.sqrt(1 - decay * decay) * normal();
    s.q += half * s.v;
    s.v -= half * s.q;
  }

  // Each density is translated and dilated. The inverse scale on the
  // height keeps the integral of each original curve constant.
  const coral = {loc:{q:0, v:1.15}, spread:{q:0, v:-0.86}, color:'#ffac94', tint:'#ffa285'};
  const cyan = {loc:{q:0, v:-1.22}, spread:{q:-0.9, v:1.3}, color:'#92efff', tint:'#8edfff'};
  const curves = [coral, cyan];
  function evolve(dt) {
    for (const c of curves) {
      advance(c.loc, dt * 0.58, 0.87);
      advance(c.spread, dt * 0.77, 1.06);
    }
    coral.peak = 297 + 54 * Math.tanh(coral.loc.q);
    coral.scale = Math.exp(0.21 * Math.tanh(coral.spread.q));
    cyan.peak = 457 + 48 * Math.tanh(cyan.loc.q);
    cyan.scale = 1 + 0.16 * (Math.tanh(cyan.spread.q) + Math.tanh(0.9));
  }
  cyan.height = x => 224 / cyan.scale * bell((x - cyan.peak) / (61 * cyan.scale));
  coral.height = x => {
    const ratio = 1 + (x - coral.peak) / (177 * coral.scale);
    return ratio > 0 ? 137 / coral.scale * bell(Math.log(ratio) / 0.5) : 0;
  };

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
    curve:curves[i % 2], q:normal(), v:normal(),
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
  function halftone(dt) {
    ctx.save();
    for (const {x, dots} of grid) {
      const yBlue = base - cyan.height(x), yRed = base - coral.height(x);
      const cool = 0.9 * bell((x - cyan.peak - 13) / 185);
      const warm = 0.84 * bell((x - coral.peak - 37) / 129);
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
      advance(p, dt * 0.46, 1.25);
      const c = p.curve;
      const x = c.peak + c.scale * (c === cyan ? 61 * p.q : 177 * Math.expm1(0.25 + 0.5 * p.q));
      if (x < 130 || x > W) continue;
      dot(x, base - c.height(x) + p.offset, p.radius, c === cyan ? '#c6f9ff' : '#ffe0b5', p.alpha);
    }
    ctx.restore();
  }
  function trace(c) {
    const ridge = new Path2D();
    for (let x = 46; x <= W + 2; x += 2) ridge.lineTo(x, base - c.height(x));
    const shade = new Path2D(ridge);
    shade.lineTo(W + 2, base + 10);
    shade.lineTo(46, base + 10);
    shade.closePath();
    const fill = ctx.createLinearGradient(0, base - c.height(c.peak), 0, base + 10);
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
    evolve(dt);
    ctx.clearRect(0, 0, W, H);
    glow(427, 174, 264, 211, '#163ca7', 0.74);
    glow(cyan.peak + 93, 98, 196, 218, '#2fbaff', 0.39);
    glow(coral.peak - 29, 175, 170 * coral.scale, 153, '#f24776', 0.44);
    glow(coral.peak + 59, 223, 219, 164, '#ff8657', 0.44);
    glow(cyan.peak + 16, 179, 110 * cyan.scale, 182, '#83e8ff', 0.55);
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
