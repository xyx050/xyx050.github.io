/* ==========================================================================
   Yixian Xu — Academic Homepage Interactions & Scientific Paper Visualizations
   ========================================================================== */

(function () {
  'use strict';

  /* ---------- Toast Feedback ---------- */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2200);
  }

  /* ---------- Copy Utility ---------- */
  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showToast(successMsg);
    }
  }

  /* ---------- Theme Toggle ---------- */
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('theme', next);
      window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: next } }));
    });
  }

  /* ---------- Mobile Navigation ---------- */
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileNav = document.getElementById('mobileNav');
  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
      mobileNav.hidden = isOpen;
    });

    mobileNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileNav.hidden = true;
      });
    });
  }

  /* ---------- Copy Email ---------- */
  const copyEmailBtn = document.getElementById('copyEmailBtn');
  if (copyEmailBtn) {
    copyEmailBtn.addEventListener('click', () => {
      const email = copyEmailBtn.getAttribute('data-email');
      if (email) copyText(email, 'Email copied to clipboard');
    });
  }

  /* ---------- Publications Filter Tabs ---------- */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const pubGroups = document.querySelectorAll('.pub-group');

  function applyPubFilter(filter) {
    filterBtns.forEach((btn) => {
      const isActive = btn.dataset.filter === filter;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    pubGroups.forEach((group) => {
      group.hidden = filter !== 'all' && group.dataset.group !== filter;
    });

    // Resize newly revealed canvases on next frame
    requestAnimationFrame(() => {
      window.dispatchEvent(new CustomEvent('vizresize'));
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyPubFilter(btn.dataset.filter || 'all');
    });
  });

  /* ---------- Abstract & BibTeX Toggles ---------- */
  document.querySelectorAll('.pub-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const drawer = targetId ? document.getElementById(targetId) : null;
      if (!drawer) return;

      const card = btn.closest('.pub-card');
      const isExpanded = btn.getAttribute('aria-expanded') === 'true';

      if (card) {
        card.querySelectorAll('.pub-toggle').forEach((otherBtn) => {
          if (otherBtn !== btn) {
            otherBtn.setAttribute('aria-expanded', 'false');
            const otherDrawer = document.getElementById(otherBtn.dataset.target || '');
            if (otherDrawer) otherDrawer.hidden = true;
          }
        });
      }

      btn.setAttribute('aria-expanded', String(!isExpanded));
      drawer.hidden = isExpanded;
    });
  });

  /* ---------- Copy BibTeX Buttons ---------- */
  document.querySelectorAll('.copy-bib-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-copy-target');
      const codeEl = targetId ? document.getElementById(targetId) : null;
      if (!codeEl) return;

      copyText(codeEl.textContent.trim(), 'BibTeX copied to clipboard');
      const prev = btn.textContent;
      btn.textContent = 'Copied ✓';
      setTimeout(() => {
        btn.textContent = prev;
      }, 1600);
    });
  });

  /* ---------- Smooth Jump & Spotlight to Publication ---------- */
  document.querySelectorAll('a.inline-jump').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || !href.startsWith('#pub-')) return;
      const target = document.querySelector(href);
      if (!target) return;

      e.preventDefault();
      applyPubFilter('all');
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.remove('spotlight');
      void target.offsetWidth;
      target.classList.add('spotlight');
      setTimeout(() => target.classList.remove('spotlight'), 1800);
    });
  });

  /* ---------- Scroll Effects: Header Border, Progress Bar, Scrollspy ---------- */
  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('readingProgress');
  const navLinks = document.querySelectorAll('.site-nav .nav-link');
  const sections = Array.from(document.querySelectorAll('main > section[id]'));

  function handleScroll() {
    const scrollY = window.scrollY;
    if (header) {
      header.classList.toggle('scrolled', scrollY > 12);
    }

    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      progressBar.style.width = `${pct}%`;
    }

    const triggerLine = scrollY + 140;
    let activeId = sections[0]?.id || 'about';
    for (const sec of sections) {
      if (sec.offsetTop <= triggerLine) {
        activeId = sec.id;
      }
    }
    if (window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24) {
      activeId = sections[sections.length - 1]?.id || activeId;
    }

    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
    });
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  /* ---------- Progressive Scroll Reveal (Deep-Link Safe) ---------- */
  const revealEls = Array.from(document.querySelectorAll('.reveal'));
  const hasHash = Boolean(window.location.hash && window.location.hash !== '#top');

  if (
    !hasHash &&
    'IntersectionObserver' in window &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('reveal-pending');
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }
    );

    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.95) {
        el.classList.add('reveal-pending');
        observer.observe(el);
      }
    });

    window.addEventListener('hashchange', () => {
      revealEls.forEach((el) => {
        el.classList.remove('reveal-pending');
        el.classList.add('is-visible');
      });
    });
  }

  /* ========================================================================
     Bespoke Scientific Paper Animations (Cohesive Archival Canvas Engine)
     ======================================================================== */

  function getVizPalette() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      return {
        bgTop: '#171B24',
        bgBottom: '#11141B',
        grid: 'rgba(237, 239, 243, 0.075)',
        axis: 'rgba(237, 239, 243, 0.14)',
        faint: 'rgba(237, 239, 243, 0.15)',
        ink: 'rgba(237, 239, 243, 0.72)',
        accent: 'rgba(130, 173, 239, 0.56)',
        accentSoft: 'rgba(130, 173, 239, 0.16)',
        accentStrong: 'rgba(130, 173, 239, 0.94)',
        crimson: 'rgba(240, 138, 142, 0.72)',
        crimsonSoft: 'rgba(240, 138, 142, 0.16)',
        crimsonStrong: 'rgba(240, 138, 142, 0.96)',
        teal: 'rgba(98, 201, 189, 0.66)',
        tealSoft: 'rgba(98, 201, 189, 0.16)',
        tealStrong: 'rgba(98, 201, 189, 0.94)',
        surface: '#161A22',
      };
    }
    return {
      bgTop: '#F8F6F1',
      bgBottom: '#ECE9E1',
      grid: 'rgba(22, 24, 29, 0.065)',
      axis: 'rgba(22, 24, 29, 0.14)',
      faint: 'rgba(22, 24, 29, 0.14)',
      ink: 'rgba(22, 24, 29, 0.68)',
      accent: 'rgba(31, 64, 104, 0.50)',
      accentSoft: 'rgba(31, 64, 104, 0.11)',
      accentStrong: 'rgba(31, 64, 104, 0.92)',
      crimson: 'rgba(155, 34, 38, 0.62)',
      crimsonSoft: 'rgba(155, 34, 38, 0.11)',
      crimsonStrong: 'rgba(155, 34, 38, 0.94)',
      teal: 'rgba(24, 99, 91, 0.56)',
      tealSoft: 'rgba(24, 99, 91, 0.11)',
      tealStrong: 'rgba(24, 99, 91, 0.92)',
      surface: '#FFFFFF',
    };
  }

  function fillBackdrop(ctx, w, h, p) {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, p.bgTop);
    grad.addColorStop(1, p.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function evalCubic(p0, p1, p2, p3, u) {
    const m = 1 - u;
    return m * m * m * p0 + 3 * m * m * u * p1 + 3 * m * u * u * p2 + u * u * u * p3;
  }

  /* ------------------------------------------------------------------------
     1. Unified Path-Space Diffusion RL (NeurIPS 2026)
        Noisy Itô rollouts vs. variance-reduced KDE value-gradient paths
     ------------------------------------------------------------------------ */
  function createPathSpaceViz() {
    const noisyPaths = Array.from({ length: 6 }, (_, i) => ({
      y0: 0.24 + (i / 5) * 0.44,
      y1: 0.22 + ((i * 37) % 10) * 0.055,
      freq: 2.8 + (i % 3) * 0.85,
      amp: 0.045 + (i % 2) * 0.02,
      phase: i * 1.15,
    }));

    const guidedPaths = Array.from({ length: 8 }, (_, i) => ({
      y0: 0.2 + (i / 7) * 0.5,
      y1: 0.23 + ((i - 3.5) / 7) * 0.16,
      phase: (i * 0.13) % 1,
      speed: 0.0028 + (i % 3) * 0.0005,
      accent: i % 3 === 0,
    }));

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = time * 0.001;
      const xStart = w * 0.13;
      const xEnd = w * 0.86;
      const rx = xEnd;
      const ry = h * 0.27 + (pointer.active ? (pointer.y - 0.5) * 8 : 0);

      // Subtle vertical time guide grid
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      [0.13, 0.37, 0.62, 0.86].forEach((xf) => {
        ctx.beginPath();
        ctx.moveTo(w * xf, h * 0.1);
        ctx.lineTo(w * xf, h * 0.78);
        ctx.stroke();
      });

      // High-reward peak glow (upper right)
      const peak = ctx.createRadialGradient(rx, ry, 2, rx, ry, w * 0.22);
      peak.addColorStop(0, p.crimsonSoft);
      peak.addColorStop(0.55, p.accentSoft);
      peak.addColorStop(1, 'transparent');
      ctx.fillStyle = peak;
      ctx.beginPath();
      ctx.arc(rx, ry, w * 0.22, 0, Math.PI * 2);
      ctx.fill();

      // Concentric reward contour rings around peak
      [10, 20, 31].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(rx, ry, r, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 0 ? p.crimson : p.grid;
        ctx.lineWidth = idx === 0 ? 1.1 : 0.9;
        ctx.stroke();
      });

      // Gaussian prior vertical bell contour on left
      ctx.beginPath();
      for (let i = 0; i <= 26; i++) {
        const u = i / 26;
        const y = h * (0.14 + u * 0.62);
        const z = (u - 0.5) * 3.1;
        const bump = Math.exp(-0.5 * z * z) * 11;
        const x = xStart - bump;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // 1. Faint noisy Itô stochastic paths (higher variance)
      noisyPaths.forEach((np) => {
        ctx.beginPath();
        const steps = 28;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = xStart + (xEnd - xStart) * u;
          const base = h * (np.y0 + (np.y1 - np.y0) * u);
          const jitter =
            Math.sin(u * Math.PI * np.freq + t * 0.75 + np.phase) *
            Math.sin(u * Math.PI) *
            h *
            np.amp;
          const y = base + jitter;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = p.faint;
        ctx.lineWidth = 0.85;
        ctx.setLineDash([2, 2.5]);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // 2. Smooth variance-reduced KDE value-gradient paths converging to high reward
      guidedPaths.forEach((gp) => {
        const y0 = h * gp.y0;
        const y3 = ry + (gp.y1 - 0.23) * h * 0.65;
        const c1x = xStart + (xEnd - xStart) * 0.36;
        const c1y = y0 + (y3 - y0) * 0.22;
        const c2x = xStart + (xEnd - xStart) * 0.68;
        const c2y = y3 + (y0 - y3) * 0.1;

        ctx.beginPath();
        ctx.moveTo(xStart, y0);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, xEnd, y3);
        ctx.strokeStyle = gp.accent ? p.crimson : p.accent;
        ctx.lineWidth = gp.accent ? 1.2 : 0.95;
        ctx.globalAlpha = 0.42;
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (!reduced) {
          gp.phase = (gp.phase + gp.speed) % 1;
        }
        const uHead = gp.phase;
        const uTail = Math.max(0, uHead - 0.22);

        ctx.beginPath();
        const segs = 12;
        for (let s = 0; s <= segs; s++) {
          const u = uTail + ((uHead - uTail) * s) / segs;
          const px = evalCubic(xStart, c1x, c2x, xEnd, u);
          const py = evalCubic(y0, c1y, c2y, y3, u);
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = gp.accent ? p.crimsonStrong : p.accentStrong;
        ctx.lineWidth = gp.accent ? 1.85 : 1.45;
        ctx.lineCap = 'round';
        ctx.stroke();

        const hx = evalCubic(xStart, c1x, c2x, xEnd, uHead);
        const hy = evalCubic(y0, c1y, c2y, y3, uHead);
        ctx.beginPath();
        ctx.arc(hx, hy, gp.accent ? 2.3 : 1.85, 0, Math.PI * 2);
        ctx.fillStyle = gp.accent ? p.crimsonStrong : p.accentStrong;
        ctx.fill();
      });

      // Peak anchor dot
      ctx.beginPath();
      ctx.arc(rx, ry, 3, 0, Math.PI * 2);
      ctx.fillStyle = p.crimsonStrong;
      ctx.fill();
    };
  }

  /* ------------------------------------------------------------------------
     2. Quotient-Space Diffusion Model (ICLR 2026 Oral)
        Concentric SO(2) equivalence orbits + orthogonal radial geodesics
     ------------------------------------------------------------------------ */
  function createQuotientViz() {
    const RAY_COUNT = 14;
    const rays = Array.from({ length: RAY_COUNT }, (_, i) => ({
      angle: (i / RAY_COUNT) * Math.PI * 2 + 0.16,
      phase: (i * 0.29) % 1,
      speed: 0.0021 + (i % 4) * 0.00042,
      accent: i % 4 === 0,
      swirlDir: i % 2 === 0 ? 1 : -1,
      swirlAmp: 0.28 + (i % 3) * 0.09,
    }));

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const tSec = time * 0.001;
      const offsetX = pointer.active ? (pointer.x - 0.5) * 7 : 0;
      const offsetY = pointer.active ? (pointer.y - 0.5) * 7 : 0;
      const cx = w * 0.5 + offsetX;
      const cy = h * 0.43 + offsetY;
      const maxR = Math.min(w, h * 0.84) * 0.46;
      const targetR = maxR * 0.36;

      // Crosshair axes
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - maxR * 1.2, cy);
      ctx.lineTo(cx + maxR * 1.2, cy);
      ctx.moveTo(cx, cy - maxR * 1.1);
      ctx.lineTo(cx, cy + maxR * 1.1);
      ctx.stroke();

      // Target invariant ring glow
      const halo = ctx.createRadialGradient(cx, cy, targetR * 0.4, cx, cy, targetR * 1.75);
      halo.addColorStop(0, 'transparent');
      halo.addColorStop(0.5, p.accentSoft);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, targetR * 1.75, 0, Math.PI * 2);
      ctx.fill();

      // Concentric SO(2) equivalence orbits
      [0.22, 0.36, 0.56, 0.78, 0.98].forEach((frac, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1 ? p.accent : p.grid;
        ctx.lineWidth = idx === 1 ? 1.35 : 0.95;
        ctx.setLineDash(idx === 1 ? [] : [2, 3.5]);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      rays.forEach((ray) => {
        const outerR = maxR * 0.98;
        const innerR = targetR;

        // Faint angular-drifting equivariant path
        ctx.beginPath();
        for (let s = 0; s <= 24; s++) {
          const u = s / 24;
          const r = outerR + (innerR - outerR) * u;
          const wobble =
            Math.sin(u * Math.PI * 2.1 + tSec * 0.45 + ray.angle) *
            ray.swirlAmp *
            (1 - u * 0.6) *
            ray.swirlDir;
          const a = ray.angle + wobble * 0.58;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = p.faint;
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Radial quotient geodesic
        const sx = cx + Math.cos(ray.angle) * outerR;
        const sy = cy + Math.sin(ray.angle) * outerR;
        const ex = cx + Math.cos(ray.angle) * innerR;
        const ey = cy + Math.sin(ray.angle) * innerR;

        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = ray.accent ? p.crimson : p.accent;
        ctx.lineWidth = ray.accent ? 1.2 : 0.95;
        ctx.globalAlpha = 0.42;
        ctx.stroke();
        ctx.globalAlpha = 1;

        if (!reduced) {
          ray.phase = (ray.phase + ray.speed) % 1;
        }
        const easeU = 1 - Math.pow(1 - ray.phase, 2.2);
        const headR = outerR + (innerR - outerR) * easeU;
        const tailR = outerR + (innerR - outerR) * Math.max(0, easeU - 0.25);

        const hx = cx + Math.cos(ray.angle) * headR;
        const hy = cy + Math.sin(ray.angle) * headR;
        const tx = cx + Math.cos(ray.angle) * tailR;
        const ty = cy + Math.sin(ray.angle) * tailR;

        const segGrad = ctx.createLinearGradient(tx, ty, hx, hy);
        segGrad.addColorStop(0, 'transparent');
        segGrad.addColorStop(1, ray.accent ? p.crimsonStrong : p.accentStrong);

        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.strokeStyle = segGrad;
        ctx.lineWidth = ray.accent ? 1.9 : 1.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(hx, hy, ray.accent ? 2.2 : 1.8, 0, Math.PI * 2);
        ctx.fillStyle = ray.accent ? p.crimsonStrong : p.accentStrong;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = p.accentStrong;
      ctx.fill();
    };
  }

  /* ------------------------------------------------------------------------
     3. Diagnosing & Improving Diffusion Models by Optimal Loss (ICLR 2026)
        Optimal irreducible floor J_t* vs. actual loss J_t(theta) & gap sweep
     ------------------------------------------------------------------------ */
  function createOptLossViz() {
    function optCurve(u) {
      // Sigmoid-like conditional variance curve increasing from 0 to data variance
      const s = 1 / (1 + Math.exp(-7.2 * (u - 0.46)));
      return 0.06 + 0.56 * s;
    }

    function gapCurve(u, breath) {
      // Mid-t underfitting bump that contracts with schedule improvement
      const bell = Math.exp(-Math.pow((u - 0.48) / 0.24, 2));
      return (0.04 + 0.24 * bell) * (0.68 + 0.32 * breath);
    }

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = time * 0.001;
      const padL = w * 0.12;
      const padR = w * 0.9;
      const yBottom = h * 0.74;
      const yTop = h * 0.14;
      const plotW = padR - padL;
      const plotH = yBottom - yTop;

      const breath = reduced ? 0.55 : 0.5 + 0.5 * Math.cos(t * 1.15);
      const scanU = pointer.active
        ? Math.min(0.96, Math.max(0.04, (pointer.x - 0.12) / 0.78))
        : reduced
          ? 0.48
          : 0.08 + 0.84 * (0.5 - 0.5 * Math.cos(t * 0.72));

      // Subtle coordinate grid + axes
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        const gy = yBottom - (plotH * i) / 3.5;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(padR, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = p.axis;
      ctx.beginPath();
      ctx.moveTo(padL, yTop);
      ctx.lineTo(padL, yBottom);
      ctx.lineTo(padR, yBottom);
      ctx.stroke();

      const steps = 44;
      const optPts = [];
      const modPts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = padL + u * plotW;
        const ov = optCurve(u);
        const mv = Math.min(0.96, ov + gapCurve(u, breath));
        optPts.push({ x, y: yBottom - ov * plotH });
        modPts.push({ x, y: yBottom - mv * plotH });
      }

      // Shaded irreducible optimal floor area below J_t*
      ctx.beginPath();
      ctx.moveTo(padL, yBottom);
      optPts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
      ctx.lineTo(padR, yBottom);
      ctx.closePath();
      ctx.fillStyle = p.accentSoft;
      ctx.fill();

      // Shaded reducible optimization gap between J_t(theta) and J_t*
      ctx.beginPath();
      modPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      for (let i = optPts.length - 1; i >= 0; i--) {
        ctx.lineTo(optPts[i].x, optPts[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = p.crimsonSoft;
      ctx.fill();

      // Vertical gap tick lines showing per-timestep weight schedule
      for (let i = 3; i < steps; i += 4) {
        ctx.beginPath();
        ctx.moveTo(optPts[i].x, optPts[i].y);
        ctx.lineTo(modPts[i].x, modPts[i].y);
        ctx.strokeStyle = p.crimson;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Optimal loss curve J_t* (solid Oxford indigo)
      ctx.beginPath();
      optPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.strokeStyle = p.accentStrong;
      ctx.lineWidth = 1.75;
      ctx.stroke();

      // Actual model loss curve J_t(theta) (crimson)
      ctx.beginPath();
      modPts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.strokeStyle = p.crimsonStrong;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Scanning diagnostic probe at timestep scanU
      const sx = padL + scanU * plotW;
      const optY = yBottom - optCurve(scanU) * plotH;
      const modY = yBottom - Math.min(0.96, optCurve(scanU) + gapCurve(scanU, breath)) * plotH;

      ctx.beginPath();
      ctx.moveTo(sx, yBottom);
      ctx.lineTo(sx, yTop);
      ctx.strokeStyle = p.faint;
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Highlighted gap segment at probe
      ctx.beginPath();
      ctx.moveTo(sx, optY);
      ctx.lineTo(sx, modY);
      ctx.strokeStyle = p.crimsonStrong;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(sx, optY, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = p.accentStrong;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(sx, modY, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = p.crimsonStrong;
      ctx.fill();
    };
  }

  /* ------------------------------------------------------------------------
     4. Geometric Diffusion Bridge (NeurIPS 2024)
        Chain of Doob h-transform equivariant bridges connecting 3D states
     ------------------------------------------------------------------------ */
  function createBridgeViz() {
    // 5 atoms morphing from open initial state -> intermediate -> compact target state
    const atoms = [
      { y0: 0.22, ym: 0.28, y1: 0.32, bow: -0.075, phase: 0.0, accent: true },
      { y0: 0.35, ym: 0.38, y1: 0.42, bow: -0.04, phase: 0.22, accent: false },
      { y0: 0.46, ym: 0.44, y1: 0.44, bow: 0.025, phase: 0.45, accent: false },
      { y0: 0.58, ym: 0.51, y1: 0.49, bow: 0.055, phase: 0.68, accent: false },
      { y0: 0.69, ym: 0.60, y1: 0.56, bow: 0.08, phase: 0.84, accent: true },
    ];

    function bridgeY(a, u, h, t) {
      // Piecewise two-bridge chain anchored at u = 0, 0.5, 1.0
      if (u <= 0.5) {
        const s = u * 2;
        const base = a.y0 + (a.ym - a.y0) * s;
        const envelope = Math.sin(s * Math.PI);
        const drift = Math.sin(s * Math.PI + t * 0.9 + a.phase * 6) * 0.028 * envelope;
        return (base + a.bow * envelope + drift) * h;
      }
      const s = (u - 0.5) * 2;
      const base = a.ym + (a.y1 - a.ym) * s;
      const envelope = Math.sin(s * Math.PI);
      const drift = Math.sin(s * Math.PI - t * 0.9 + a.phase * 6) * 0.024 * envelope;
      return (base - a.bow * 0.72 * envelope + drift) * h;
    }

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = time * 0.001;
      const x0 = w * 0.16;
      const xm = w * 0.5;
      const x1 = w * 0.84;

      // Anchor guide verticals (initial state, trajectory waypoint, target state)
      [x0, xm, x1].forEach((ax, idx) => {
        ctx.beginPath();
        ctx.moveTo(ax, h * 0.13);
        ctx.lineTo(ax, h * 0.76);
        ctx.strokeStyle = idx === 1 ? p.grid : p.axis;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Draw faint stochastic bridge variance envelopes (pinched to 0 at anchors!)
      ctx.beginPath();
      const envSteps = 40;
      for (let i = 0; i <= envSteps; i++) {
        const u = i / envSteps;
        const x = x0 + (x1 - x0) * u;
        const y = bridgeY(atoms[0], u, h, t) - 5 * Math.abs(Math.sin(u * Math.PI * 2));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let i = envSteps; i >= 0; i--) {
        const u = i / envSteps;
        const x = x0 + (x1 - x0) * u;
        const y = bridgeY(atoms[4], u, h, t) + 5 * Math.abs(Math.sin(u * Math.PI * 2));
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = p.accentSoft;
      ctx.fill();

      // Draw individual atom bridge trajectories & moving particles
      const uPulse = reduced ? 0.56 : (t * 0.24) % 1;
      const movingPts = [];

      atoms.forEach((a) => {
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const u = s / 40;
          const x = x0 + (x1 - x0) * u;
          const y = bridgeY(a, u, h, t);
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = a.accent ? p.crimson : p.accent;
        ctx.lineWidth = a.accent ? 1.25 : 0.95;
        ctx.globalAlpha = 0.52;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Moving geometric state particle
        const mx = x0 + (x1 - x0) * uPulse;
        const my = bridgeY(a, uPulse, h, t);
        movingPts.push({ x: mx, y: my, accent: a.accent });
      });

      // Connect geometric constellations at start, midpoint, target, and moving slice
      const slices = [
        { x: x0, pts: atoms.map((a) => ({ x: x0, y: a.y0 * h })), stroke: p.axis, r: 2.0 },
        { x: xm, pts: atoms.map((a) => ({ x: xm, y: a.ym * h })), stroke: p.faint, r: 1.7 },
        { x: x1, pts: atoms.map((a) => ({ x: x1, y: a.y1 * h })), stroke: p.accentStrong, r: 2.1 },
      ];

      slices.forEach((sl, sIdx) => {
        ctx.beginPath();
        sl.pts.forEach((pt, idx) => {
          const jx = pt.x + (idx % 2 === 0 ? -5 : 5);
          if (idx === 0) ctx.moveTo(jx, pt.y);
          else ctx.lineTo(jx, pt.y);
        });
        ctx.strokeStyle = sl.stroke;
        ctx.lineWidth = 1;
        ctx.stroke();

        sl.pts.forEach((pt, idx) => {
          const jx = pt.x + (idx % 2 === 0 ? -5 : 5);
          ctx.beginPath();
          ctx.arc(jx, pt.y, sl.r, 0, Math.PI * 2);
          ctx.fillStyle = sIdx === 2 ? p.accentStrong : p.ink;
          ctx.fill();
        });
      });

      // Moving morphed constellation along bridge
      ctx.beginPath();
      movingPts.forEach((pt, idx) => {
        const jx = pt.x + (idx % 2 === 0 ? -4 : 4);
        if (idx === 0) ctx.moveTo(jx, pt.y);
        else ctx.lineTo(jx, pt.y);
      });
      ctx.strokeStyle = p.crimsonStrong;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      movingPts.forEach((pt, idx) => {
        const jx = pt.x + (idx % 2 === 0 ? -4 : 4);
        ctx.beginPath();
        ctx.arc(jx, pt.y, pt.accent ? 2.5 : 2.0, 0, Math.PI * 2);
        ctx.fillStyle = pt.accent ? p.crimsonStrong : p.accentStrong;
        ctx.fill();
      });
    };
  }

  /* ------------------------------------------------------------------------
     5. Transformer-M (ICLR 2023)
        Dual 2D Graph Channel + 3D Geometric Channel -> Shared Transformer Hub
     ------------------------------------------------------------------------ */
  function createTransformerMViz() {
    // 2D aromatic hex ring + side node
    const hex2D = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
      return { x: Math.cos(a), y: Math.sin(a) };
    });

    // 3D molecular conformation nodes
    const nodes3D = [
      { x: 0.9, y: -0.35, z: 0.45 },
      { x: -0.75, y: -0.55, z: 0.55 },
      { x: 0.15, y: 0.85, z: 0.35 },
      { x: -0.65, y: 0.45, z: -0.7 },
      { x: 0.65, y: 0.3, z: -0.65 },
      { x: 0.0, y: -0.1, z: 0.05 },
    ];
    const edges3D = [
      [5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [0, 4], [1, 3],
    ];

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = reduced ? 0.6 : time * 0.001;
      const cy = h * 0.43;
      const lx = w * 0.21;
      const cx = w * 0.5;
      const rx = w * 0.79;
      const scale = Math.min(w, h) * 0.14;

      // Cycle channel activation: 2D -> 3D -> 2D+3D jointly
      const cycle = (t * 0.35) % 3;
      const active2D = cycle < 1.2 || cycle > 1.9 ? 1 : 0.32;
      const active3D = cycle > 0.85 ? 1 : 0.32;

      // Dual channel connecting paths to central Transformer hub
      [-12, 0, 12].forEach((dy, idx) => {
        // Left (2D) channel -> Center
        ctx.beginPath();
        ctx.moveTo(lx + scale * 1.1, cy + dy * 0.9);
        ctx.quadraticCurveTo((lx + cx) * 0.5, cy + dy * 1.5, cx - 15, cy + dy * 0.45);
        ctx.strokeStyle = p.accent;
        ctx.globalAlpha = 0.25 + 0.55 * active2D;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Right (3D) channel -> Center
        ctx.beginPath();
        ctx.moveTo(rx - scale * 1.1, cy + dy * 0.9);
        ctx.quadraticCurveTo((rx + cx) * 0.5, cy + dy * 1.5, cx + 15, cy + dy * 0.45);
        ctx.strokeStyle = p.crimson;
        ctx.globalAlpha = 0.25 + 0.55 * active3D;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Moving signal pulses along active channels
        const u = (t * 0.55 + idx * 0.33) % 1;
        if (active2D > 0.5) {
          const px = (1 - u) * (1 - u) * (lx + scale * 1.1) + 2 * (1 - u) * u * ((lx + cx) * 0.5) + u * u * (cx - 15);
          const py = (1 - u) * (1 - u) * (cy + dy * 0.9) + 2 * (1 - u) * u * (cy + dy * 1.5) + u * u * (cy + dy * 0.45);
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = p.accentStrong;
          ctx.globalAlpha = 0.9;
          ctx.fill();
        }
        if (active3D > 0.5) {
          const px = (1 - u) * (1 - u) * (rx - scale * 1.1) + 2 * (1 - u) * u * ((rx + cx) * 0.5) + u * u * (cx + 15);
          const py = (1 - u) * (1 - u) * (cy + dy * 0.9) + 2 * (1 - u) * u * (cy + dy * 1.5) + u * u * (cy + dy * 0.45);
          ctx.beginPath();
          ctx.arc(px, py, 2.0, 0, Math.PI * 2);
          ctx.fillStyle = p.crimsonStrong;
          ctx.globalAlpha = 0.9;
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      // Left: 2D Molecular Graph
      ctx.save();
      ctx.globalAlpha = 0.42 + 0.58 * active2D;
      ctx.beginPath();
      hex2D.forEach((pt, idx) => {
        const x = lx + pt.x * scale;
        const y = cy + pt.y * scale;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.strokeStyle = p.accentStrong;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Inner aromatic ring
      ctx.beginPath();
      ctx.arc(lx, cy, scale * 0.54, 0, Math.PI * 2);
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([2, 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      hex2D.forEach((pt) => {
        ctx.beginPath();
        ctx.arc(lx + pt.x * scale, cy + pt.y * scale, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = p.accentStrong;
        ctx.fill();
      });
      ctx.restore();

      // Right: Rotating 3D Geometric Conformation + Gaussian kernel sphere
      ctx.save();
      ctx.globalAlpha = 0.42 + 0.58 * active3D;
      const rotY = t * 0.72 + (pointer.active ? (pointer.x - 0.5) * 1.4 : 0);
      const rotX = 0.35 + (pointer.active ? (pointer.y - 0.5) * 0.8 : 0);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Faint 3D sphere outline
      ctx.beginPath();
      ctx.arc(rx, cy, scale * 1.18, 0, Math.PI * 2);
      ctx.strokeStyle = p.grid;
      ctx.lineWidth = 0.9;
      ctx.setLineDash([2, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      const proj = nodes3D.map((n) => {
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const y2 = n.y * cosX - z1 * sinX;
        const z2 = n.y * sinX + z1 * cosX;
        const persp = 1 / (2.6 - z2 * 0.7);
        return {
          x: rx + x1 * scale * 2.2 * persp,
          y: cy + y2 * scale * 2.2 * persp,
          z: z2,
        };
      });

      edges3D.forEach(([i, j]) => {
        ctx.beginPath();
        ctx.moveTo(proj[i].x, proj[i].y);
        ctx.lineTo(proj[j].x, proj[j].y);
        ctx.strokeStyle = p.crimson;
        ctx.lineWidth = 1.15;
        ctx.stroke();
      });

      proj
        .slice()
        .sort((a, b) => a.z - b.z)
        .forEach((pt) => {
          const r = 2.0 + (pt.z + 1) * 1.1;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          ctx.fillStyle = pt.z > 0 ? p.crimsonStrong : p.tealStrong;
          ctx.fill();
        });
      ctx.restore();

      // Center: Shared Transformer Attention Hub
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(cx - 15, cy - 17, 30, 34, 7);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Attention matrix dots inside hub
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.1 + r * 0.9 + c * 1.3));
          ctx.beginPath();
          ctx.arc(cx - 6.5 + c * 6.5, cy - 7 + r * 7, 1.7, 0, Math.PI * 2);
          ctx.fillStyle = r === c ? p.crimsonStrong : p.accentStrong;
          ctx.globalAlpha = pulse;
          ctx.fill();
        }
      }
      ctx.restore();
    };
  }

  /* ------------------------------------------------------------------------
     6. Qwen-Image-2.0-RL (arXiv:2606.27608)
        Dual-task GRPO RLHF (T2I + Edit) converging via On-Policy Distillation
     ------------------------------------------------------------------------ */
  function createQwenRLViz() {
    const streams = [
      { yStart: 0.25, colorKey: 'accent', strongKey: 'accentStrong', phase: 0.0 },
      { yStart: 0.33, colorKey: 'accent', strongKey: 'accentStrong', phase: 0.34 },
      { yStart: 0.56, colorKey: 'teal', strongKey: 'tealStrong', phase: 0.18 },
      { yStart: 0.64, colorKey: 'teal', strongKey: 'tealStrong', phase: 0.52 },
    ];

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = reduced ? 0.5 : time * 0.001;
      const x0 = w * 0.11;
      const xMerge = w * 0.58;
      const xOut = w * 0.89;
      const yMid = h * 0.44;

      // Subtle vertical stage dividers (RL Teachers -> OPD Merge -> Unified Policy)
      [xMerge].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, h * 0.12);
        ctx.lineTo(sx, h * 0.76);
        ctx.strokeStyle = p.grid;
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 3]);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Reward model halos around T2I (top-left) and Edit (bottom-left)
      const rT2I = { x: w * 0.28, y: h * 0.28 };
      const rEdit = { x: w * 0.28, y: h * 0.60 };
      [
        { pt: rT2I, fill: p.accentSoft, ring: p.accent },
        { pt: rEdit, fill: p.tealSoft, ring: p.teal },
      ].forEach(({ pt, fill, ring }, idx) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 17, 0, Math.PI * 2);
        ctx.strokeStyle = ring;
        ctx.lineWidth = 0.9;
        ctx.setLineDash([2, 2.5]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Orbiting pointwise reward scorer nodes
        for (let k = 0; k < 3; k++) {
          const a = t * 0.95 * (idx === 0 ? 1 : -1) + (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.arc(pt.x + Math.cos(a) * 17, pt.y + Math.sin(a) * 17, 1.8, 0, Math.PI * 2);
          ctx.fillStyle = idx === 0 ? p.accentStrong : p.tealStrong;
          ctx.fill();
        }
      });

      // Converging teacher trajectories -> OPD merge node
      streams.forEach((st) => {
        const y0 = h * st.yStart;
        const c1x = x0 + (xMerge - x0) * 0.45;
        const c1y = y0;
        const c2x = x0 + (xMerge - x0) * 0.78;
        const c2y = yMid + (y0 - yMid) * 0.18;

        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, xMerge, yMid);
        ctx.strokeStyle = p[st.colorKey];
        ctx.lineWidth = 1.15;
        ctx.globalAlpha = 0.55;
        ctx.stroke();
        ctx.globalAlpha = 1;

        const u = (t * 0.34 + st.phase) % 1;
        const px = evalCubic(x0, c1x, c2x, xMerge, u);
        const py = evalCubic(y0, c1y, c2y, yMid, u);
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = p[st.strongKey];
        ctx.fill();
      });

      // OPD Merge Hub
      const mergeGlow = ctx.createRadialGradient(xMerge, yMid, 2, xMerge, yMid, 20);
      mergeGlow.addColorStop(0, p.crimsonSoft);
      mergeGlow.addColorStop(1, 'transparent');
      ctx.fillStyle = mergeGlow;
      ctx.beginPath();
      ctx.arc(xMerge, yMid, 20, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(xMerge, yMid, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = p.surface;
      ctx.fill();
      ctx.strokeStyle = p.crimsonStrong;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Unified Student Rising Elo / Quality Curve (right side)
      ctx.beginPath();
      const outSteps = 24;
      for (let i = 0; i <= outSteps; i++) {
        const u = i / outSteps;
        const x = xMerge + (xOut - xMerge) * u;
        const rise = Math.pow(u, 0.85) * h * 0.22;
        const y = yMid - rise + Math.sin(u * Math.PI * 2 + t * 2) * 1.4;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = p.crimsonStrong;
      ctx.lineWidth = 1.9;
      ctx.stroke();

      // Moving unified student pulse
      const uOut = (t * 0.42) % 1;
      const ux = xMerge + (xOut - xMerge) * uOut;
      const uy = yMid - Math.pow(uOut, 0.85) * h * 0.22;
      ctx.beginPath();
      ctx.arc(ux, uy, 2.7, 0, Math.PI * 2);
      ctx.fillStyle = p.crimsonStrong;
      ctx.fill();
    };
  }

  /* ------------------------------------------------------------------------
     7. Qwen-Image-2.0 (arXiv:2605.10730)
        Multimodal Diffusion Transformer: 1K-token text stream -> 2D latent grid
     ------------------------------------------------------------------------ */
  function createQwen2Viz() {
    const tokenLens = [0.85, 0.62, 0.94, 0.74, 0.55, 0.88];
    const cols = 4;
    const rows = 4;
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          r,
          c,
          jitterX: ((r * 17 + c * 31) % 11) / 11 - 0.5,
          jitterY: ((r * 23 + c * 13) % 11) / 11 - 0.5,
          phase: (r * 0.22 + c * 0.18) % 1,
        });
      }
    }

    return function draw(ctx, w, h, time, p, pointer, reduced) {
      fillBackdrop(ctx, w, h, p);
      const t = reduced ? 0.85 : time * 0.001;

      const textX = w * 0.1;
      const textMaxW = w * 0.24;
      const textTop = h * 0.18;
      const textGap = h * 0.095;

      const gridX = w * 0.52;
      const gridY = h * 0.15;
      const gridW = w * 0.37;
      const gridH = h * 0.58;
      const cellW = gridW / cols;
      const cellH = gridH / rows;

      // Denoising progress wave cycling smoothly from noisy -> coherent
      const denoise = reduced ? 0.82 : 0.5 - 0.5 * Math.cos(t * 0.88);

      // Left: Qwen3-VL 1K-token text condition stream
      tokenLens.forEach((len, idx) => {
        const y = textTop + idx * textGap;
        const lw = textMaxW * len;
        const glow = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + idx * 0.7));

        ctx.beginPath();
        ctx.roundRect(textX, y - 2.4, lw, 4.8, 2.4);
        ctx.fillStyle = idx % 3 === 0 ? p.accent : p.faint;
        ctx.globalAlpha = idx % 3 === 0 ? 0.45 + 0.45 * glow : 0.85;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Cross-attention bridge curves from text stream to MMDiT latent grid
        if (idx % 2 === 0) {
          const targetRow = Math.min(rows - 1, Math.floor((idx / tokenLens.length) * rows));
          const ty = gridY + (targetRow + 0.5) * cellH;
          ctx.beginPath();
          ctx.moveTo(textX + lw + 4, y);
          ctx.bezierCurveTo(w * 0.42, y, w * 0.44, ty, gridX - 4, ty);
          ctx.strokeStyle = p.accent;
          ctx.globalAlpha = 0.26 + 0.3 * denoise;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = 1;

          const u = (t * 0.45 + idx * 0.27) % 1;
          const px = evalCubic(textX + lw + 4, w * 0.42, w * 0.44, gridX - 4, u);
          const py = evalCubic(y, y, ty, ty, u);
          ctx.beginPath();
          ctx.arc(px, py, 1.75, 0, Math.PI * 2);
          ctx.fillStyle = idx === 2 ? p.crimsonStrong : p.accentStrong;
          ctx.fill();
        }
      });

      // Right: 4x4 Latent Patch Grid denoising into coherent concentric visual field
      ctx.beginPath();
      ctx.roundRect(gridX - 3, gridY - 3, gridW + 6, gridH + 6, 7);
      ctx.fillStyle = p.surface;
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = p.axis;
      ctx.lineWidth = 1;
      ctx.stroke();

      const gcx = gridX + gridW * 0.5;
      const gcy = gridY + gridH * 0.5;

      cells.forEach((cell) => {
        const cx = gridX + (cell.c + 0.5) * cellW;
        const cy = gridY + (cell.r + 0.5) * cellH;
        const dist = Math.hypot(cx - gcx, cy - gcy) / (gridW * 0.65);

        // Tile background subtly tints with coherent radial structure as denoise -> 1
        const coherentAlpha = denoise * Math.max(0.08, 1 - dist * 0.85);
        ctx.fillStyle = dist < 0.42 ? p.crimsonSoft : p.accentSoft;
        ctx.globalAlpha = 0.35 + 0.65 * coherentAlpha;
        ctx.beginPath();
        ctx.roundRect(gridX + cell.c * cellW + 1.5, gridY + cell.r * cellH + 1.5, cellW - 3, cellH - 3, 3);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Particle inside each patch settling from noisy jitter to clean aligned lattice
        const noiseAmt = (1 - denoise) * 7;
        const px = cx + cell.jitterX * noiseAmt * Math.cos(t * 2.2 + cell.phase * 6);
        const py = cy + cell.jitterY * noiseAmt * Math.sin(t * 2.2 + cell.phase * 6);

        ctx.beginPath();
        ctx.arc(px, py, 1.3 + denoise * 1.1, 0, Math.PI * 2);
        ctx.fillStyle = dist < 0.42 ? p.crimsonStrong : p.accentStrong;
        ctx.globalAlpha = 0.45 + 0.5 * denoise;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // Emerging crisp harmonic contour circle as denoising completes
      if (denoise > 0.15) {
        ctx.beginPath();
        ctx.arc(gcx, gcy, Math.min(gridW, gridH) * 0.33, 0, Math.PI * 2);
        ctx.strokeStyle = p.crimson;
        ctx.globalAlpha = (denoise - 0.15) * 0.85;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };
  }

  /* ---------- Mount & Orchestrate All Paper Canvases ---------- */
  const factories = {
    pathspace: createPathSpaceViz,
    quotient: createQuotientViz,
    optloss: createOptLossViz,
    bridge: createBridgeViz,
    transformerm: createTransformerMViz,
    qwenrl: createQwenRLViz,
    qwen2: createQwen2Viz,
  };

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const instances = [];

  document.querySelectorAll('canvas.pub-canvas[data-viz]').forEach((canvas) => {
    const type = canvas.getAttribute('data-viz');
    const createFn = type ? factories[type] : null;
    if (!createFn || !canvas.getContext) return;

    const ctx = canvas.getContext('2d');
    const drawFn = createFn();
    const pointer = { x: 0.5, y: 0.5, active: false };
    const inst = {
      canvas,
      ctx,
      drawFn,
      pointer,
      w: 0,
      h: 0,
      visible: true,
    };

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      inst.w = rect.width;
      inst.h = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    inst.resize = resize;
    resize();

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (e.clientX - rect.left) / rect.width;
      pointer.y = (e.clientY - rect.top) / rect.height;
      pointer.active = true;
    });

    canvas.addEventListener('mouseleave', () => {
      pointer.active = false;
    });

    instances.push(inst);
  });

  if (instances.length > 0) {
    if ('IntersectionObserver' in window) {
      const vizObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const match = instances.find((i) => i.canvas === entry.target);
            if (match) match.visible = entry.isIntersecting;
          });
        },
        { rootMargin: '120px 0px 120px 0px' }
      );
      instances.forEach((inst) => vizObserver.observe(inst.canvas));
    }

    function resizeAll() {
      const p = getVizPalette();
      instances.forEach((inst) => {
        inst.resize();
        if (inst.w && inst.h) {
          inst.drawFn(inst.ctx, inst.w, inst.h, performance.now(), p, inst.pointer, prefersReduced);
        }
      });
    }

    window.addEventListener('resize', resizeAll);
    window.addEventListener('vizresize', resizeAll);
    window.addEventListener('themechange', () => {
      const p = getVizPalette();
      instances.forEach((inst) => {
        if (inst.w && inst.h) {
          inst.drawFn(inst.ctx, inst.w, inst.h, performance.now(), p, inst.pointer, prefersReduced);
        }
      });
    });

    if (prefersReduced) {
      resizeAll();
    } else {
      function tick(now) {
        const p = getVizPalette();
        for (const inst of instances) {
          if (inst.visible && inst.w && inst.h) {
            inst.drawFn(inst.ctx, inst.w, inst.h, now, p, inst.pointer, false);
          }
        }
        requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }
})();
