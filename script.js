/* ═══════════════════════════════════════
   OVA – Área entre Curvas | script.js
════════════════════════════════════════ */

// ── Cursor glow effect ──────────────────────────────────────────────────────
const cursorGlow = document.getElementById('cursorGlow');
let mouseX = 0, mouseY = 0;
let glowX = 0, glowY = 0;

document.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
});

(function animateGlow() {
  glowX += (mouseX - glowX) * 0.08;
  glowY += (mouseY - glowY) * 0.08;
  if (cursorGlow) {
    cursorGlow.style.left = glowX + 'px';
    cursorGlow.style.top  = glowY + 'px';
  }
  requestAnimationFrame(animateGlow);
})();

// ── Particle canvas ──────────────────────────────────────────────────────────
const canvas = document.getElementById('particleCanvas');
if (canvas) {
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resizeCanvas() {
    canvas.width  = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
  }

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x     = Math.random() * canvas.width;
      this.y     = Math.random() * canvas.height;
      this.vx    = (Math.random() - 0.5) * 0.4;
      this.vy    = (Math.random() - 0.5) * 0.4;
      this.size  = Math.random() * 1.5 + 0.5;
      this.alpha = Math.random() * 0.5 + 0.1;
      this.color = Math.random() > 0.5 ? '0,229,255' : '167,139,250';
      this.life  = 0;
      this.maxLife = Math.random() * 300 + 200;
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.life++;
      if (this.life > this.maxLife || this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
        this.reset();
      }
    }
    draw() {
      const fade = Math.sin((this.life / this.maxLife) * Math.PI);
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${this.alpha * fade})`;
      ctx.fill();
    }
  }

  function initParticles() {
    resizeCanvas();
    particles = Array.from({ length: 80 }, () => new Particle());
  }

  function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          const fade = Math.sin((particles[i].life / particles[i].maxLife) * Math.PI);
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0,229,255, ${(1 - dist / 100) * 0.08 * fade})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
  }

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    drawConnections();
    requestAnimationFrame(animateParticles);
  }

  window.addEventListener('resize', resizeCanvas);
  initParticles();
  animateParticles();
}

// ── Navbar mobile toggle ────────────────────────────────────────────────────
function toggleNav() {
  document.querySelector('.nav-links').classList.toggle('open');
}

document.querySelectorAll('.nav-links a').forEach(a => {
  a.addEventListener('click', () => {
    document.querySelector('.nav-links').classList.remove('open');
  });
});

// ── Navbar scroll effect ────────────────────────────────────────────────────
window.addEventListener('scroll', () => {
  const nav = document.getElementById('navbar');
  nav.style.boxShadow = window.scrollY > 50
    ? '0 4px 30px rgba(0,0,0,0.5)'
    : '';
});

// ── Scroll-triggered animations ─────────────────────────────────────────────
const scrollObserver = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      // Stagger children
      const delay = e.target.dataset.delay || 0;
      setTimeout(() => {
        e.target.classList.add('visible');
      }, delay);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

// ── Gráfica Interactiva con Canvas ───────────────────────────────────────────
(function initGrafica() {
  const canvas  = document.getElementById('graficaCanvas');
  if (!canvas) return;
  const ctx     = canvas.getContext('2d');
  const tooltip = document.getElementById('canvasTooltip');
  let animFrame, drawProgress = 0, isAnimating = false;

  const W = 640, H = 400;
  canvas.width = W; canvas.height = H;

  const MARGIN = { top: 30, right: 30, bottom: 40, left: 50 };
  const plotW  = W - MARGIN.left - MARGIN.right;
  const plotH  = H - MARGIN.top  - MARGIN.bottom;

  const XMIN = -3, XMAX = 5;
  const YMIN = -2, YMAX = 9;

  function toCanvasX(x) { return MARGIN.left + (x - XMIN) / (XMAX - XMIN) * plotW; }
  function toCanvasY(y) { return MARGIN.top  + (YMAX - y) / (YMAX - YMIN) * plotH; }

  // ── Expression parser: convierte texto a función ──
  function parseExpr(expr) {
    // Normalize: x^n -> Math.pow(x,n), common functions
    let e = expr.trim()
      .replace(/\^/g, '**')
      .replace(/\bsin\b/g, 'Math.sin')
      .replace(/\bcos\b/g, 'Math.cos')
      .replace(/\btan\b/g, 'Math.tan')
      .replace(/\bsqrt\b/g, 'Math.sqrt')
      .replace(/\babs\b/g, 'Math.abs')
      .replace(/\bexp\b/g, 'Math.exp')
      .replace(/\blog\b/g, 'Math.log')
      .replace(/\bln\b/g,  'Math.log')
      .replace(/\bpi\b/g,  'Math.PI')
      .replace(/\be\b/g,   'Math.E');
    try {
      // eslint-disable-next-line no-new-func
      const fn = new Function('x', `"use strict"; return (${e});`);
      fn(0); // test it compiles and runs
      return { fn, error: null };
    } catch(err) {
      return { fn: null, error: err.message };
    }
  }

  function getFuncs() {
    const fExpr = document.getElementById('fExpr').value;
    const gExpr = document.getElementById('gExpr').value;
    const fParsed = parseExpr(fExpr);
    const gParsed = parseExpr(gExpr);
    const errEl = document.getElementById('funcError');
    if (fParsed.error || gParsed.error) {
      errEl.style.display = 'block';
      errEl.textContent = fParsed.error
        ? `Error en f(x): ${fParsed.error}`
        : `Error en g(x): ${gParsed.error}`;
      return null;
    }
    errEl.style.display = 'none';
    return {
      f: x => { try { const v = fParsed.fn(x); return isFinite(v) ? v : NaN; } catch(e){ return NaN; } },
      g: x => { try { const v = gParsed.fn(x); return isFinite(v) ? v : NaN; } catch(e){ return NaN; } }
    };
  }

  window.resetGrafica = function() {
    document.getElementById('fExpr').value = 'x + 2';
    document.getElementById('gExpr').value = 'x^2';
    document.getElementById('funcError').style.display = 'none';
    render(1);
  };

  function findIntersections(f, g) {
    const pts = [];
    const N = 2000;
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const x = XMIN + i / N * (XMAX - XMIN);
      const diff = f(x) - g(x);
      if (prev !== null && Math.sign(diff) !== Math.sign(prev.diff)) {
        let lo = prev.x, hi = x;
        for (let j = 0; j < 30; j++) {
          const mid = (lo + hi) / 2;
          if (Math.sign(f(mid)-g(mid)) === Math.sign(prev.diff)) lo = mid; else hi = mid;
        }
        pts.push((lo + hi) / 2);
      }
      prev = { x, diff };
    }
    return pts;
  }

  function computeArea(f, g, x0, x1) {
    const N = 5000;
    const dx = (x1 - x0) / N;
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const x = x0 + (i + .5) * dx;
      const fy = f(x), gy = g(x);
      if (!isNaN(fy) && !isNaN(gy)) sum += Math.abs(fy - gy) * dx;
    }
    return sum;
  }

  function drawGrid() {
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth = 1;
    for (let x = Math.ceil(XMIN); x <= XMAX; x++) {
      const cx = toCanvasX(x);
      ctx.beginPath(); ctx.moveTo(cx, MARGIN.top); ctx.lineTo(cx, MARGIN.top + plotH); ctx.stroke();
    }
    for (let y = Math.ceil(YMIN); y <= YMAX; y++) {
      const cy = toCanvasY(y);
      ctx.beginPath(); ctx.moveTo(MARGIN.left, cy); ctx.lineTo(MARGIN.left + plotW, cy); ctx.stroke();
    }
  }

  function drawAxes() {
    const x0 = toCanvasX(0), y0 = toCanvasY(0);
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(MARGIN.left, y0); ctx.lineTo(MARGIN.left + plotW, y0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, MARGIN.top); ctx.lineTo(x0, MARGIN.top + plotH); ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.font = '11px Space Mono, monospace';
    ctx.textAlign = 'center';
    for (let x = Math.ceil(XMIN); x <= XMAX; x++) {
      if (x === 0) continue;
      ctx.fillText(x, toCanvasX(x), y0 + 18);
    }
    ctx.textAlign = 'right';
    for (let y = Math.ceil(YMIN); y <= YMAX; y++) {
      if (y === 0) continue;
      ctx.fillText(y, x0 - 6, toCanvasY(y) + 4);
    }
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.font = '13px Outfit, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('x', MARGIN.left + plotW + 12, y0 + 4);
    ctx.fillText('y', x0, MARGIN.top - 8);
  }

  function drawFunction(f, color, glow, progress) {
    const N = Math.floor(progress * plotW);
    ctx.save();
    ctx.shadowColor = glow; ctx.shadowBlur = 12;
    ctx.strokeStyle = color; ctx.lineWidth = 2.5;
    ctx.beginPath();
    let first = true;
    for (let px = 0; px < N; px++) {
      const x = XMIN + px / plotW * (XMAX - XMIN);
      const y = f(x);
      if (isNaN(y) || y < YMIN - 2 || y > YMAX + 2) { first = true; continue; }
      const cx = toCanvasX(x), cy = toCanvasY(y);
      if (first) { ctx.moveTo(cx, cy); first = false; } else ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawShading(f, g, ints, alpha) {
    if (ints.length < 2) return;
    const a = Math.max(XMIN, ints[0]);
    const b = Math.min(XMAX, ints[ints.length - 1]);
    const N = 800;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const x = a + i / N * (b - a);
      const y = Math.max(YMIN, Math.min(YMAX, f(x)));
      const cx = toCanvasX(x), cy = toCanvasY(y);
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    }
    for (let i = N; i >= 0; i--) {
      const x = a + i / N * (b - a);
      const y = Math.max(YMIN, Math.min(YMAX, g(x)));
      ctx.lineTo(toCanvasX(x), toCanvasY(y));
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(toCanvasX(a), 0, toCanvasX(b), 0);
    grad.addColorStop(0,   `rgba(139,92,246,${alpha})`);
    grad.addColorStop(.5,  `rgba(37,99,235,${alpha * 1.3})`);
    grad.addColorStop(1,   `rgba(6,182,212,${alpha})`);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.shadowColor = 'rgba(139,92,246,.5)'; ctx.shadowBlur = 8;
    ctx.strokeStyle = 'rgba(139,92,246,.6)'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function drawLabels(f, g) {
    ctx.font = 'bold 13px Outfit, sans-serif';
    ctx.fillStyle = '#38bdf8';
    const fx = XMAX - .5;
    const fy = f(fx);
    if (!isNaN(fy) && fy > YMIN && fy < YMAX) {
      ctx.fillText('f(x)', toCanvasX(fx) - 5, toCanvasY(fy) - 8);
    }
    ctx.fillStyle = '#a78bfa';
    const gx = XMAX - .5;
    const gy = g(gx);
    if (!isNaN(gy) && gy > YMIN && gy < YMAX) {
      ctx.fillText('g(x)', toCanvasX(gx) - 5, toCanvasY(gy) + 18);
    }
  }

  function drawIntersectionPoints(ints, f) {
    ints.forEach(xi => {
      const yi = f(xi);
      if (isNaN(yi)) return;
      const cx = toCanvasX(xi), cy = toCanvasY(yi);
      ctx.save();
      ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 14;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.font = '11px Space Mono, monospace';
      ctx.fillText(`(${xi.toFixed(2)}, ${yi.toFixed(2)})`, cx + 8, cy - 8);
      ctx.restore();
    });
  }

  function render(progress) {
    ctx.clearRect(0, 0, W, H);
    const funcs = getFuncs();
    if (!funcs) { drawGrid(); drawAxes(); return; }
    const { f, g } = funcs;
    const alpha = parseInt(document.getElementById('alphaSlider').value) / 100;
    const ints  = findIntersections(f, g);

    drawGrid();
    drawAxes();
    if (ints.length >= 2) drawShading(f, g, ints, alpha * progress);
    drawFunction(f, '#38bdf8', 'rgba(56,189,248,.5)', progress);
    drawFunction(g, '#a78bfa', 'rgba(167,139,250,.5)', progress);
    if (progress > .95) {
      drawLabels(f, g);
      drawIntersectionPoints(ints, f);
      if (ints.length >= 2) {
        const area = computeArea(f, g, ints[0], ints[ints.length - 1]);
        document.getElementById('areaValue').textContent = area.toFixed(4) + ' u²';
      }
    }
  }

  window.animateCurves = function() {
    const funcs = getFuncs();
    if (!funcs) return;
    if (isAnimating) { cancelAnimationFrame(animFrame); isAnimating = false; drawProgress = 0; }
    isAnimating = true; drawProgress = 0;
    const { f, g } = funcs;
    const ints = findIntersections(f, g);

    const fExpr = document.getElementById('fExpr').value;
    const gExpr = document.getElementById('gExpr').value;
    let disp = `f(x) = ${fExpr},  g(x) = ${gExpr}`;
    if (ints.length >= 2) disp += ` | Intersecciones: x ≈ ${ints.map(v=>v.toFixed(2)).join(', ')}`;
    document.getElementById('formulaDisplay').textContent = disp;

    function step() {
      drawProgress = Math.min(1, drawProgress + .02);
      render(drawProgress);
      if (drawProgress < 1) animFrame = requestAnimationFrame(step); else isAnimating = false;
    }
    requestAnimationFrame(step);
  };

  // Initial render
  render(1);

  document.getElementById('alphaSlider').addEventListener('input', function() {
    document.getElementById('alphaVal').textContent = this.value;
    render(1);
  });
  // Re-render on Enter key in function inputs
  ['fExpr','gExpr'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); render(1); }
    });
    document.getElementById(id).addEventListener('input', () => render(1));
  });

  // Tooltip on mousemove
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const px = (e.clientX - rect.left) * scaleX;
    const x  = XMIN + (px - MARGIN.left) / plotW * (XMAX - XMIN);
    const { f, g } = getFuncs();
    const fy = f(x), gy = g(x);
    if (isNaN(fy) || isNaN(gy)) { tooltip.style.opacity = '0'; return; }
    tooltip.style.opacity = '1';
    tooltip.style.left = (e.clientX - rect.left + 14) + 'px';
    tooltip.style.top  = (e.clientY - rect.top  - 30) + 'px';
    tooltip.textContent = `x=${x.toFixed(2)}  f=${fy.toFixed(2)}  g=${gy.toFixed(2)}`;
  });
  canvas.addEventListener('mouseleave', () => { tooltip.style.opacity = '0'; });
})();

// ── Ejemplo paso a paso ──────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  [1,2,3,4,5].forEach(n => {
    const paso = document.getElementById(`paso${n}`);
    if (paso) paso.classList.add('open');
  });

  // Attach scroll observer to cards, headers, and other elements
  document.querySelectorAll('.objetivo-card').forEach((el, i) => {
    el.classList.add('scroll-animate');
    el.dataset.delay = i * 80;
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.marco-card').forEach((el, i) => {
    el.classList.add('scroll-animate');
    el.dataset.delay = i * 60;
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.ejercicio-card').forEach((el, i) => {
    el.classList.add('scroll-animate');
    el.dataset.delay = i * 100;
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.paso').forEach((el, i) => {
    el.classList.add('scroll-animate');
    el.dataset.delay = i * 80;
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.section-header').forEach(el => {
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.grafica-controls, #desmos-container').forEach((el, i) => {
    el.classList.add('scroll-animate-left');
    el.dataset.delay = i * 120;
    scrollObserver.observe(el);
  });

  document.querySelectorAll('.ref-category').forEach((el, i) => {
    el.classList.add('scroll-animate');
    el.dataset.delay = i * 100;
    scrollObserver.observe(el);
  });

  document.querySelector('.quiz-container') && (() => {
    const qc = document.querySelector('.quiz-container');
    qc.classList.add('scroll-animate');
    scrollObserver.observe(qc);
  })();

  updateNavButtons();
});

function togglePaso(n) {
  const paso = document.getElementById(`paso${n}`);
  if (!paso) return;
  paso.classList.toggle('open');
}

// ── Ejercicios – revelar solución ────────────────────────────────────────────
function toggleSol(id, btn) {
  const sol = document.getElementById(id);
  if (!sol) return;
  const visible = sol.style.display !== 'none';
  sol.style.display = visible ? 'none' : 'block';
  btn.textContent = visible ? 'Revelar solución' : 'Ocultar solución';
  btn.classList.toggle('active', !visible);
  if (!visible) MathJax && MathJax.typesetPromise([sol]);
}

// ── Quiz interactivo ─────────────────────────────────────────────────────────
const TOTAL_Q = 5;
let currentQ = 1;
let score = 0;
let answered = {};

const feedbacks = {
  1: {
    correct: 'Correcto. La fórmula es $A = \\int_a^b [f(x) - g(x)]\\,dx$ cuando $f(x) \\geq g(x)$ en $[a,b]$.',
    wrong: 'Incorrecto. La fórmula correcta resta la función inferior de la superior: $A = \\int_a^b [f(x) - g(x)]\\,dx$.'
  },
  2: {
    correct: 'Exacto. Resolviendo $x^2 = x$ obtenemos $x(x-1)=0$, por lo que $x=0$ y $x=1$ son los límites.',
    wrong: 'Incorrecto. Iguala $x^2 = x \\Rightarrow x^2 - x = 0 \\Rightarrow x(x-1) = 0$, obteniendo $x=0$ y $x=1$.'
  },
  3: {
    correct: 'Correcto. Si las curvas se cruzan, $f(x)-g(x)$ cambia de signo y hay que dividir el intervalo o usar valor absoluto.',
    wrong: 'Incorrecto. Si las curvas se intersecan en el interior, el resultado podría cancelarse. Hay que dividir en subintervalos.'
  },
  4: {
    correct: 'Bien. $\\int_{-2}^{2}(4-x^2)\\,dx = [4x - x^3/3]_{-2}^{2} = (8-8/3) - (-8+8/3) = 32/3$.',
    wrong: 'Incorrecto. La integral es $\\int_{-2}^{2}(4-x^2)\\,dx$ y el resultado es $\\frac{32}{3}$ u².'
  },
  5: {
    correct: 'Correcto. Integrar respecto a $y$ es conveniente cuando las curvas se expresan como $x = f(y)$ o la región es más simple en esa dirección.',
    wrong: 'Incorrecto. Se integra respecto a $y$ cuando las funciones se expresan más naturalmente como $x = f(y)$.'
  }
};

function responder(qNum, opcion, esCorrecta) {
  if (answered[qNum]) return;
  answered[qNum] = esCorrecta;
  if (esCorrecta) score++;

  const question = document.getElementById(`q${qNum}`);
  const options = question.querySelectorAll('.option');
  options.forEach(btn => {
    btn.disabled = true;
    const label = btn.textContent.trim().charAt(0);
    if (label === opcion) {
      btn.classList.add(esCorrecta ? 'correct' : 'wrong');
    } else if (!esCorrecta) {
      const onclickAttr = btn.getAttribute('onclick') || '';
      if (onclickAttr.includes(', true)')) {
        btn.classList.add('correct');
      }
    }
  });

  const fb = document.getElementById(`fb${qNum}`);
  fb.className = `q-feedback ${esCorrecta ? 'correct' : 'wrong'}`;
  fb.innerHTML = esCorrecta ? feedbacks[qNum].correct : feedbacks[qNum].wrong;
  MathJax && MathJax.typesetPromise([fb]);

  updateNavButtons();
  updateProgress();
}

function updateNavButtons() {
  const btnPrev   = document.getElementById('btnPrev');
  const btnNext   = document.getElementById('btnNext');
  const btnResult = document.getElementById('btnResult');

  btnPrev.style.display   = currentQ > 1 ? 'inline-block' : 'none';
  btnNext.style.display   = currentQ < TOTAL_Q ? 'inline-block' : 'none';
  btnResult.style.display = currentQ === TOTAL_Q ? 'inline-block' : 'none';
}

function updateProgress() {
  const pct = (Object.keys(answered).length / TOTAL_Q) * 100;
  document.getElementById('progressBar').style.width = `${pct}%`;
}

function nextQ() {
  if (currentQ >= TOTAL_Q) return;
  showQ(currentQ + 1);
}

function prevQ() {
  if (currentQ <= 1) return;
  showQ(currentQ - 1);
}

function showQ(n) {
  document.getElementById(`q${currentQ}`).classList.remove('active');
  currentQ = n;
  document.getElementById(`q${currentQ}`).classList.add('active');
  updateNavButtons();
  MathJax && MathJax.typesetPromise([document.getElementById(`q${currentQ}`)]);
}

function showResult() {
  const scoreEl = document.getElementById('quizScore');
  const pct = Math.round((score / TOTAL_Q) * 100);

  let symbol, msg, color;
  if (pct === 100) { symbol = '★'; msg = 'Perfecto. Dominas el tema completamente.'; color = 'var(--green)'; }
  else if (pct >= 80) { symbol = '◆'; msg = 'Muy bien. Tienes un sólido dominio del tema.'; color = 'var(--accent)'; }
  else if (pct >= 60) { symbol = '▲'; msg = 'Bien, pero te recomendamos repasar algunos conceptos.'; color = 'var(--yellow)'; }
  else { symbol = '↑'; msg = 'Necesitas repasar el material. Puedes mejorar.'; color = 'var(--accent2)'; }

  scoreEl.innerHTML = `
    <div style="font-size:2.5rem;margin-bottom:0.5rem;color:${color};font-family:var(--font-display)">${symbol}</div>
    <h2 style="color:${color}">${score} / ${TOTAL_Q}</h2>
    <p style="font-size:1.1rem;color:var(--text);margin-bottom:0.5rem">${pct}% de aciertos</p>
    <p>${msg}</p>
    <button class="btn-primary" style="margin-top:1.5rem" onclick="resetQuiz()">Reintentar</button>
  `;
  scoreEl.style.display = 'block';
  scoreEl.style.background = `linear-gradient(135deg, rgba(0,0,0,0.3), rgba(0,0,0,0.1))`;
  scoreEl.style.border = `1px solid ${color}33`;
  scoreEl.style.borderRadius = 'var(--radius)';

  document.getElementById('btnResult').style.display = 'none';
  document.getElementById('btnNext').style.display = 'none';
  document.getElementById('btnPrev').style.display = 'none';
}

function resetQuiz() {
  score = 0;
  answered = {};
  currentQ = 1;

  for (let i = 1; i <= TOTAL_Q; i++) {
    const q = document.getElementById(`q${i}`);
    q.classList.remove('active');
    q.querySelectorAll('.option').forEach(b => {
      b.disabled = false;
      b.classList.remove('correct', 'wrong');
    });
    const fb = document.getElementById(`fb${i}`);
    fb.className = 'q-feedback';
    fb.innerHTML = '';
  }

  document.getElementById(`q1`).classList.add('active');
  document.getElementById('quizScore').style.display = 'none';
  document.getElementById('progressBar').style.width = '0%';
  updateNavButtons();
}
