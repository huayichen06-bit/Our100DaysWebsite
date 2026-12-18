import * as THREE from './assets/vendor/three.module.js';

/* ==========================================================================
   基础工具
   ========================================================================== */
const siteData = window.siteData || {};
const INITIALS = siteData.initials || 'HYC & CXJ';
const START_DATE = siteData.startDate || '2026-09-16';
const REDUCED_MOTION =
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function formatDot(dateStr) {
  return String(dateStr || '').replace(/-/g, '.');
}

function enableFallback() {
  document.body.classList.add('no-webgl');
}

function drawSpaced(ctx, text, cx, y, spacing = 0) {
  const chars = [...String(text)];
  let total = 0;
  for (const ch of chars) total += ctx.measureText(ch).width + spacing;
  total -= spacing;
  let x = cx - total / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (const ch of chars) {
    ctx.fillText(ch, x, y);
    x += ctx.measureText(ch).width + spacing;
  }
  ctx.textAlign = prevAlign;
}

/* ==========================================================================
   几何辅助：圆角盒体 / 圆角边框
   ========================================================================== */
function roundedRectShape(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function roundedRectPath(w, h, r) {
  const x = -w / 2;
  const y = -h / 2;
  const p = new THREE.Path();
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

/* 倒角盒体：宽 w 高 h 深 d，XY 方向圆角 radius，Z 方向倒角 bevel */
function roundedBoxGeometry(w, h, d, radius = 0.06, bevel = 0.03, seg = 4) {
  const b = Math.max(0.001, Math.min(bevel, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002));
  const r = Math.max(0.002, Math.min(radius, w / 2 - b, h / 2 - b) - b);
  const shape = roundedRectShape(w - 2 * b, h - 2 * b, r);
  const depth = Math.max(0.002, d - 2 * b);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: seg,
    curveSegments: 6
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/* 圆角矩形边框：在 XY 平面内、沿 Z 挤出 depth */
function roundedFrameGeometry(outerW, outerH, innerW, innerH, depth, radius, bevel = 0.008) {
  const b = Math.min(bevel, depth / 2 - 0.001);
  const shape = roundedRectShape(outerW - 2 * b, outerH - 2 * b, Math.max(0.01, radius - b));
  const thickness = Math.max(0.01, (outerW - innerW) / 2);
  const hole = roundedRectPath(innerW + 2 * b, innerH + 2 * b, Math.max(0.01, radius - thickness - b));
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - 2 * b),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 6
  });
  geo.translate(0, 0, -(depth - 2 * b) / 2);
  return geo;
}

/* ==========================================================================
   程序化纹理
   ========================================================================== */
