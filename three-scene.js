import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* ==========================================================================
   程序化高清纹理：高级香槟色纸张、缎面丝绸织纹、For You 吊牌与柔和接触阴影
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

function createTagTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 340;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#faf3ea';
  ctx.fillRect(0, 0, 256, 340);

  ctx.strokeStyle = 'rgba(182, 134, 120, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(14, 14, 228, 312);

  ctx.fillStyle = '#d8bc9f';
  ctx.beginPath();
  ctx.arc(128, 38, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3eee6';
  ctx.beginPath();
  ctx.arc(128, 38, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#6e473b';
  ctx.font = 'italic 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('For', 128, 145);
  ctx.fillText('You', 128, 195);

  ctx.strokeStyle = '#c46f60';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(128, 248);
  ctx.bezierCurveTo(112, 232, 98, 246, 128, 268);
  ctx.bezierCurveTo(158, 246, 144, 232, 128, 248);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(112, 88, 68, 0.25)');
  grad.addColorStop(0.55, 'rgba(128, 102, 80, 0.11)');
  grad.addColorStop(1, 'rgba(128, 102, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function setupEnvironment(renderer, scene) {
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
  scene.environmentIntensity = 0.32;
  return envTex;
}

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

    const pinch = 0.45 + 0.55 * Math.sin(t * Math.PI);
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

/* ==========================================================================
   1. 3D 礼盒场景（#gift-canvas）
   ========================================================================== */
const giftCanvas = document.querySelector('#gift-canvas');
if (giftCanvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3eee6');
  scene.fog = new THREE.FogExp2('#f3eee6', 0.024);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(6.2, 5.2, 8.8);
  camera.lookAt(0, 0.95, 0.15);

  const renderer = new THREE.WebGLRenderer({
    canvas: giftCanvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  setupEnvironment(renderer, scene);

  scene.add(new THREE.HemisphereLight(0xfff9f5, 0x9c8278, 1.15));

  const sunLight = new THREE.DirectionalLight(0xfff0e4, 2.1);
  sunLight.position.set(5.2, 8.6, 4.8);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const warmFill = new THREE.PointLight(0xffd6ca, 17, 15);
  warmFill.position.set(-4.0, 3.0, 2.6);
  scene.add(warmFill);

  const rimLight = new THREE.DirectionalLight(0xfffaf2, 0.9);
  rimLight.position.set(-3.5, 4.5, -5.0);
  scene.add(rimLight);

  const creamTex = createPaperTexture('#f5ece2', 0.036);
  const sideTex = createPaperTexture('#e7d8ca', 0.042);
  const innerTex = createPaperTexture('#d5c0ae', 0.048);
  const letterTex = createPaperTexture('#fcf8f3', 0.028, true);
  const silkRough = createSilkRoughnessTexture();
  const tagTex = createTagTexture();
  const shadowTex = createSoftShadowTexture();

  const boxMainMat = new THREE.MeshStandardMaterial({ map: creamTex, roughness: 0.66, metalness: 0.02 });
  const boxSideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.7, metalness: 0.02 });
  const innerMat = new THREE.MeshStandardMaterial({ map: innerTex, roughness: 0.78, side: THREE.DoubleSide });
  const letterMat = new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.85 });
  const silkMat = new THREE.MeshStandardMaterial({
    color: '#d47968',
    roughnessMap: silkRough,
    roughness: 0.34,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const silkLightMat = new THREE.MeshStandardMaterial({
    color: '#e89d8c',
    roughnessMap: silkRough,
    roughness: 0.3,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const tagMat = new THREE.MeshStandardMaterial({
    map: tagTex,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  const floorShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  floorShadow.rotation.x = -Math.PI / 2;
  floorShadow.position.y = -0.045;
  scene.add(floorShadow);

  const gift = new THREE.Group();
  scene.add(gift);

  const boxW = 3.4, boxH = 1.94, boxD = 2.7, wall = 0.13;

  const baseBottom = new THREE.Mesh(new THREE.BoxGeometry(boxW, wall, boxD), boxMainMat);
  baseBottom.position.y = wall / 2;
  baseBottom.castShadow = true;
  baseBottom.receiveShadow = true;
  gift.add(baseBottom);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, wall), boxMainMat);
  frontWall.position.set(0, boxH / 2, boxD / 2 - wall / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;
  gift.add(frontWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, wall), boxSideMat);
  backWall.position.set(0, boxH / 2, -boxD / 2 + wall / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  gift.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, boxH, boxD - wall * 2), boxSideMat);
  leftWall.position.set(-boxW / 2 + wall / 2, boxH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  gift.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, boxH, boxD - wall * 2), boxSideMat);
  rightWall.position.set(boxW / 2 - wall / 2, boxH / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;
  gift.add(rightWall);

  const innerPad = new THREE.Mesh(
    new THREE.BoxGeometry(boxW - wall * 2 - 0.02, 0.08, boxD - wall * 2 - 0.02),
    innerMat
  );
  innerPad.position.y = wall + 0.04;
  innerPad.receiveShadow = true;
  gift.add(innerPad);

  const bandZFront = new THREE.Mesh(new THREE.BoxGeometry(0.4, boxH + 0.01, 0.03), silkLightMat);
  bandZFront.position.set(0, boxH / 2, boxD / 2 + 0.012);
  gift.add(bandZFront);

  const bandZBack = new THREE.Mesh(new THREE.BoxGeometry(0.4, boxH + 0.01, 0.03), silkMat);
  bandZBack.position.set(0, boxH / 2, -boxD / 2 - 0.012);
  gift.add(bandZBack);

  const bandXLeft = new THREE.Mesh(new THREE.BoxGeometry(0.03, boxH + 0.01, 0.4), silkMat);
  bandXLeft.position.set(-boxW / 2 - 0.012, boxH / 2, 0);
  gift.add(bandXLeft);

  const bandXRight = new THREE.Mesh(new THREE.BoxGeometry(0.03, boxH + 0.01, 0.4), silkLightMat);
  bandXRight.position.set(boxW / 2 + 0.012, boxH / 2, 0);
  gift.add(bandXRight);

  const innerEnvelope = new THREE.Group();
  innerEnvelope.position.set(0, 1.02, 0.02);
  innerEnvelope.rotation.x = -0.1;
  gift.add(innerEnvelope);

  const envBody = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.075, 1.48), letterMat);
  envBody.castShadow = true;
  envBody.receiveShadow = true;
  innerEnvelope.add(envBody);

  const envSeal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 1.5), silkMat);
  innerEnvelope.add(envSeal);

  const lidH = 0.35, lidW = 3.58, lidD = 2.88, lidWall = 0.1;
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, boxH, -boxD / 2 + 0.05);
  gift.add(lidPivot);

  const lidTop = new THREE.Mesh(new THREE.BoxGeometry(lidW, 0.08, lidD), boxMainMat);
  lidTop.position.set(0, lidH, lidD / 2);
  lidTop.castShadow = true;
  lidTop.receiveShadow = true;
  lidPivot.add(lidTop);

  const lidFront = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidWall), boxSideMat);
  lidFront.position.set(0, lidH / 2, lidD - lidWall / 2);
  lidFront.castShadow = true;
  lidPivot.add(lidFront);

  const lidBack = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidWall), boxSideMat);
  lidBack.position.set(0, lidH / 2, lidWall / 2);
  lidBack.castShadow = true;
  lidPivot.add(lidBack);

  const lidLeft = new THREE.Mesh(new THREE.BoxGeometry(lidWall, lidH, lidD - lidWall * 2), boxSideMat);
  lidLeft.position.set(-lidW / 2 + lidWall / 2, lidH / 2, lidD / 2);
  lidLeft.castShadow = true;
  lidPivot.add(lidLeft);

  const lidRight = new THREE.Mesh(new THREE.BoxGeometry(lidWall, lidH, lidD - lidWall * 2), boxSideMat);
  lidRight.position.set(lidW / 2 - lidWall / 2, lidH / 2, lidD / 2);
  lidRight.castShadow = true;
  lidPivot.add(lidRight);

  const lidBandZ = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.035, lidD + 0.02), silkMat);
  lidBandZ.position.set(0, lidH + 0.05, lidD / 2);
  lidBandZ.castShadow = true;
  lidPivot.add(lidBandZ);

  const lidBandX = new THREE.Mesh(new THREE.BoxGeometry(lidW + 0.02, 0.035, 0.4), silkLightMat);
  lidBandX.position.set(0, lidH + 0.055, lidD / 2);
  lidBandX.castShadow = true;
  lidPivot.add(lidBandX);

  const bow = new THREE.Group();
  bow.position.set(0, lidH + 0.14, lidD / 2);
  lidPivot.add(bow);

  buildSatinRibbonMesh(
    [[0, 0, 0], [-0.35, 0.44, -0.05], [-0.95, 0.48, 0.04], [-1.05, 0.14, 0.14], [-0.45, -0.02, 0.08], [0, 0, 0]],
    0.44,
    0.05,
    silkMat,
    bow
  );
  buildSatinRibbonMesh(
    [[0, 0, 0], [0.35, 0.44, -0.05], [0.95, 0.48, 0.04], [1.05, 0.14, 0.14], [0.45, -0.02, 0.08], [0, 0, 0]],
    0.44,
    0.05,
    silkLightMat,
    bow
  );

  const leftTail = buildSatinRibbonMesh(
    [[-0.08, 0.02, 0.04], [-0.85, 0.08, 0.18], [-1.85, -0.35, 0.35], [-2.55, -1.55, 0.55], [-3.15, -2.28, 0.72]],
    0.36,
    0.03,
    silkLightMat
  );
  bow.add(leftTail);

  const rightTail = buildSatinRibbonMesh(
    [[0.08, 0.02, 0.06], [0.65, -0.02, 0.55], [1.25, -0.55, 1.38], [1.75, -1.75, 1.62], [2.35, -2.28, 1.85]],
    0.36,
    0.03,
    silkMat
  );
  bow.add(rightTail);

  const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 20), silkMat);
  knot.rotation.z = Math.PI / 2;
  knot.position.set(0, 0.06, 0.04);
  knot.castShadow = true;
  bow.add(knot);

  const tagPivot = new THREE.Group();
  tagPivot.position.set(0.24, 0.02, 0.25);
  bow.add(tagPivot);

  const tagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.76, 0.015), tagMat);
  tagMesh.position.set(0.12, -0.36, 0.32);
  tagMesh.rotation.set(-0.32, 0.22, -0.18);
  tagMesh.castShadow = true;
  tagPivot.add(tagMesh);

  let state = 'closed';
  let animProgress = 0;
  let dragging = false;
  let lastX = 0;
  let dragDistance = 0;

  giftCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    dragDistance = 0;
    giftCanvas.setPointerCapture(e.pointerId);
  });

  giftCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    dragDistance += Math.abs(dx);
    gift.rotation.y += dx * 0.008;
  });

  giftCanvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    if (dragDistance < 8) {
      state = state === 'closed' || state === 'closing' ? 'opening' : 'closing';
    }
  });

  giftCanvas.addEventListener('pointercancel', () => {
    dragging = false;
  });

  function resizeGift() {
    const parent = giftCanvas.parentElement;
    const rect = giftCanvas.getBoundingClientRect();
    const w = giftCanvas.clientWidth || Math.round(rect.width) || (parent ? parent.clientWidth : 640) || 640;
    const h = giftCanvas.clientHeight || Math.round(rect.height) || (parent && parent.clientHeight > 120 ? parent.clientHeight : 480) || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resizeGift).observe(giftCanvas);
  resizeGift();

  let lastTime = performance.now();
  function animateGift(now) {
    requestAnimationFrame(animateGift);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (state === 'opening') {
      animProgress = Math.min(animProgress + dt / 1.25, 1);
      if (animProgress >= 1) state = 'opened';
    } else if (state === 'closing') {
      animProgress = Math.max(animProgress - dt / 0.95, 0);
      if (animProgress <= 0) state = 'closed';
    }

    const lidT = easeInOutCubic(Math.min(animProgress / 0.65, 1));
    const envT = easeOutCubic(Math.min(Math.max((animProgress - 0.35) / 0.65, 0), 1));

    lidPivot.rotation.x = -lidT * 1.38;
    const tailScaleY = 1 - lidT * 0.55;
    leftTail.scale.set(1, tailScaleY, 1);
    rightTail.scale.set(1, tailScaleY, 1);
    tagPivot.rotation.x = lidT * 0.55;

    innerEnvelope.position.y = 1.02 + envT * 1.18;
    innerEnvelope.position.z = 0.02 + envT * 0.48;
    innerEnvelope.rotation.x = -0.1 - envT * 0.22;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animateGift);
}

