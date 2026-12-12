// NULLSPACE // Zero-Bloat Procedural Three.js Cryptographic Vault Visualizer
// Pure core Three.js ESM (no EffectComposer/postprocessing bloat) — crisp additive glow halos
// that run smoothly at 60fps on desktop and mobile GPUs with minimal VRAM.

import * as THREE from 'three';

const COL_BG = 0x05080f;
const COL_CYAN = 0x00f0ff;
const COL_AMBER = 0xffb020;
const COL_EMERALD = 0x10b981;
const COL_CRIMSON = 0xf43f5e;
const COL_SLATE = 0x1e293b;

function createGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.42)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.08)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export class VaultScene3D {
  constructor(container) {
    this.container = container;
    this.mode = 'xor';
    this.time = 0;
    this.clarity = 0;
    this.breached = false;
    this.breachPulse = 0;

    this.targetYaw = 0.42;
    this.targetPitch = 0.24;
    this.yaw = 0.42;
    this.pitch = 0.24;
    this.distance = 6.8;
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;

    this.glowTex = createGlowTexture();
    this.initRenderer();
    this.initEnvironment();
    this.initAssemblies();
    this.bindEvents();
    this.setMode('xor');
  }

  initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(COL_BG);
    this.scene.fog = new THREE.FogExp2(COL_BG, 0.052);

    const w = this.container.clientWidth || 640;
    const h = this.container.clientHeight || 400;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.container.appendChild(this.renderer.domElement);
  }

  initEnvironment() {
    this.scene.add(new THREE.AmbientLight(0x1e304c, 1.8));

    const keyLight = new THREE.PointLight(COL_CYAN, 24, 24);
    keyLight.position.set(4, 5, 5);
    this.scene.add(keyLight);

    const amberLight = new THREE.PointLight(COL_AMBER, 18, 22);
    amberLight.position.set(-5, -2, 3);
    this.scene.add(amberLight);

    // Volumetric center halo sprite (ultra-cheap mobile-safe bloom illusion!)
    this.coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: COL_CYAN,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.coreGlow.scale.set(4.8, 4.8, 1);
    this.scene.add(this.coreGlow);

    // Subtle telemetry floor grid
    const grid = new THREE.GridHelper(16, 24, 0x0e4256, 0x0a1c28);
    grid.position.y = -2.15;
    grid.material.transparent = true;
    grid.material.opacity = 0.48;
    this.scene.add(grid);

    // Outer telemetry bounding cage
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.6, 3.8, 5.6));
    this.frameCage = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.16 })
    );
    this.scene.add(this.frameCage);

    // Ambient floating data motes
    const moteCount = 150;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 14;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: COL_CYAN, size: 0.05, transparent: true, opacity: 0.55 })
    );
    this.scene.add(this.motes);
  }

  initAssemblies() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.xorGroup = this.buildXorAssembly();
    this.carryGroup = this.buildCarryAssembly();
    this.speckGroup = this.buildSpeckAssembly();

    this.rootGroup.add(this.xorGroup, this.carryGroup, this.speckGroup);
  }

  // OP-01: 8-bit XOR Bit-Prism Vault
  buildXorAssembly() {
    const group = new THREE.Group();

    const coreGeo = new THREE.IcosahedronGeometry(0.88, 1);
    this.xorCore = new THREE.Mesh(
      coreGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x071524,
        emissive: 0x004455,
        emissiveIntensity: 0.9,
        roughness: 0.18,
        metalness: 0.65,
        flatShading: true
      })
    );
    group.add(this.xorCore);

    this.xorCoreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    this.xorCore.add(this.xorCoreWire);

    this.xorOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.032, 10, 64),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    this.xorOuterRing.rotation.x = Math.PI / 2;
    group.add(this.xorOuterRing);

    this.xorInnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.028, 10, 64),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    this.xorInnerRing.rotation.x = Math.PI / 2;
    group.add(this.xorInnerRing);

    this.xorBitCells = [];
    this.xorBitBeams = [];
    const cellGeo = new THREE.BoxGeometry(0.32, 0.56, 0.32);
    const cellEdges = new THREE.EdgesGeometry(cellGeo);

    for (let i = 0; i < 8; i++) {
      const bitIndex = 7 - i;
      const angle = ((i - 3.5) / 7) * Math.PI * 1.12;
      const radius = 2.38;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;

      const mesh = new THREE.Mesh(
        cellGeo,
        new THREE.MeshStandardMaterial({
          color: 0x0b1728,
          emissive: COL_CYAN,
          emissiveIntensity: 0.12,
          roughness: 0.22,
          metalness: 0.8
        })
      );
      mesh.position.set(x, 0, z);
      mesh.lookAt(0, 0, 0);
      mesh.userData = { bitIndex };

      const edge = new THREE.LineSegments(
        cellEdges,
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.5 })
      );
      mesh.add(edge);
      mesh.userData.edge = edge;
      group.add(mesh);
      this.xorBitCells.push(mesh);

      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x * 0.86, 0, z * 0.86),
          new THREE.Vector3(0, 0, 0)
        ]),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending })
      );
      group.add(beam);
      this.xorBitBeams.push(beam);
    }
    return group;
  }

  // OP-02: Modular Clock Torus & Carry-Arc Chamber
  buildCarryAssembly() {
    const group = new THREE.Group();

    this.carryClockRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.15, 0.04, 12, 72),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending })
    );
    group.add(this.carryClockRing);

    const tickGeo = new THREE.BoxGeometry(0.05, 0.22, 0.05);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const tick = new THREE.Mesh(
        tickGeo,
        new THREE.MeshBasicMaterial({ color: i === 0 ? COL_AMBER : COL_CYAN, transparent: true, opacity: 0.8 })
      );
      tick.position.set(Math.sin(a) * 2.15, Math.cos(a) * 2.15, 0);
      tick.rotation.z = -a;
      group.add(tick);
    }

    this.carryPrisms = [];
    this.carryArcs = [];
    const pGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.75, 6);
    for (let i = 0; i < 8; i++) {
      const bitIndex = 7 - i;
      const x = (i - 3.5) * 0.56;
      const prism = new THREE.Mesh(
        pGeo,
        new THREE.MeshStandardMaterial({
          color: 0x0a1526,
          emissive: COL_CYAN,
          emissiveIntensity: 0.18,
          roughness: 0.2,
          metalness: 0.8
        })
      );
      prism.position.set(x, 0, 0);
      prism.userData = { bitIndex };

      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(pGeo),
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.7 })
      );
      prism.add(wire);
      prism.userData.wire = wire;
      group.add(prism);
      this.carryPrisms.push(prism);
    }

    for (let i = 0; i < 7; i++) {
      const xRight = (7 - i - 3.5) * 0.56;
      const xLeft = (7 - (i + 1) - 3.5) * 0.56;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(xRight, 0.42, 0),
        new THREE.Vector3((xRight + xLeft) / 2, 1.15, 0.25),
        new THREE.Vector3(xLeft, 0.42, 0)
      );
      const arc = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
      );
      group.add(arc);
      this.carryArcs.push(arc);
    }

    const escCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-3.5 * 0.56, 0.42, 0),
      new THREE.Vector3(-2.6, 1.35, 0),
      new THREE.Vector3(-3.2, 1.9, 0)
    );
    this.carryEscapeArc = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(escCurve.getPoints(20)),
      new THREE.LineBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
    );
    group.add(this.carryEscapeArc);

    return group;
  }

  // OP-03: Real 3D Speck32/64 4-Stage ARX Core
  buildSpeckAssembly() {
    const group = new THREE.Group();

    const stageConfigs = [
      { x: -2.1, r: 1.25, sides: 6, color: COL_CYAN },
      { x: -0.75, r: 1.08, sides: 8, color: COL_AMBER },
      { x: 0.75, r: 1.18, sides: 6, color: COL_CRIMSON },
      { x: 2.1, r: 0.98, sides: 8, color: COL_CYAN }
    ];

    this.speckStages = [];
    stageConfigs.forEach(cfg => {
      const stageGroup = new THREE.Group();
      stageGroup.position.x = cfg.x;

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.r, 0.075, 6, cfg.sides),
        new THREE.MeshPhysicalMaterial({
          color: 0x071322,
          emissive: cfg.color,
          emissiveIntensity: 0.45,
          roughness: 0.2,
          metalness: 0.75,
          transparent: true,
          opacity: 0.9
        })
      );
      torus.rotation.y = Math.PI / 2;

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.TorusGeometry(cfg.r, 0.082, 6, cfg.sides)),
        new THREE.LineBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
      );
      edges.rotation.y = Math.PI / 2;

      stageGroup.add(torus, edges);
      stageGroup.userData = { torus, edges };
      group.add(stageGroup);
      this.speckStages.push(stageGroup);
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.62, 0);
    this.speckCrystal = new THREE.Mesh(
      crystalGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x0d1e30,
        emissive: COL_AMBER,
        emissiveIntensity: 0.65,
        roughness: 0.15,
        metalness: 0.8,
        flatShading: true
      })
    );
    this.speckCrystal.position.x = 0.75;
    this.speckCrystalWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(crystalGeo),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.speckCrystal.add(this.speckCrystalWire);
    group.add(this.speckCrystal);

    this.speckBeams = [];
    for (let i = 0; i < 9; i++) {
      const spread = (i - 4) * 0.14;
      const zSpread = Math.sin(i * 1.3) * 0.28;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.3, spread, zSpread),
        new THREE.Vector3(-0.75, spread * 0.45, zSpread * 0.4),
        new THREE.Vector3(0.75, spread * 0.12, zSpread * 0.1),
        new THREE.Vector3(3.3, spread * 0.75, -zSpread * 0.5)
      ]);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)),
        new THREE.LineBasicMaterial({
          color: i === 4 ? COL_AMBER : COL_CYAN,
          transparent: true,
          opacity: i === 4 ? 0.95 : 0.45,
          blending: THREE.AdditiveBlending
        })
      );
      group.add(line);
      this.speckBeams.push(line);
    }

    return group;
  }

  setMode(mode) {
    this.mode = mode;
    this.xorGroup.visible = mode === 'xor';
    this.carryGroup.visible = mode === 'carry';
    this.speckGroup.visible = mode === 'speck';
    this.breached = false;
    this.breachPulse = 0;

    if (mode === 'speck') {
      this.targetYaw = 0.52;
      this.targetPitch = 0.18;
      this.distance = 7.4;
    } else if (mode === 'carry') {
      this.targetYaw = 0.12;
      this.targetPitch = 0.16;
      this.distance = 6.9;
    } else {
      this.targetYaw = 0.42;
      this.targetPitch = 0.26;
      this.distance = 6.8;
    }
  }

  updateXorVisuals(maskByte, clarity, breached) {
    this.clarity = clarity;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : clarity > 0.5 ? COL_AMBER : COL_CYAN);

    this.xorBitCells.forEach((cell, idx) => {
      const bitIndex = cell.userData.bitIndex;
      const isOn = ((maskByte >>> bitIndex) & 1) === 1;
      cell.userData.targetY = isOn ? 0.42 : -0.15;
      cell.material.emissive.setHex(breached ? COL_EMERALD : isOn ? COL_CYAN : 0x0a1c2a);
      cell.material.emissiveIntensity = breached ? 1.1 : isOn ? 0.95 : 0.12;
      cell.userData.edge.material.color.setHex(breached ? COL_EMERALD : isOn ? COL_CYAN : COL_SLATE);
      cell.userData.edge.material.opacity = isOn ? 1.0 : 0.35;

      const beam = this.xorBitBeams[idx];
      beam.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
      beam.material.opacity = breached ? 0.95 : isOn ? 0.8 : 0.06;
    });

    const coreCol = breached ? COL_EMERALD : clarity > 0.5 ? COL_AMBER : COL_CYAN;
    this.xorCoreWire.material.color.setHex(coreCol);
    this.xorOuterRing.material.color.setHex(breached ? COL_EMERALD : COL_CYAN);
    this.xorInnerRing.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
  }

  updateCarryVisuals(probeBit, carriesMask, overflow, probability, breached) {
    this.clarity = probability;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached || probeBit === 7 ? COL_EMERALD : COL_AMBER);

    this.carryPrisms.forEach(prism => {
      const b = prism.userData.bitIndex;
      const isProbed = b === probeBit;
      const hasCarry = ((carriesMask >>> b) & 1) === 1;

      if (breached && isProbed) {
        prism.material.emissive.setHex(COL_EMERALD);
        prism.material.emissiveIntensity = 1.2;
        prism.userData.wire.material.color.setHex(COL_EMERALD);
        prism.userData.targetScaleY = 1.45;
      } else if (isProbed) {
        prism.material.emissive.setHex(COL_AMBER);
        prism.material.emissiveIntensity = 1.1;
        prism.userData.wire.material.color.setHex(COL_AMBER);
        prism.userData.targetScaleY = 1.38;
      } else if (hasCarry) {
        prism.material.emissive.setHex(COL_CRIMSON);
        prism.material.emissiveIntensity = 0.85;
        prism.userData.wire.material.color.setHex(COL_CRIMSON);
        prism.userData.targetScaleY = 1.18;
      } else {
        prism.material.emissive.setHex(COL_CYAN);
        prism.material.emissiveIntensity = 0.16;
        prism.userData.wire.material.color.setHex(COL_CYAN);
        prism.userData.targetScaleY = 0.92;
      }
    });

    this.carryArcs.forEach((arc, idx) => {
      const active = ((carriesMask >>> (idx + 1)) & 1) === 1;
      arc.material.opacity = active ? 0.98 : 0.05;
      arc.material.color.setHex(active ? COL_AMBER : COL_CYAN);
    });

    this.carryEscapeArc.material.opacity = (probeBit === 7 || overflow) ? 1.0 : 0.0;
    this.carryClockRing.material.color.setHex(breached || probeBit === 7 ? COL_EMERALD : COL_CYAN);
  }

  updateSpeckVisuals(clarity, breached, showDiffPulse = false) {
    this.clarity = clarity;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : showDiffPulse ? COL_AMBER : COL_CYAN);

    const keyStage = this.speckStages[2];
    const col = breached ? COL_EMERALD : showDiffPulse ? COL_AMBER : COL_CRIMSON;
    keyStage.userData.torus.material.emissive.setHex(col);
    keyStage.userData.edges.material.color.setHex(col);

    this.speckCrystal.material.emissive.setHex(breached ? COL_EMERALD : COL_AMBER);
    this.speckCrystalWire.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);

    this.speckBeams.forEach((b, i) => {
      if (breached) {
        b.material.color.setHex(i === 4 ? COL_EMERALD : COL_CYAN);
        b.material.opacity = i === 4 ? 1.0 : 0.72;
      } else {
        b.material.color.setHex(showDiffPulse || i === 4 ? COL_AMBER : COL_CYAN);
        b.material.opacity = showDiffPulse ? 0.9 : i === 4 ? 0.95 : 0.35;
      }
    });
  }

  triggerBreachFlash() {
    this.breachPulse = 1.0;
  }

  bindEvents() {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    dom.addEventListener('pointerdown', e => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      this.targetYaw -= (e.clientX - this.lastX) * 0.007;
      this.targetPitch = Math.max(-0.75, Math.min(0.95, this.targetPitch + (e.clientY - this.lastY) * 0.007));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container);
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  render(audioEnergy = 0) {
    this.time += 0.016;
    if (!this.dragging) this.targetYaw += 0.0022;

    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const r = this.distance;
    this.camera.position.x = Math.sin(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.position.y = Math.sin(this.pitch) * r;
    this.camera.position.z = Math.cos(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.lookAt(0, 0, 0);

    this.breachPulse *= 0.93;
    const glowScale = 4.6 + audioEnergy * 1.4 + this.breachPulse * 2.8;
    this.coreGlow.scale.set(glowScale, glowScale, 1);
    this.coreGlow.material.opacity = 0.28 + audioEnergy * 0.18 + this.breachPulse * 0.45;
    this.motes.rotation.y = this.time * 0.04;

    if (this.mode === 'xor') {
      this.xorCore.rotation.y = this.time * (this.breached ? 0.9 : 0.35);
      this.xorCore.rotation.x = Math.sin(this.time * 0.5) * 0.25;
      this.xorOuterRing.rotation.z = this.time * 0.55;
      this.xorInnerRing.rotation.z = this.time * (this.breached ? 0.55 : -0.7);
      this.xorBitCells.forEach(cell => {
        const ty = cell.userData.targetY ?? 0;
        cell.position.y += (ty - cell.position.y) * 0.14;
      });
    } else if (this.mode === 'carry') {
      this.carryClockRing.rotation.z = this.time * (this.breached ? 0.15 : 0.45);
      this.carryPrisms.forEach((p, idx) => {
        const s = p.userData.targetScaleY ?? 1;
        p.scale.y += (s - p.scale.y) * 0.14;
        p.rotation.y = this.time * 0.6 + idx * 0.3;
      });
    } else if (this.mode === 'speck') {
      this.speckStages.forEach((st, i) => {
        st.rotation.x = this.time * (i % 2 === 0 ? 0.45 : -0.38);
        const targetScale = (i === 2 && this.breached) ? 1.28 : 1.0;
        st.scale.x += (targetScale - st.scale.x) * 0.08;
        st.scale.y += (targetScale - st.scale.y) * 0.08;
        st.scale.z += (targetScale - st.scale.z) * 0.08;
      });
      this.speckCrystal.rotation.y = this.time * 0.9;
      this.speckCrystal.rotation.z = this.time * 0.5;
      const pulse = 1 + Math.sin(this.time * 3) * 0.05 + audioEnergy * 0.18;
      this.speckCrystal.scale.setScalar(this.breached ? pulse * 1.22 : pulse);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