function createPaperTexture(baseHex, grainAlpha = 0.035, lines = false) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = Math.random() * 1.4 + 0.3;
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(118, 92, 72, ${grainAlpha})`
        : `rgba(255, 253, 249, ${grainAlpha * 1.35})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = `rgba(138, 108, 86, ${grainAlpha * 0.75})`;
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 280; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 3 + Math.random() * 5;
    const ang = Math.random() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  if (lines) {
    ctx.strokeStyle = 'rgba(186, 156, 134, 0.2)';
    ctx.lineWidth = 1.1;
    for (let y = 68; y < 465; y += 44) {
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(466, y);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSilkRoughnessTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#545454';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(112, 88, 68, 0.26)');
  grad.addColorStop(0.55, 'rgba(128, 102, 80, 0.12)');
  grad.addColorStop(1, 'rgba(128, 102, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDustTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255, 236, 205, 1)');
  g.addColorStop(0.35, 'rgba(255, 220, 170, 0.75)');
  g.addColorStop(1, 'rgba(255, 210, 150, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* 礼盒吊牌：烫金姓名缩写 + 日期 */
function createTagTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 680;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fbf5ec';
  ctx.fillRect(0, 0, 512, 680);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(150,120,95,0.035)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 680, 1.6, 1.6);
  }

  const gold = ctx.createLinearGradient(0, 0, 512, 680);
  gold.addColorStop(0, '#c8a066');
  gold.addColorStop(0.45, '#ecd09b');
  gold.addColorStop(1, '#a97f4a');
  ctx.strokeStyle = gold;
  ctx.lineWidth = 6;
  ctx.strokeRect(26, 26, 460, 628);
  ctx.lineWidth = 1.6;
  ctx.strokeRect(42, 42, 428, 596);

  ctx.fillStyle = '#e2cfae';
  ctx.beginPath();
  ctx.arc(256, 78, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fbf5ec';
  ctx.beginPath();
  ctx.arc(256, 78, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#8f6f4a';
  ctx.font = '500 24px Georgia, serif';
  drawSpaced(ctx, 'FOR YOU', 256, 168, 9);

  ctx.strokeStyle = 'rgba(160,128,90,.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(156, 212);
  ctx.lineTo(356, 212);
  ctx.stroke();

  ctx.font = 'italic 500 60px Georgia, serif';
  ctx.fillStyle = 'rgba(120,90,55,.35)';
  drawSpaced(ctx, INITIALS, 258, 304, 2);
  ctx.fillStyle = gold;
  drawSpaced(ctx, INITIALS, 256, 300, 2);

  ctx.font = '500 26px Georgia, serif';
  ctx.fillStyle = '#96754f';
  drawSpaced(ctx, formatDot(START_DATE), 256, 388, 4);

  ctx.strokeStyle = '#c0837c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 488);
  ctx.bezierCurveTo(236, 466, 214, 484, 256, 512);
  ctx.bezierCurveTo(298, 484, 276, 466, 256, 488);
  ctx.stroke();

  ctx.font = '500 20px Georgia, serif';
  ctx.fillStyle = '#a98b6a';
  drawSpaced(ctx, '100 DAYS', 256, 582, 6);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/* 火漆印章顶面：压印姓名缩写与日期 */
function createWaxTopTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(96, 86, 8, 128, 128, 128);
  g.addColorStop(0, '#d18d7f');
  g.addColorStop(0.55, '#b76b61');
  g.addColorStop(1, '#9a524b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 128, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(110,52,48,.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 97, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,190,176,.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(128, 128, 89, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    ctx.fillStyle = 'rgba(245,205,190,.55)';
    ctx.beginPath();
    ctx.arc(128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let size = 46;
  ctx.font = `italic 500 ${size}px Georgia, serif`;
  while (ctx.measureText(INITIALS).width > 168 && size > 16) {
    size -= 2;
    ctx.font = `italic 500 ${size}px Georgia, serif`;
  }
  ctx.fillStyle = 'rgba(96,42,38,.8)';
  ctx.fillText(INITIALS, 130, 121);
  ctx.fillStyle = 'rgba(242,184,170,.55)';
  ctx.fillText(INITIALS, 126, 117);
  ctx.fillStyle = 'rgba(128,62,56,.92)';
  ctx.fillText(INITIALS, 128, 119);

  ctx.font = '500 17px Georgia, serif';
  ctx.fillStyle = 'rgba(110,52,48,.78)';
  drawSpaced(ctx, formatDot(START_DATE), 128, 158, 1.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* 信纸纹理：信笺格线、玫瑰细框与小爱心 */
function createSheetTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fdf9f4';
  ctx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(150,120,95,0.03)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(Math.random() * 512, Math.random() * 320, 1.4, 1.4);
  }

  ctx.strokeStyle = 'rgba(190,150,140,.5)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 284);
  ctx.strokeStyle = 'rgba(200,170,150,.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(27, 27, 458, 266);

  ctx.strokeStyle = 'rgba(190,165,150,.35)';
  ctx.lineWidth = 1;
  for (let y = 96; y < 280; y += 30) {
    ctx.beginPath();
    ctx.moveTo(52, y);
    ctx.lineTo(460, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#a98b6a';
  ctx.font = 'italic 500 20px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(INITIALS, 56, 62);

  ctx.strokeStyle = '#c0837c';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(256, 68);
  ctx.bezierCurveTo(240, 50, 224, 64, 256, 86);
  ctx.bezierCurveTo(288, 64, 272, 50, 256, 68);
  ctx.stroke();

  ctx.fillStyle = '#a98b6a';
  ctx.font = '500 15px Georgia, serif';
  ctx.textAlign = 'right';
  drawSpaced(ctx, formatDot(START_DATE), 456, 62, 1.5);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function setupEnvironment(scene, intensity = 0.42) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, '#fffaf3');
  grad.addColorStop(0.55, '#f5eadc');
  grad.addColorStop(1, '#d6c3ae');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 64);
  const envTex = new THREE.CanvasTexture(c);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  scene.environment = envTex;
  scene.environmentIntensity = intensity;
  return envTex;
}

function makeSatinMaterial(color, roughnessMap) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughnessMap,
    roughness: 0.46,
    metalness: 0.05,
    sheen: 0.5,
    sheenColor: new THREE.Color('#f6c3b0'),
    sheenRoughness: 0.45,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
    side: THREE.DoubleSide
  });
}

/* 缎带条：沿曲线生成有弧度的薄带 */
function buildSatinRibbonMesh(points, width, thickness, material, parent = null) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const segs = 96;
  const geo = new THREE.BufferGeometry();
  const positions = [];
  const uvs = [];
  const indices = [];

  const upRef = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();

    let side = new THREE.Vector3().crossVectors(tangent, upRef);
    if (side.lengthSq() < 0.001) {
      side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 0, 1));
    }
    side.normalize();
    const normal = new THREE.Vector3().crossVectors(side, tangent).normalize();

    const pinch = 0.42 + 0.58 * Math.sin(t * Math.PI);
    const halfW = (width * pinch) / 2;
    const arch = Math.sin(t * Math.PI) * thickness;

    const left = pt.clone().addScaledVector(side, -halfW).addScaledVector(normal, arch);
    const right = pt.clone().addScaledVector(side, halfW).addScaledVector(normal, arch);

    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, t, 1, t);

    if (i < segs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
}

