/* ============================================================
   GREEN FUTURE — SCRIPT.JS
   Three.js 3D Tree | Chart.js Charts | Animations | Particles
   ============================================================ */

'use strict';

/* ===================== UTILS ===================== */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ===================== PAGE NAVIGATION WITH TRANSITIONS ===================== */
let currentPage = 'page1';
let isTransitioning = false;

function navigateTo(targetId) {
  if (isTransitioning || targetId === currentPage) return;
  isTransitioning = true;

  const currentEl = document.getElementById(currentPage);
  const targetEl = document.getElementById(targetId);
  if (!currentEl || !targetEl) { isTransitioning = false; return; }

  // 1. Fade out current page
  currentEl.classList.add('exit');

  setTimeout(() => {
    // 2. Hide current, show target
    currentEl.classList.remove('active', 'visible', 'exit');
    currentEl.style.display = 'none';

    targetEl.style.display = 'block';
    targetEl.classList.add('active');
    window.scrollTo(0, 0);

    // 3. Force reflow, then fade in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        targetEl.classList.add('visible');

        // Trigger reveal animations for the new page
        setTimeout(() => {
          triggerReveal(targetEl);
          isTransitioning = false;
        }, 80);
      });
    });

    currentPage = targetId;
    updateNav(targetId);
  }, 500);
}

function triggerReveal(section) {
  const els = section.querySelectorAll('.reveal, .reveal-up');
  els.forEach(el => {
    el.classList.remove('revealed');
    // Small stagger
    setTimeout(() => {
      el.classList.add('revealed');
      el.querySelectorAll('.stat-num').forEach(n => animateCounter(n));
    }, 80 + parseFloat(getComputedStyle(el).getPropertyValue('--delay') || '0') * 1000);
  });
  // Trigger charts if page3
  if (section.id === 'page3') {
    setTimeout(initCharts, 300);
  }
}

function updateNav(pageId) {
  $$('.nav-link').forEach(l => {
    l.classList.toggle('active', l.getAttribute('href') === `#${pageId}`);
  });
}

// Init: show page1
(function initPages() {
  $$('.page').forEach(p => {
    p.style.display = 'none';
    p.classList.remove('active', 'visible');
  });
  const first = document.getElementById('page1');
  if (first) {
    first.style.display = 'block';
    first.classList.add('active');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        first.classList.add('visible');
        setTimeout(() => triggerReveal(first), 200);
      });
    });
  }
})();

/* ===================== NAVBAR ===================== */
(function initNavbar() {
  const navbar = $('#navbar');
  const burger = $('#burger');
  const mobileMenu = $('#mobileMenu');

  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  });

  burger.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
  });

  $$('.mob-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      mobileMenu.classList.remove('open');
      const href = link.getAttribute('href').slice(1);
      navigateTo(href);
    });
  });

  // Nav link clicks → use navigateTo
  $$('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href').slice(1);
      navigateTo(href);
    });
  });

  // Footer links
  $$('.footer-links a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const href = link.getAttribute('href').slice(1);
      navigateTo(href);
    });
  });
})();