/* ==========================================================================
   2. 3D 信封与信件场景（#letter-canvas）
   ========================================================================== */
const letterCanvas = document.querySelector('#letter-canvas');
if (letterCanvas) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f3eee6');

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 5.2, 7.6);
  camera.lookAt(0, 0.12, 0.15);

  const renderer = new THREE.WebGLRenderer({
    canvas: letterCanvas,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  setupEnvironment(renderer, scene);

  scene.add(new THREE.HemisphereLight(0xfff8ef, 0xa28874, 1.55));
  const dirLight = new THREE.DirectionalLight(0xffebd6, 2.65);
  dirLight.position.set(-3.2, 8.2, 5.0);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.bias = -0.0004;
  scene.add(dirLight);

  const envTex = createPaperTexture('#efe3d7', 0.04);
  const flapTex = createPaperTexture('#dfd0c2', 0.045);
  const sheetTex = createPaperTexture('#fdf9f4', 0.028, true);
  const silkRough = createSilkRoughnessTexture();
  const shadowTex = createSoftShadowTexture();

  const envMat = new THREE.MeshStandardMaterial({ map: envTex, roughness: 0.72, side: THREE.DoubleSide });
  const flapMat = new THREE.MeshStandardMaterial({ map: flapTex, roughness: 0.68, side: THREE.DoubleSide });
  const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.85, side: THREE.DoubleSide });
  const silkMat = new THREE.MeshStandardMaterial({
    color: '#d47968',
    roughnessMap: silkRough,
    roughness: 0.34,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(100, 100),
    new THREE.MeshStandardMaterial({ color: '#f3eee6', roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  scene.add(ground);

  const envShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 4.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  envShadow.rotation.x = -Math.PI / 2;
  envShadow.position.y = -0.03;
  scene.add(envShadow);

  const envW = 4.4, envH = 0.12, envD = 2.75;
  const envelopeGroup = new THREE.Group();
  scene.add(envelopeGroup);

  const envBottom = new THREE.Mesh(new THREE.BoxGeometry(envW, envH, envD), envMat);
  envBottom.position.y = envH / 2;
  envBottom.castShadow = true;
  envBottom.receiveShadow = true;
  envelopeGroup.add(envBottom);

  const pocketLip = new THREE.Mesh(new THREE.BoxGeometry(envW, 0.04, envD * 0.62), envMat);
  pocketLip.position.set(0, envH + 0.05, envD * 0.19);
  pocketLip.receiveShadow = true;
  envelopeGroup.add(pocketLip);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2 + 0.04, 0);
  flapShape.lineTo(envW / 2 - 0.04, 0);
  flapShape.lineTo(0.18, 1.52);
  flapShape.quadraticCurveTo(0, 1.62, -0.18, 1.52);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  flapGeo.rotateX(Math.PI / 2);

  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, envH + 0.08, -envD / 2 + 0.02);
  envelopeGroup.add(flapPivot);

  const flapMesh = new THREE.Mesh(flapGeo, flapMat);
  flapMesh.castShadow = true;
  flapMesh.receiveShadow = true;
  flapPivot.add(flapMesh);

  flapPivot.rotation.x = 0.04;

  const sheetGroup = new THREE.Group();
  sheetGroup.position.set(0, envH + 0.035, -0.12);
  envelopeGroup.add(sheetGroup);

  const sheetGeo = new THREE.PlaneGeometry(3.88, 2.35, 28, 18);
  sheetGeo.rotateX(-Math.PI / 2);
  const pos = sheetGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    if (z > 0.35) {
      pos.setY(i, Math.pow((z - 0.35) / 0.85, 2) * 0.06);
    }
  }
  sheetGeo.computeVertexNormals();

  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.castShadow = true;
  sheetMesh.receiveShadow = true;
  sheetGroup.add(sheetMesh);

  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, envH + 0.095, 0);
  envelopeGroup.add(ribbonGroup);

  const stripMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.028, envD + 0.08), silkMat);
  stripMesh.position.y = 0.014;
  stripMesh.castShadow = true;
  ribbonGroup.add(stripMesh);

  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.05, 0.14);
  ribbonGroup.add(bowGroup);

  const envLoopL = buildSatinRibbonMesh(
    [[0, 0, 0], [-0.32, 0.34, -0.04], [-0.88, 0.32, 0.04], [-0.86, 0.06, 0.1], [-0.3, 0, 0.06], [0, 0, 0]],
    0.34,
    0.04,
    silkMat
  );
  const envLoopR = buildSatinRibbonMesh(
    [[0, 0, 0], [0.32, 0.34, -0.04], [0.88, 0.32, 0.04], [0.86, 0.06, 0.1], [0.3, 0, 0.06], [0, 0, 0]],
    0.34,
    0.04,
    silkMat
  );
  const envTailL = buildSatinRibbonMesh(
    [[-0.05, 0, 0.04], [-0.26, 0.02, 0.55], [-0.48, -0.01, 1.05]],
    0.26,
    0.02,
    silkMat
  );
  const envTailR = buildSatinRibbonMesh(
    [[0.05, 0, 0.04], [0.28, 0.02, 0.58], [0.52, -0.01, 1.08]],
    0.26,
    0.02,
    silkMat
  );
  const envKnot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.26, 18), silkMat);
  envKnot.rotation.z = Math.PI / 2;
  envKnot.position.set(0, 0.04, 0.03);
  bowGroup.add(envLoopL, envLoopR, envTailL, envTailR, envKnot);

  let openProgress = 0;
  let opening = false;
  let dragging = false;
  let startX = 0;
  let paperRevealed = false;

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
  document.querySelector('#open-letter')?.addEventListener('click', triggerOpenLetter);

  letterCanvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    startX = e.clientX;
    letterCanvas.setPointerCapture(e.pointerId);
  });

  letterCanvas.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const delta = (e.clientX - startX) / 140;
    openProgress = THREE.MathUtils.clamp(openProgress + delta, 0, 1);
    startX = e.clientX;
    if (openProgress >= 0.85) opening = true;
  });

  letterCanvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    opening = openProgress >= 0.32;
  });

  letterCanvas.addEventListener('pointercancel', () => {
    dragging = false;
  });

  function resizeLetter() {
    const parent = letterCanvas.parentElement;
    const rect = letterCanvas.getBoundingClientRect();
    const w = letterCanvas.clientWidth || Math.round(rect.width) || (parent ? parent.clientWidth : 640) || 640;
    const h = letterCanvas.clientHeight || Math.round(rect.height) || (parent && parent.clientHeight > 120 ? parent.clientHeight : 360) || 360;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resizeLetter).observe(letterCanvas);
  resizeLetter();

  let lastTime = performance.now();
  function animateLetter(now) {
    requestAnimationFrame(animateLetter);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (opening && openProgress < 1) {
      openProgress = Math.min(openProgress + dt / 1.25, 1);
      if (openProgress >= 0.96) notifyPaperReady();
    } else if (!opening && !dragging && openProgress > 0) {
      openProgress = Math.max(openProgress - dt / 0.8, 0);
    }

    const untieT = easeOutCubic(THREE.MathUtils.clamp(openProgress / 0.35, 0, 1));
    const flapT = easeInOutCubic(THREE.MathUtils.clamp((openProgress - 0.25) / 0.43, 0, 1));
    const slideT = easeOutCubic(THREE.MathUtils.clamp((openProgress - 0.55) / 0.45, 0, 1));

    ribbonGroup.position.x = untieT * 2.95;
    ribbonGroup.position.y = envH + 0.095 - untieT * 0.08;
    ribbonGroup.rotation.z = -untieT * 0.14;

    flapPivot.rotation.x = 0.04 - flapT * 2.35;

    sheetGroup.position.z = -0.12 + slideT * 1.55;
    sheetGroup.position.y = envH + 0.035 + slideT * 0.14;
    sheetGroup.rotation.x = -slideT * 0.08;

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animateLetter);
}