/* 火漆印章：不规则蜡封 + 压印顶面 */
function makeWaxSeal(radius, height, topTexture, waxColor = '#b76b61') {
  const group = new THREE.Group();
  const blobGeo = new THREE.CylinderGeometry(radius, radius * 1.04, height, 48, 1, false);
  const pos = blobGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    if (d > radius * 0.55) {
      const a = Math.atan2(z, x);
      const n = 1 + 0.055 * Math.sin(a * 5 + 0.7) + 0.035 * Math.sin(a * 9 + 2.1);
      pos.setX(i, x * n);
      pos.setZ(i, z * n);
    }
  }
  blobGeo.computeVertexNormals();
  const waxMat = new THREE.MeshStandardMaterial({
    color: waxColor,
    roughness: 0.42,
    metalness: 0.04
  });
  const blob = new THREE.Mesh(blobGeo, waxMat);
  blob.castShadow = true;
  blob.receiveShadow = true;
  group.add(blob);

  const top = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.9, 48),
    new THREE.MeshStandardMaterial({
      map: topTexture,
      roughness: 0.4,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = height / 2 + 0.002;
  group.add(top);
  return group;
}

/* 金色微尘粒子 */
function createDust(count, spreadX, spreadZ, baseY, size = 0.11) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const bases = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * spreadX;
    const z = (Math.random() - 0.5) * spreadZ;
    const y = baseY + Math.random() * 0.9;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    bases.push({
      x,
      y,
      z,
      speed: 0.35 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      amp: 0.18 + Math.random() * 0.35
    });
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: createDustTexture(),
    size,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xffd6a0
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, bases, count };
}

/* 渲染循环启停：页面不可见时暂停，省电 */
function bindVisibilityLoop(canvas, start, stop) {
  let active = false;
  const setActive = (on) => {
    if (on === active) return;
    active = on;
    if (on) start();
    else stop();
  };
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => setActive(e.isIntersecting && !document.hidden));
    },
    { threshold: 0.01 }
  );
  io.observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setActive(false);
    else setActive(true);
  });
}

function addKeyboardControls(canvas, onToggle, onStep) {
  canvas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      onStep(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      onStep(1);
    }
  });
}

/* ==========================================================================
   1. 3D 礼盒场景（#gift-canvas）
   ========================================================================== */