/* ===================== PARTICLE SYSTEM ===================== */
(function initParticles() {
  const canvas = $('#particleCanvas');
  const ctx = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.r = Math.random() * 1.5 + 0.5;
      this.vx = (Math.random() - 0.5) * 0.3;
      this.vy = -(Math.random() * 0.5 + 0.2);
      this.alpha = Math.random() * 0.5 + 0.1;
      this.color = Math.random() > 0.5 ? '46,204,113' : '0,255,136';
    }
    update() {
      this.x += this.vx;
      this.y += this.vy;
      if (this.y < -5) this.reset();
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color},${this.alpha})`;
      ctx.fill();
    }
  }

  for (let i = 0; i < 120; i++) particles.push(new Particle());

  function animateParticles() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animateParticles);
  }
  animateParticles();
})();

/* ===================== COUNTER ANIMATION ===================== */
function animateCounter(el) {
  const target = parseInt(el.dataset.target);
  const duration = 2000;
  const step = target / (duration / 16);
  let current = 0;
  const timer = setInterval(() => {
    current += step;
    if (current >= target) { current = target; clearInterval(timer); }
    el.textContent = Math.floor(current).toLocaleString('ru');
  }, 16);
}

/* ===================== SCROLL REVEAL — triggered by triggerReveal() ===================== */
// Reveal is now triggered on page navigation via triggerReveal()
// We still need to handle in-page scrolling for long pages
(function initReveal() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        entry.target.querySelectorAll('.stat-num').forEach(el => animateCounter(el));
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  // Observe elements in currently active page
  $$('.reveal, .reveal-up').forEach(el => observer.observe(el));
})();

/* ===================== THREE.JS 3D TREE ===================== */
(function initTree() {
  const canvas = document.getElementById('treeCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const W = 480, H = 480;
  canvas.width = W;
  canvas.height = H;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(W, H);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 2, 9);
  camera.lookAt(0, 1.5, 0);

  // Lighting
  const ambient = new THREE.AmbientLight(0x004400, 0.8);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0x88ffaa, 1.5);
  sun.position.set(3, 8, 5);
  sun.castShadow = true;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x003322, 0.5);
  fill.position.set(-5, 3, -3);
  scene.add(fill);

  const rimLight = new THREE.PointLight(0x00ff88, 1.5, 15);
  rimLight.position.set(0, 5, -3);
  scene.add(rimLight);

  // Ground
  const groundGeo = new THREE.CylinderGeometry(2, 2, 0.2, 32);
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x1a4a1a, roughness: 0.9 });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -3;
  ground.receiveShadow = true;
  scene.add(ground);

  // Tree group
  const treeGroup = new THREE.Group();
  scene.add(treeGroup);

  // Trunk — tapered using CylinderGeometry
  function makeTrunk(radiusTop, radiusBottom, height, y, color = 0x4a2c0a) {
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 10, 4);
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.95,
      metalness: 0.0,
      bumpScale: 0.5,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = y;
    mesh.castShadow = true;
    return mesh;
  }

  // Main trunk
  const trunk = makeTrunk(0.2, 0.45, 4, -1);
  treeGroup.add(trunk);

  // Branch helper
  function addBranch(x, y, z, rx, ry, rz, len) {
    const geo = new THREE.CylinderGeometry(0.05, 0.12, len, 7);
    const mat = new THREE.MeshStandardMaterial({ color: 0x3d2408, roughness: 0.95 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = true;
    return mesh;
  }

  // Branches
  const branches = [
    [0.7, 0.8, 0, 0, 0, -0.7, 1.2],
    [-0.7, 0.6, 0, 0, 0, 0.7, 1.1],
    [0, 0.9, 0.7, 0.7, 0, 0, 1.2],
    [0, 0.7, -0.7, -0.7, 0, 0, 1.0],
    [0.5, 1.5, 0.4, 0.3, 0, -0.5, 1.0],
    [-0.5, 1.4, -0.3, 0.3, 0, 0.5, 0.9],
  ];
  branches.forEach(b => treeGroup.add(addBranch(...b)));

  // Foliage — layered spheres for full crown
  const leafColors = [0x0a5c1e, 0x0e7a28, 0x1a9942, 0x22b34d, 0x2ecc71, 0x3ddb7e];
  const leafPositions = [
    [0, 2.5, 0, 2.2, 0],    // main crown center
    [0, 3.4, 0, 1.7, 1],    // top
    [1.2, 2.2, 0.5, 1.4, 2], // right
    [-1.2, 2.0, 0, 1.4, 3], // left
    [0, 2.0, 1.2, 1.3, 4],  // front
    [0, 2.0, -1.2, 1.3, 3], // back
    [0.8, 3.0, 0.8, 1.1, 5],
    [-0.8, 3.0, -0.5, 1.0, 4],
    [0.5, 3.5, -0.5, 0.9, 2],
    [-0.5, 3.8, 0.3, 0.8, 1],
    [0, 4.4, 0, 0.7, 5],    // very top
    [0.3, 1.8, 0.7, 1.0, 0], // lower skirt
    [-0.4, 1.6, -0.6, 0.9, 3],
    [0.6, 1.5, -0.4, 0.8, 2],
  ];

  leafPositions.forEach(([x, y, z, r, ci]) => {
    const geo = new THREE.SphereGeometry(r, 10, 8);
    // Slightly distort for organic look
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setX(i, pos.getX(i) + (Math.random() - 0.5) * 0.3);
      pos.setY(i, pos.getY(i) + (Math.random() - 0.5) * 0.25);
      pos.setZ(i, pos.getZ(i) + (Math.random() - 0.5) * 0.3);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: leafColors[ci],
      roughness: 0.85,
      metalness: 0.0,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    treeGroup.add(mesh);
  });

  // Energy glow sphere (transparent)
  const glowGeo = new THREE.SphereGeometry(2.8, 16, 16);
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x00ff88,
    transparent: true,
    opacity: 0.04,
    side: THREE.BackSide,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.position.y = 2.5;
  treeGroup.add(glowMesh);

  // Floating energy particles around tree
  const energyParticles = [];
  const epGeo = new THREE.SphereGeometry(0.04, 6, 6);
  const epMat = new THREE.MeshBasicMaterial({ color: 0x00ff88 });
  for (let i = 0; i < 30; i++) {
    const ep = new THREE.Mesh(epGeo, epMat);
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.5 + Math.random() * 1.5;
    const y = Math.random() * 4;
    ep.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    ep.userData = { angle, radius, speed: 0.005 + Math.random() * 0.01, y, ySpeed: 0.003 + Math.random() * 0.005 };
    treeGroup.add(ep);
    energyParticles.push(ep);
  }

  treeGroup.position.y = -1;

  let time = 0;
  function animate() {
    requestAnimationFrame(animate);
    time += 0.008;

    // Gentle sway
    treeGroup.rotation.y = time * 0.4;
    treeGroup.rotation.z = Math.sin(time * 0.7) * 0.02;

    // Animate energy particles
    energyParticles.forEach(ep => {
      ep.userData.angle += ep.userData.speed;
      ep.position.x = Math.cos(ep.userData.angle) * ep.userData.radius;
      ep.position.z = Math.sin(ep.userData.angle) * ep.userData.radius;
      ep.position.y = ep.userData.y + Math.sin(time + ep.userData.angle) * 0.3;
      ep.material.opacity = 0.3 + Math.sin(time * 3 + ep.userData.angle) * 0.2;
    });

    // Pulsing glow
    glowMesh.material.opacity = 0.03 + Math.sin(time * 2) * 0.02;
    rimLight.intensity = 1.2 + Math.sin(time * 1.5) * 0.3;

    renderer.render(scene, camera);
  }
  animate();
})();

/* ===================== CHART.JS CHARTS ===================== */
let chartsInitialized = false;
function initCharts() {
  if (chartsInitialized || typeof Chart === 'undefined') return;
  chartsInitialized = true;

  Chart.defaults.color = 'rgba(240,249,242,0.7)';
  Chart.defaults.font.family = "'DM Sans', sans-serif";

  const gridColor = 'rgba(46,204,113,0.1)';
  const axisColor = 'rgba(240,249,242,0.2)';

  const green = '#2ecc71';
  const neon = '#00ff88';
  const lime = '#7CFC00';

  // ---- PIE CHART ----
  const pieCtx = document.getElementById('pieChart');
  if (pieCtx) {
    new Chart(pieCtx, {
      type: 'doughnut',
      data: {
        labels: ['Солнечная', 'Ветровая', 'Гидро', 'Уголь', 'Газ', 'Нефть', 'Прочие ВИЭ', 'Ядерная'],
        datasets: [{
          data: [6, 8, 16, 20, 22, 16, 5, 7],
          backgroundColor: [
            '#FFD700', '#87CEEB', '#1E90FF',
            '#4a4a4a', '#888888', '#c0392b',
            '#2ecc71', '#9B59B6'
          ],
          borderColor: 'rgba(8,31,13,0.8)',
          borderWidth: 3,
          hoverOffset: 10,
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { padding: 12, font: { size: 11 }, boxWidth: 14 }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${ctx.parsed}%`
            }
          }
        },
        animation: { animateRotate: true, duration: 1500, easing: 'easeOutQuart' }
      }
    });
  }

  // ---- LINE CHART ----
  const lineCtx = document.getElementById('lineChart');
  if (lineCtx) {
    const labels = ['2010','2011','2012','2013','2014','2015','2016','2017','2018','2019','2020','2021','2022','2023','2024','2025'];
    const data = [40, 70, 100, 138, 181, 230, 295, 386, 480, 586, 714, 843, 1050, 1415, 1700, 2100];

    new Chart(lineCtx, {
      type: 'line',
      data: {
        labels,
        datasets: [{
          label: 'Установленная мощность (ГВт)',
          data,
          borderColor: neon,
          backgroundColor: 'rgba(0,255,136,0.08)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: neon,
          pointRadius: 4,
          pointHoverRadius: 7,
        }]
      },
      options: {
        responsive: true,
        scales: {
          x: { grid: { color: gridColor }, ticks: { maxTicksLimit: 8, font: { size: 10 } }, border: { color: axisColor } },
          y: { grid: { color: gridColor }, border: { color: axisColor }, ticks: { font: { size: 10 } } }
        },
        plugins: { legend: { labels: { font: { size: 11 } } } },
        animation: { duration: 1800, easing: 'easeOutQuart' }
      }
    });
  }

  // ---- BAR CHART ----
  const barCtx = document.getElementById('barChart');
  if (barCtx) {
    const years = ['2000','2005','2010','2015','2016','2017','2018','2019','2020','2021','2022','2023'];
    const co2 = [24.0, 29.3, 33.1, 35.3, 34.5, 35.1, 36.6, 36.7, 34.8, 36.4, 37.5, 36.8];

    new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: years,
        datasets: [{
          label: 'CO₂ (ГтCO₂)',
          data: co2,
          backgroundColor: co2.map((v, i) =>
            v === Math.max(...co2) ? `rgba(231,76,60,0.8)` :
            i >= years.length - 2 ? `rgba(46,204,113,0.7)` :
            `rgba(46,204,113,0.4)`
          ),
          borderColor: co2.map((v, i) =>
            v === Math.max(...co2) ? `rgba(231,76,60,1)` : `rgba(46,204,113,0.8)`
          ),
          borderWidth: 1.5,
          borderRadius: 6,
        }]
      },
      options: {
        responsive: true,
        scales: {
          x: { grid: { display: false }, border: { color: axisColor }, ticks: { font: { size: 10 } } },
          y: {
            grid: { color: gridColor },
            border: { color: axisColor },
            ticks: { font: { size: 10 } },
            min: 20,
          }
        },
        plugins: { legend: { labels: { font: { size: 11 } } } },
        animation: { duration: 1600, easing: 'easeOutBounce' }
      }
    });
  }
}