function initGiftScene(canvas) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  const camA = new THREE.Vector3(6.5, 5.2, 9.2);
  const camB = new THREE.Vector3(5.9, 4.7, 8.3);
  const lookA = new THREE.Vector3(0, 1.05, 0.15);
  const lookB = new THREE.Vector3(0, 1.5, 0.35);
  camera.position.copy(camA);
  camera.lookAt(lookA);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.92;
  setupEnvironment(scene, 0.08);

  /* 暗场聚光：低环境光 + 一束暖主光 + 轮廓光 */
  scene.add(new THREE.HemisphereLight(0xffe9d0, 0x1c130e, 0.14));

  const keyLight = new THREE.DirectionalLight(0xffe2c0, 1.35);
  keyLight.position.set(4.4, 9.6, 4.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -4;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 26;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const warmFill = new THREE.PointLight(0xffb88a, 1.7, 16);
  warmFill.position.set(-4.0, 2.4, 2.6);
  scene.add(warmFill);

  const rimLight = new THREE.DirectionalLight(0xffd9b0, 0.75);
  rimLight.position.set(-3.4, 4.2, -5.2);
  scene.add(rimLight);

  const creamTex = createPaperTexture('#e6d4c0', 0.05);
  const sideTex = createPaperTexture('#d0b9a2', 0.055);
  const innerTex = createPaperTexture('#cfb7a4', 0.05);
  const silkRough = createSilkRoughnessTexture();
  const tagTex = createTagTexture();
  const waxTex = createWaxTopTexture();
  const shadowTex = createSoftShadowTexture();

  const boxMainMat = new THREE.MeshStandardMaterial({ map: creamTex, roughness: 0.66, metalness: 0.02 });
  const boxSideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.7, metalness: 0.02 });
  const innerMat = new THREE.MeshStandardMaterial({ map: innerTex, roughness: 0.92, metalness: 0 });
  const liningMat = new THREE.MeshStandardMaterial({
    color: '#d9b4a8',
    roughness: 0.9,
    metalness: 0
  });
  const silkMat = makeSatinMaterial('#c4685a', silkRough);
  const silkLightMat = makeSatinMaterial('#d88574', silkRough);
  const tagMat = new THREE.MeshStandardMaterial({
    map: tagTex,
    roughness: 0.62,
    metalness: 0.08,
    side: THREE.DoubleSide
  });

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.5 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.4, 6.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = -0.015;
  scene.add(floorShadow);

  const gift = new THREE.Group();
  scene.add(gift);

  /* ---------- 盒体 ---------- */
  const boxW = 3.4;
  const boxH = 1.94;
  const boxD = 2.7;

  const baseBody = new THREE.Mesh(roundedBoxGeometry(boxW, boxH, boxD, 0.09, 0.055, 4), boxMainMat);
  baseBody.position.y = boxH / 2;
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  gift.add(baseBody);

  /* 托盘边框 */
  const rimGeo = roundedFrameGeometry(boxW - 0.14, boxD - 0.14, boxW - 0.42, boxD - 0.42, 0.16, 0.1, 0.012);
  rimGeo.rotateX(-Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, boxSideMat);
  rim.position.y = boxH - 0.02;
  rim.castShadow = true;
  rim.receiveShadow = true;
  gift.add(rim);

  /* 内衬垫 */
  const pad = new THREE.Mesh(roundedBoxGeometry(boxW - 0.5, 0.12, boxD - 0.5, 0.06, 0.025, 3), innerMat);
  pad.position.y = boxH - 0.075;
  pad.receiveShadow = true;
  gift.add(pad);

  /* 盒身十字缎带 */
  const stripBase = [
    [0.44, boxH + 0.02, 0.045, 0, boxH / 2, boxD / 2 + 0.005],
    [0.44, boxH + 0.02, 0.045, 0, boxH / 2, -boxD / 2 - 0.005],
    [0.045, boxH + 0.02, 0.44, boxW / 2 + 0.005, boxH / 2, 0],
    [0.045, boxH + 0.02, 0.44, -boxW / 2 - 0.005, boxH / 2, 0]
  ];
  stripBase.forEach(([w, h, d, x, y, z], i) => {
    const strip = new THREE.Mesh(roundedBoxGeometry(w, h, d, 0.016, 0.012, 2), i % 2 === 0 ? silkLightMat : silkMat);
    strip.position.set(x, y, z);
    strip.castShadow = true;
    strip.receiveShadow = true;
    gift.add(strip);
  });

  /* ---------- 盒内信封 ---------- */
  const envBaseY = boxH - 0.02;
  const envBaseZ = 0.06;
  const innerEnv = new THREE.Group();
  innerEnv.position.set(0, envBaseY, envBaseZ);
  innerEnv.rotation.y = -0.06;
  gift.add(innerEnv);

  const envBody = new THREE.Mesh(roundedBoxGeometry(2.12, 0.075, 1.42, 0.05, 0.025, 3), boxMainMat);
  envBody.position.y = 0.04;
  envBody.castShadow = true;
  envBody.receiveShadow = true;
  innerEnv.add(envBody);

  const envFlapShape = new THREE.Shape();
  envFlapShape.moveTo(-0.95, 0);
  envFlapShape.lineTo(0.95, 0);
  envFlapShape.lineTo(0.12, 0.56);
  envFlapShape.quadraticCurveTo(0, 0.63, -0.12, 0.56);
  envFlapShape.closePath();
  const envFlapGeo = new THREE.ExtrudeGeometry(envFlapShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.006,
    bevelSegments: 2
  });
  envFlapGeo.rotateX(Math.PI / 2);
  const envFlap = new THREE.Mesh(envFlapGeo, boxSideMat);
  envFlap.position.set(0, 0.098, -0.6);
  envFlap.castShadow = true;
  innerEnv.add(envFlap);

  const envSeal = makeWaxSeal(0.165, 0.06, waxTex);
  envSeal.position.set(0, 0.1 + 0.03, -0.08);
  innerEnv.add(envSeal);

  /* ---------- 盒盖（带倒角与内衬） ---------- */
  const lidW = boxW + 0.12;
  const lidD = boxD + 0.12;
  const lidH = 0.4;
  const lidZc = -0.08 + lidD / 2;
  const lidBottom = -0.16;
  const lidTop = lidBottom + lidH;

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, boxH, -boxD / 2 + 0.02);
  gift.add(lidPivot);

  const lidBody = new THREE.Mesh(roundedBoxGeometry(lidW, lidH, lidD, 0.1, 0.055, 4), boxMainMat);
  lidBody.position.set(0, (lidBottom + lidTop) / 2, lidZc);
  lidBody.castShadow = true;
  lidBody.receiveShadow = true;
  lidPivot.add(lidBody);

  const lidLining = new THREE.Mesh(roundedBoxGeometry(lidW - 0.3, 0.03, lidD - 0.3, 0.08, 0.012, 2), liningMat);
  lidLining.position.set(0, lidBottom - 0.012, lidZc);
  lidPivot.add(lidLining);

  /* 盒盖缎带 */
  const stripLid = [
    [lidW + 0.05, 0.045, 0.44, 0, lidTop + 0.004, lidZc],
    [0.44, 0.045, lidD + 0.05, 0, lidTop + 0.018, lidZc],
    [0.44, lidH, 0.045, 0, 0.04, lidZc + lidD / 2 + 0.005],
    [0.44, lidH, 0.045, 0, 0.04, lidZc - lidD / 2 - 0.005],
    [0.045, lidH, 0.44, lidW / 2 + 0.005, 0.04, lidZc],
    [0.045, lidH, 0.44, -lidW / 2 - 0.005, 0.04, lidZc]
  ];
  stripLid.forEach(([w, h, d, x, y, z], i) => {
    const strip = new THREE.Mesh(roundedBoxGeometry(w, h, d, 0.016, 0.012, 2), i % 2 === 0 ? silkLightMat : silkMat);
    strip.position.set(x, y, z);
    strip.castShadow = true;
    strip.receiveShadow = true;
    lidPivot.add(strip);
  });

  /* ---------- 蝴蝶结 ---------- */
  const bow = new THREE.Group();
  bow.position.set(0, lidTop + 0.035, lidZc);
  lidPivot.add(bow);

  buildSatinRibbonMesh(
    [[0, 0, 0], [-0.36, 0.46, -0.06], [-0.98, 0.52, 0.04], [-1.12, 0.16, 0.16], [-0.48, -0.02, 0.1], [0, 0, 0]],
    0.46,
    0.06,
    silkMat,
    bow
  );
  buildSatinRibbonMesh(
    [[0, 0, 0], [0.36, 0.46, -0.06], [0.98, 0.52, 0.04], [1.12, 0.16, 0.16], [0.48, -0.02, 0.1], [0, 0, 0]],
    0.46,
    0.06,
    silkLightMat,
    bow
  );
  buildSatinRibbonMesh(
    [[0, 0.02, 0.04], [-0.28, 0.3, 0.02], [-0.66, 0.3, 0.1], [-0.62, 0.08, 0.18], [-0.26, 0.02, 0.12], [0, 0.02, 0.04]],
    0.3,
    0.045,
    silkLightMat,
    bow
  );
  buildSatinRibbonMesh(
    [[0, 0.02, 0.04], [0.28, 0.3, 0.02], [0.66, 0.3, 0.1], [0.62, 0.08, 0.18], [0.26, 0.02, 0.12], [0, 0.02, 0.04]],
    0.3,
    0.045,
    silkMat,
    bow
  );

  const leftTail = buildSatinRibbonMesh(
    [
      [-0.08, 0.02, 0.04],
      [-0.36, 0.03, 0.56],
      [-0.78, -0.04, 1.3],
      [-1.06, -0.44, 1.54],
      [-1.34, -1.08, 1.58],
      [-1.6, -1.72, 1.62],
      [-1.76, -1.94, 1.64]
    ],
    0.38,
    0.035,
    silkLightMat
  );
  bow.add(leftTail);

  const rightTail = buildSatinRibbonMesh(
    [
      [0.08, 0.02, 0.04],
      [0.36, 0.03, 0.6],
      [0.8, -0.03, 1.3],
      [1.08, -0.46, 1.52],
      [1.26, -1.1, 1.58],
      [1.42, -1.74, 1.62],
      [1.52, -1.94, 1.66]
    ],
    0.38,
    0.035,
    silkMat
  );
  bow.add(rightTail);

  const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.36, 22), silkMat);
  knot.rotation.z = Math.PI / 2;
  knot.position.set(0, 0.06, 0.06);
  knot.castShadow = true;
  bow.add(knot);

  /* 吊牌：平放在盒盖前右侧 */
  const tagPivot = new THREE.Group();
  tagPivot.position.set(1.06, 0.02, 0.4);
  tagPivot.rotation.y = 0.24;
  bow.add(tagPivot);
  const tagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.85, 0.022), tagMat);
  tagMesh.rotation.x = -Math.PI / 2;
  tagMesh.position.set(0, 0.01, 0);
  tagMesh.castShadow = true;
  tagPivot.add(tagMesh);

  /* ---------- 金色微尘：开场就在光束里漂浮，开盒后更亮 ---------- */
  const dust = REDUCED_MOTION ? null : createDust(140, 3.8, 3.2, 1.5, 0.13);
  if (dust) {
    dust.points.visible = true;
    scene.add(dust.points);
  }

  /* ---------- 交互状态 ---------- */
  let state = 'closed';
  let animProgress = 0;
  let dragging = false;
  let lastX = 0;
  let dragDistance = 0;
  let rotY = 0;
  let angularVel = 0;
  let lastMoveTime = 0;
  const parallax = { tx: 0, ty: 0, x: 0, y: 0 };

  const OPEN_DUR = REDUCED_MOTION ? 0.7 : 2.3;
  const CLOSE_DUR = REDUCED_MOTION ? 0.35 : 1.0;

  const hintEl = document.querySelector('.scene-hint');
  function toggleOpen() {
    const willOpen = state === 'closed' || state === 'closing';
    state = willOpen ? 'opening' : 'closing';
    if (hintEl) hintEl.textContent = willOpen ? '点击礼盒合上 · 拖动旋转' : '拖动旋转礼盒 · 点击礼盒打开';
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    dragDistance = 0;
    angularVel = 0;
    lastMoveTime = performance.now();
    try {
      try {
      if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    } catch (err) {}
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    dragDistance += Math.abs(dx);
    const nowT = performance.now();
    const dtm = Math.max(8, nowT - lastMoveTime) / 1000;
    lastMoveTime = nowT;
    const delta = dx * 0.008;
    rotY += delta;
    angularVel = Math.max(-6, Math.min(6, delta / dtm));
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (dragDistance < 8) toggleOpen();
  });

  canvas.addEventListener('pointercancel', () => {
    dragging = false;
  });

  addKeyboardControls(
    canvas,
    toggleOpen,
    (dir) => {
      rotY += dir * 0.35;
    }
  );

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    parallax.tx = (e.clientX / window.innerWidth) * 2 - 1;
    parallax.ty = (e.clientY / window.innerHeight) * 2 - 1;
  });

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = canvas.clientWidth || Math.round(rect.width) || 640;
    const h = canvas.clientHeight || Math.round(rect.height) || 520;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let rafId = 0;
  let lastTime = performance.now();

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now / 1000;

    if (state === 'opening') {
      animProgress = Math.min(animProgress + dt / OPEN_DUR, 1);
      if (animProgress >= 1) state = 'opened';
    } else if (state === 'closing') {
      animProgress = Math.max(animProgress - dt / CLOSE_DUR, 0);
      if (animProgress <= 0) state = 'closed';
    }

    /* 旋转：拖动惯性 + 关闭时回弹到正面 */
    if (!dragging) {
      if (state === 'opened' || state === 'opening') {
        angularVel *= Math.exp(-2.2 * dt);
      } else {
        const target = Math.round(rotY / (Math.PI * 2)) * Math.PI * 2;
        angularVel += (target - rotY) * 26 * dt;
        angularVel *= Math.exp(-7.5 * dt);
      }
      rotY += angularVel * dt;
    }
    const sway = state === 'opened' || state === 'opening' ? Math.sin(t * 0.5) * 0.05 : 0;
    gift.rotation.y = rotY + sway;

    /* 动画进度 */
    const lidT = easeInOutCubic(clamp01(animProgress / 0.42));
    const envT = easeOutCubic(clamp01((animProgress - 0.26) / 0.52));
    const dustT = easeOutCubic(clamp01((animProgress - 0.42) / 0.58));

    lidPivot.rotation.x = -lidT * 1.48;

    const tailScaleY = 1 - lidT * 0.42;
    leftTail.scale.set(1, tailScaleY, 1);
    rightTail.scale.set(1, tailScaleY, 1);
    leftTail.rotation.z = Math.sin(t * 1.2) * 0.018;
    rightTail.rotation.z = Math.sin(t * 1.05 + 1.2) * 0.018;

    tagPivot.rotation.x = Math.sin(t * 1.1) * 0.022;
    tagPivot.rotation.y = 0.24 + Math.sin(t * 0.8 + 1) * 0.025;

    innerEnv.position.y = envBaseY + envT * 1.45;
    innerEnv.position.z = envBaseZ + envT * 0.55;
    innerEnv.rotation.x = -0.12 - envT * 0.2;
    innerEnv.rotation.y = -0.06 + envT * 0.12;
    innerEnv.rotation.z = envT * 0.03;

    /* 镜头缓动 + 指针视差 */
    const px = REDUCED_MOTION ? 0 : parallax.x;
    const py = REDUCED_MOTION ? 0 : parallax.y;
    parallax.x += (parallax.tx - parallax.x) * Math.min(1, dt * 2.6);
    parallax.y += (parallax.ty - parallax.y) * Math.min(1, dt * 2.6);
    camera.position.set(
      lerp(camA.x, camB.x, envT) + px * 0.5,
      lerp(camA.y, camB.y, envT) - py * 0.28,
      lerp(camA.z, camB.z, envT)
    );
    camera.lookAt(
      lerp(lookA.x, lookB.x, envT) + px * 0.12,
      lerp(lookA.y, lookB.y, envT) - py * 0.08,
      lerp(lookA.z, lookB.z, envT)
    );

    /* 微尘 */
    if (dust) {
      dust.points.visible = true;
      const pos = dust.points.geometry.attributes.position;
      for (let i = 0; i < dust.count; i++) {
        const b = dust.bases[i];
        const tt = t * b.speed + b.phase;
        pos.setXYZ(
          i,
          b.x + Math.sin(tt * 0.9 + b.phase) * b.amp,
          b.y + (0.5 + 0.5 * Math.sin(tt * 0.7 + b.phase * 1.7)) * 1.5,
          b.z + Math.cos(tt * 0.7 + b.phase) * b.amp * 0.8
        );
      }
      pos.needsUpdate = true;
      dust.points.material.opacity = 0.28 + dustT * 0.5;
    }

    renderer.render(scene, camera);
  }

  bindVisibilityLoop(
    canvas,
    () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    },
    () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  );
}