/* ===================== TREE GROWTH CANVAS ===================== */
(function initGrowthTree() {
  const canvas = document.getElementById('growthCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const btn = document.getElementById('growBtn');
  let growing = false;
  let growthProgress = 0;
  let animId;

  function drawGrowthTree(progress) {
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Background
    const bgGrad = ctx.createRadialGradient(W/2, H/2, 0, W/2, H/2, W/2);
    bgGrad.addColorStop(0, 'rgba(14,58,24,0.3)');
    bgGrad.addColorStop(1, 'rgba(8,31,13,0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const groundY = H - 30;

    // Ground
    ctx.fillStyle = 'rgba(26,74,26,0.6)';
    ctx.beginPath();
    ctx.ellipse(W/2, groundY, 60, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    const maxTrunkH = H * 0.55;
    const trunkH = maxTrunkH * progress;
    const trunkW = 12;

    // Trunk
    const trunkGrad = ctx.createLinearGradient(W/2 - trunkW, 0, W/2 + trunkW, 0);
    trunkGrad.addColorStop(0, '#2d1a05');
    trunkGrad.addColorStop(0.4, '#5a3a0f');
    trunkGrad.addColorStop(1, '#3d2408');
    ctx.fillStyle = trunkGrad;
    ctx.beginPath();
    ctx.moveTo(W/2 - trunkW/2 - 4, groundY);
    ctx.quadraticCurveTo(W/2 - trunkW/2, groundY - trunkH/2, W/2 - trunkW/4, groundY - trunkH);
    ctx.lineTo(W/2 + trunkW/4, groundY - trunkH);
    ctx.quadraticCurveTo(W/2 + trunkW/2, groundY - trunkH/2, W/2 + trunkW/2 + 4, groundY);
    ctx.fill();

    if (progress < 0.4) return;

    const crownProgress = (progress - 0.4) / 0.6;
    const crownCy = groundY - trunkH - 20 * crownProgress;
    const maxR = 70;
    const r = maxR * crownProgress;

    // Glow
    if (crownProgress > 0.3) {
      const glow = ctx.createRadialGradient(W/2, crownCy, 0, W/2, crownCy, r * 1.5);
      glow.addColorStop(0, `rgba(0,255,136,${0.1 * crownProgress})`);
      glow.addColorStop(1, 'transparent');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(W/2, crownCy, r * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Foliage layers
    const layers = [
      { dy: 20, rx: r * 0.7, ry: r * 0.55, color: '#0a5c1e' },
      { dy: 0, rx: r * 0.9, ry: r * 0.7, color: '#0e7a28' },
      { dy: -15, rx: r * 0.75, ry: r * 0.6, color: '#1a9942' },
      { dy: -30, rx: r * 0.55, ry: r * 0.5, color: '#22b34d' },
      { dy: -45, rx: r * 0.35, ry: r * 0.35, color: '#2ecc71' },
    ];

    layers.forEach(l => {
      ctx.fillStyle = l.color;
      ctx.beginPath();
      ctx.ellipse(W/2, crownCy + l.dy, l.rx * crownProgress, l.ry * crownProgress, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Energy particles
    if (crownProgress > 0.5) {
      const t = Date.now() / 1000;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + t;
        const pr = r * 1.1;
        const px = W/2 + Math.cos(angle) * pr;
        const py = crownCy + Math.sin(angle) * pr * 0.6;
        const alpha = (Math.sin(t * 2 + i) * 0.5 + 0.5) * crownProgress;
        ctx.fillStyle = `rgba(0,255,136,${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, 3 * crownProgress, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function growAnimate() {
    if (growthProgress < 1) {
      growthProgress = Math.min(1, growthProgress + 0.008);
      drawGrowthTree(growthProgress);
      animId = requestAnimationFrame(growAnimate);
    } else {
      growing = false;
      // Keep redrawing for particle animation
      function idleLoop() {
        drawGrowthTree(1);
        animId = requestAnimationFrame(idleLoop);
      }
      idleLoop();
    }
  }

  // Initial seedling
  drawGrowthTree(0.05);

  btn.addEventListener('click', () => {
    if (growing) return;
    if (animId) cancelAnimationFrame(animId);
    if (growthProgress >= 1) {
      growthProgress = 0;
      btn.textContent = 'Вырастить дерево 🌱';
    }
    growing = true;
    btn.textContent = 'Растёт... 🌿';
    growAnimate();
    setTimeout(() => { btn.textContent = 'Вырастить снова 🌳'; }, 3500);
  });
})();

/* ===================== PARALLAX ON SCROLL ===================== */
window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  const fogs = document.querySelectorAll('.fog-layer');
  fogs.forEach((fog, i) => {
    fog.style.transform = `translateY(${scrollY * (i % 2 === 0 ? 0.08 : -0.05)}px)`;
  });
  const rays = document.querySelectorAll('.rays');
  rays.forEach(ray => {
    ray.style.transform = `translateY(${scrollY * 0.04}px)`;
  });
});

/* ===================== PRELOADER ===================== */
window.addEventListener('load', () => {
  const overlay = document.getElementById('pageOverlay');
  overlay.style.opacity = '1';
  overlay.style.pointerEvents = 'all';
  setTimeout(() => {
    overlay.style.transition = 'opacity 0.8s ease';
    overlay.style.opacity = '0';
    overlay.style.pointerEvents = 'none';
  }, 200);
});