/* ==========================================================================
   2. 3D 信封与信纸场景（#letter-canvas）
   ========================================================================== */
function initLetterScene(canvas) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const camA = new THREE.Vector3(0, 5.2, 7.6);
  const camB = new THREE.Vector3(0, 4.5, 6.5);
  const lookA = new THREE.Vector3(0, 0.15, 0.2);
  const lookB = new THREE.Vector3(0, 0.35, 0.7);
  camera.position.copy(camA);
  camera.lookAt(lookA);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.95;
  setupEnvironment(scene, 0.25);

  scene.add(new THREE.HemisphereLight(0xfff8ef, 0x9c8170, 0.42));
  const dirLight = new THREE.DirectionalLight(0xffebd6, 0.7);
  dirLight.position.set(-3.2, 8.4, 5.2);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.left = -6;
  dirLight.shadow.camera.right = 6;
  dirLight.shadow.camera.top = 6;
  dirLight.shadow.camera.bottom = -5;
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 26;
  dirLight.shadow.bias = -0.0005;
  dirLight.shadow.normalBias = 0.02;
  scene.add(dirLight);

  const warmFill = new THREE.PointLight(0xffd6c4, 3.2, 16);
  warmFill.position.set(4.2, 3.0, 2.4);
  scene.add(warmFill);

  const envTex = createPaperTexture('#efe3d7', 0.04);
  const flapTex = createPaperTexture('#e2d2c3', 0.045);
  const sheetTex = createSheetTexture();
  const silkRough = createSilkRoughnessTexture();
  const waxTex = createWaxTopTexture();
  const shadowTex = createSoftShadowTexture();

  const envMat = new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.72, side: THREE.DoubleSide });
  const flapMat = new THREE.MeshStandardMaterial({ map: flapTex, roughness: 0.68, side: THREE.DoubleSide });
  const liningMat = new THREE.MeshStandardMaterial({ color: '#d9b4a8', roughness: 0.88, side: THREE.DoubleSide });
  const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.84, side: THREE.DoubleSide });
  const silkMat = makeSatinMaterial('#c4685a', silkRough);
  const silkLightMat = makeSatinMaterial('#d88574', silkRough);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.2 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const envShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 5.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  envShadow.rotation.x = -Math.PI / 2;
  envShadow.position.y = -0.015;
  scene.add(envShadow);

  const envW = 4.4;
  const envH = 0.16;
  const envD = 2.75;

  const envelopeGroup = new THREE.Group();
  scene.add(envelopeGroup);

  const envBottom = new THREE.Mesh(roundedBoxGeometry(envW, envH, envD, 0.06, 0.035, 4), envMat);
  envBottom.position.y = envH / 2;
  envBottom.castShadow = true;
  envBottom.receiveShadow = true;
  envelopeGroup.add(envBottom);

  const pocketLip = new THREE.Mesh(roundedBoxGeometry(envW - 0.02, 0.05, envD * 0.62, 0.05, 0.016, 3), envMat);
  pocketLip.position.set(0, envH + 0.02, envD * 0.19);
  pocketLip.receiveShadow = true;
  envelopeGroup.add(pocketLip);

  /* 翻盖 */
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2 + 0.05, 0);
  flapShape.lineTo(envW / 2 - 0.05, 0);
  flapShape.lineTo(0.17, 1.5);
  flapShape.quadraticCurveTo(0, 1.62, -0.17, 1.5);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.009,
    bevelSegments: 3
  });
  flapGeo.rotateX(Math.PI / 2);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, envH + 0.03, -envD / 2 + 0.02);
  envelopeGroup.add(flapPivot);

  const flapMesh = new THREE.Mesh(flapGeo, flapMat);
  flapMesh.castShadow = true;
  flapMesh.receiveShadow = true;
  flapPivot.add(flapMesh);

  const flapLining = new THREE.Mesh(flapGeo, liningMat);
  flapLining.scale.set(0.94, 1, 0.94);
  flapLining.position.set(0, -0.026, 0.06);
  flapPivot.add(flapLining);

  flapPivot.rotation.x = 0.04;

  /* 信纸 */
  const sheetGroup = new THREE.Group();
  sheetGroup.position.set(0, envH + 0.035, -0.12);
  envelopeGroup.add(sheetGroup);

  const sheetGeo = new THREE.PlaneGeometry(3.88, 2.35, 28, 18);
  sheetGeo.rotateX(-Math.PI / 2);
  const posAttr = sheetGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const z = posAttr.getZ(i);
    if (z > 0.35) {
      posAttr.setY(i, Math.pow((z - 0.35) / 0.85, 2) * 0.06);
    }
  }
  sheetGeo.computeVertexNormals();

  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.castShadow = true;
  sheetMesh.receiveShadow = true;
  sheetGroup.add(sheetMesh);

  /* 丝带与火漆印章 */
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, envH + 0.06, 0);
  envelopeGroup.add(ribbonGroup);

  const ribbonStrip = new THREE.Mesh(roundedBoxGeometry(0.44, 0.035, envD + 0.06, 0.012, 0.008, 2), silkMat);
  ribbonStrip.position.y = 0.006;
  ribbonStrip.castShadow = true;
  ribbonStrip.receiveShadow = true;
  ribbonGroup.add(ribbonStrip);

  const ribbonSideGeo = roundedBoxGeometry(0.44, envH + 0.09, 0.045, 0.012, 0.008, 2);
  const ribbonSideA = new THREE.Mesh(ribbonSideGeo, silkLightMat);
  ribbonSideA.position.set(0, -0.1, envD / 2 + 0.004);
  ribbonSideA.castShadow = true;
  ribbonGroup.add(ribbonSideA);
  const ribbonSideB = new THREE.Mesh(ribbonSideGeo, silkMat);
  ribbonSideB.position.set(0, -0.1, -envD / 2 - 0.004);
  ribbonSideB.castShadow = true;
  ribbonGroup.add(ribbonSideB);

  const seal = makeWaxSeal(0.34, 0.12, waxTex);
  seal.position.set(0, 0.006 + 0.0175 + 0.06, 0.02);
  ribbonGroup.add(seal);

  /* 微尘 */
  const dust = REDUCED_MOTION ? null : createDust(80, 4.4, 3.0, 0.3);
  if (dust) {
    dust.points.visible = false;
    scene.add(dust.points);
  }

  /* ---------- 交互 ---------- */
  let openProgress = 0;
  let opening = false;
  let dragging = false;
  let startX = 0;
  let dragDistance = 0;
  let paperRevealed = false;

  const OPEN_DUR = REDUCED_MOTION ? 0.8 : 2.0;

  function notifyPaperReady() {
    if (paperRevealed) return;
    paperRevealed = true;
    const paperEl = document.querySelector('#letter-paper');
    if (paperEl) {
      paperEl.classList.add('show');
      paperEl.removeAttribute('hidden');
    }
    document.dispatchEvent(new CustomEvent('letter:opened'));
  }

  function triggerOpenLetter() {
    opening = true;
  }

  window.openThreeLetter = triggerOpenLetter;
  const openBtn = document.querySelector('#open-letter');
  if (openBtn) openBtn.addEventListener('click', triggerOpenLetter);

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX;
    dragDistance = 0;
    if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    dragDistance += Math.abs(dx);
    openProgress = Math.min(1, Math.max(0, openProgress + dx / 140));
    startX = e.clientX;
    if (openProgress >= 0.85) opening = true;
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (dragDistance < 8) opening = true;
    else opening = openProgress >= 0.32;
  });

  canvas.addEventListener('pointercancel', () => {
    dragging = false;
  });

  addKeyboardControls(
    canvas,
    triggerOpenLetter,
    (dir) => {
      openProgress = Math.min(1, Math.max(0, openProgress + dir * 0.12));
      if (openProgress >= 0.85) opening = true;
    }
  );

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = canvas.clientWidth || Math.round(rect.width) || 640;
    const h = canvas.clientHeight || Math.round(rect.height) || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let rafId = 0;
  let lastTime = performance.now();

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    const t = now / 1000;

    if (opening && openProgress < 1) {
      openProgress = Math.min(openProgress + dt / OPEN_DUR, 1);
      if (openProgress >= 0.96) notifyPaperReady();
    } else if (!opening && !dragging && openProgress > 0) {
      openProgress = Math.max(openProgress - dt / 0.8, 0);
    }

    const untieT = easeOutCubic(clamp01(openProgress / 0.35));
    const flapT = easeInOutCubic(clamp01((openProgress - 0.25) / 0.43));
    const slideT = easeOutCubic(clamp01((openProgress - 0.55) / 0.45));
    const dustT = easeOutCubic(clamp01((openProgress - 0.5) / 0.5));

    ribbonGroup.position.x = untieT * 7.2;
    ribbonGroup.position.y = envH + 0.06 - untieT * 1.1;
    ribbonGroup.rotation.z = -untieT * 0.35;
    ribbonGroup.rotation.x = untieT * 0.2;

    flapPivot.rotation.x = 0.04 - flapT * 2.35;

    sheetGroup.position.z = -0.12 + slideT * 1.55;
    sheetGroup.position.y = envH + 0.035 + slideT * 0.14;
    sheetGroup.rotation.x = -slideT * 0.08;

    envelopeGroup.rotation.y = Math.sin(t * 0.4) * 0.012;

    camera.position.set(lerp(camA.x, camB.x, slideT), lerp(camA.y, camB.y, slideT), lerp(camA.z, camB.z, slideT));
    camera.lookAt(lerp(lookA.x, lookB.x, slideT), lerp(lookA.y, lookB.y, slideT), lerp(lookA.z, lookB.z, slideT));

    if (dust) {
      dust.points.visible = dustT > 0.01;
      if (dust.points.visible) {
        const pos = dust.points.geometry.attributes.position;
        for (let i = 0; i < dust.count; i++) {
          const b = dust.bases[i];
          const tt = t * b.speed + b.phase;
          pos.setXYZ(
            i,
            b.x + Math.sin(tt * 0.8 + b.phase) * b.amp,
            b.y + (0.5 + 0.5 * Math.sin(tt * 0.6 + b.phase * 1.6)) * 1.6,
            b.z + Math.cos(tt * 0.6 + b.phase) * b.amp
          );
        }
        pos.needsUpdate = true;
        dust.points.material.opacity = dustT * 0.8;
      }
    }

    renderer.render(scene, camera);
  }

  bindVisibilityLoop(
    canvas,
    () => {
      if (rafId) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(animate);
    },
    () => {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  );
}

/* ==========================================================================
   启动：WebGL 不可用时退回静态插画
   ========================================================================== */
const giftCanvas = document.querySelector('#gift-canvas');
if (giftCanvas) {
  try {
    initGiftScene(giftCanvas);
  } catch (err) {
    console.warn('Gift scene unavailable:', err);
    enableFallback();
  }
}

const letterCanvas = document.querySelector('#letter-canvas');
if (letterCanvas) {
  try {
    initLetterScene(letterCanvas);
  } catch (err) {
    console.warn('Letter scene unavailable:', err);
    enableFallback();
  }
}
