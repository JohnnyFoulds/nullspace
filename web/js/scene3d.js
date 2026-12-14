// NULLSPACE // 7-Scene Procedural Three.js Cryptographic Hologram Engine
// Pure core Three.js ESM (zero postprocessing bloat), InstancedMesh 16x16 Walsh Terrain (1 draw call),
// direct 3D raycasting, floating holographic plaques, photon streams, and breach shatter FX.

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
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.48)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.09)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function drawPlaqueText(ctx, w, h, text, colorHex) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(5, 12, 22, 0.88)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(6, 8, w - 12, h - 16, 10);
  ctx.fill();
  ctx.stroke();
  let fontSize = w < 280 ? 34 : 26;
  ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(text).width > w - 32 && fontSize > 14) {
    fontSize -= 1;
    ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
}

function createHologramPlaque(text, colorHex = '#00F0FF', scaleW = 1.15) {
  const isCompact = scaleW < 1.5;
  const c = document.createElement('canvas');
  c.width = isCompact ? 220 : 440;
  c.height = 92;
  const ctx = c.getContext('2d');
  drawPlaqueText(ctx, c.width, c.height, text, colorHex);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  sprite.scale.set(scaleW, scaleW * (c.height / c.width), 1);
  sprite.userData = { canvas: c, ctx, tex };
  return sprite;
}

function updateHologramPlaque(sprite, text, colorHex) {
  const { canvas, ctx, tex } = sprite.userData;
  drawPlaqueText(ctx, canvas.width, canvas.height, text, colorHex);
  tex.needsUpdate = true;
}

export class VaultScene3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.mode = 'xor'; // 'xor'|'stream'|'carry'|'speck'|'trail'|'bayes'|'walsh'|'daily'
    this.time = 0;
    this.clarity = 0;
    this.breached = false;
    this.breachPulse = 0;
    this.shockwaveT = 1.5;
    this.rainPulse = 0;
    this.walshSweepT = 1.5;

    this.targetYaw = 0.42;
    this.targetPitch = 0.26;
    this.yaw = 0.42;
    this.pitch = 0.26;
    this.distance = 6.8;
    this.autoOrbit = true;
    this.dragging = false;
    this.pointerMoved = false;
    this.downX = 0;
    this.downY = 0;
    this.lastX = 0;
    this.lastY = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-9, -9);
    this.hoveredMesh = null;
    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();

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
    this.scene.fog = new THREE.FogExp2(COL_BG, 0.045);

    const w = this.container.clientWidth || 640;
    const h = this.container.clientHeight || 400;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 90);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.container.appendChild(this.renderer.domElement);
  }

  initEnvironment() {
    this.scene.add(new THREE.AmbientLight(0x21385a, 2.0));

    const keyLight = new THREE.PointLight(COL_CYAN, 26, 26);
    keyLight.position.set(4, 5.5, 5);
    this.scene.add(keyLight);

    const amberLight = new THREE.PointLight(COL_AMBER, 20, 24);
    amberLight.position.set(-5, -1.5, 3.5);
    this.scene.add(amberLight);

    this.coreGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: COL_CYAN,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    this.coreGlow.scale.set(5.2, 5.2, 1);
    this.scene.add(this.coreGlow);

    const grid = new THREE.GridHelper(18, 28, 0x0e465c, 0x091926);
    grid.position.y = -2.15;
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    this.scene.add(grid);

    [1.6, 2.8, 4.2].forEach((rad, i) => {
      const rRing = new THREE.Mesh(
        new THREE.RingGeometry(rad - 0.014, rad, 72),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? COL_AMBER : COL_CYAN,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.14,
          blending: THREE.AdditiveBlending
        })
      );
      rRing.rotation.x = -Math.PI / 2;
      rRing.position.y = -2.13;
      this.scene.add(rRing);
    });

    this.frameCage = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(6.4, 4.1, 6.4)),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.13 })
    );
    this.scene.add(this.frameCage);

    this.shockwave = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.036, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
    );
    this.shockwave.rotation.x = Math.PI / 2;
    this.scene.add(this.shockwave);

    const moteCount = 180;
    const positions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 15;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 8.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.motes = new THREE.Points(
      moteGeo,
      new THREE.PointsMaterial({ color: COL_CYAN, size: 0.055, transparent: true, opacity: 0.52 })
    );
    this.scene.add(this.motes);
  }

  initAssemblies() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.xorGroup = this.buildXorAssembly();
    this.streamGroup = this.buildStreamAssembly();
    this.carryGroup = this.buildCarryAssembly();
    this.speckGroup = this.buildSpeckAssembly();
    this.trailGroup = this.buildTrailAssembly();
    this.bayesGroup = this.buildBayesAssembly();
    this.walshGroup = this.buildWalshAssembly();
    this.linearGroup = this.buildLinearAssembly();
    this.cpaGroup = this.buildCpaAssembly();
    this.latticeGroup = this.buildLatticeAssembly();
    this.bsgsGroup = this.buildBsgsAssembly();
    this.bellcoreGroup = this.buildBellcoreAssembly();
    this.auditGroup = this.buildAuditAssembly();
    this.ecbGroup = this.buildEcbAssembly();
    this.cbcGroup = this.buildCbcAssembly();
    this.ecdsaGroup = this.buildEcdsaAssembly();
    this.integralGroup = this.buildIntegralAssembly();
    this.pohligGroup = this.buildPohligAssembly();
    this.hastadGroup = this.buildHastadAssembly();
    this.timingGroup = this.buildTimingAssembly();
    this.lweGroup = this.buildLweAssembly();
    this.hnpGroup = this.buildHnpAssembly();
    this.eccGroup = this.buildEccAssembly();
    this.satGroup = this.buildSatTrailAssembly();
    this.leanGroup = this.buildLeanAssembly();
    this.mitmGroup = this.buildMitmAssembly();
    this.wienerGroup = this.buildWienerAssembly();
    this.bleichGroup = this.buildBleichAssembly();

    this.rootGroup.add(
      this.xorGroup,
      this.streamGroup,
      this.carryGroup,
      this.speckGroup,
      this.trailGroup,
      this.bayesGroup,
      this.walshGroup,
      this.linearGroup,
      this.cpaGroup,
      this.latticeGroup,
      this.bsgsGroup,
      this.bellcoreGroup,
      this.auditGroup,
      this.ecbGroup,
      this.cbcGroup,
      this.ecdsaGroup,
      this.integralGroup,
      this.pohligGroup,
      this.hastadGroup,
      this.timingGroup,
      this.lweGroup,
      this.hnpGroup,
      this.eccGroup,
      this.satGroup,
      this.leanGroup,
      this.mitmGroup,
      this.wienerGroup,
      this.bleichGroup
    );
  }

  // ===========================================================================
  // 1. OP-01: 8-bit XOR Bit-Prism Vault
  // ===========================================================================
  buildXorAssembly() {
    const group = new THREE.Group();

    const coreGeo = new THREE.IcosahedronGeometry(0.88, 1);
    this.xorCore = new THREE.Mesh(
      coreGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x071524, emissive: 0x004455, emissiveIntensity: 0.9, roughness: 0.16, metalness: 0.7, flatShading: true })
    );
    group.add(this.xorCore);

    this.xorCoreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
    );
    this.xorCore.add(this.xorCoreWire);

    this.xorOuterRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.032, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    this.xorOuterRing.rotation.x = Math.PI / 2;
    group.add(this.xorOuterRing);

    this.xorInnerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.028, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    this.xorInnerRing.rotation.x = Math.PI / 2;
    group.add(this.xorInnerRing);

    this.xorBitCells = [];
    this.xorBitBeams = [];
    this.xorPhotons = [];
    const cellGeo = new THREE.BoxGeometry(0.35, 0.62, 0.35);
    const cellEdges = new THREE.EdgesGeometry(cellGeo);
    const photonGeo = new THREE.SphereGeometry(0.065, 8, 8);

    for (let i = 0; i < 8; i++) {
      const bitIndex = 7 - i;
      const angle = ((i - 3.5) / 7) * Math.PI * 1.15;
      const radius = 2.42;
      const x = Math.sin(angle) * radius;
      const z = Math.cos(angle) * radius;

      const mesh = new THREE.Mesh(
        cellGeo,
        new THREE.MeshStandardMaterial({ color: 0x0b1728, emissive: COL_CYAN, emissiveIntensity: 0.14, roughness: 0.22, metalness: 0.8 })
      );
      mesh.position.set(x, 0, z);
      mesh.lookAt(0, 0, 0);
      mesh.userData = { pickable: true, kind: 'xor-bit', bitIndex, label: `BIT ${bitIndex} (+${1 << bitIndex}) · CLICK TO FLIP` };

      const edge = new THREE.LineSegments(cellEdges, new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55 }));
      mesh.add(edge);
      mesh.userData.edge = edge;

      const plaque = createHologramPlaque(`+${1 << bitIndex}`, '#00F0FF', 0.62);
      plaque.position.set(0, 0.54, 0);
      mesh.add(plaque);

      group.add(mesh);
      this.xorBitCells.push(mesh);

      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x * 0.88, 0, z * 0.88), new THREE.Vector3(0, 0, 0)]),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending })
      );
      group.add(beam);
      this.xorBitBeams.push(beam);

      const photon = new THREE.Mesh(
        photonGeo,
        new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      photon.userData = { start: new THREE.Vector3(x * 0.88, 0.35, z * 0.88), phase: i * 0.14, active: false };
      group.add(photon);
      this.xorPhotons.push(photon);
    }
    return group;
  }

  // ===========================================================================
  // 2. OP-02: 3D Twin-Helix Dual-Keystream Interleaver (Unwinds on Split!)
  // ===========================================================================
  buildStreamAssembly() {
    const group = new THREE.Group();
    this.streamCapsules = [];
    this.streamRungs = [];
    this.streamSplit = false;

    const capGeo = new THREE.OctahedronGeometry(0.22, 0);
    const capEdges = new THREE.EdgesGeometry(capGeo);

    for (let i = 0; i < 18; i++) {
      const isEven = i % 2 === 0;
      const laneIdx = Math.floor(i / 2); // 0..8
      const baseX = (laneIdx - 4) * 0.64;
      const col = isEven ? COL_CYAN : COL_AMBER;

      const mesh = new THREE.Mesh(
        capGeo,
        new THREE.MeshStandardMaterial({ color: 0x0a1626, emissive: col, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.8 })
      );
      const wire = new THREE.LineSegments(capEdges, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.85 }));
      mesh.add(wire);

      mesh.userData = {
        pickable: true,
        kind: 'stream-lane',
        lane: isEven ? 0 : 1,
        index: i,
        laneIdx,
        baseX,
        wire,
        label: isEven ? `EVEN STREAM (K0) · BYTE #${i} · CLICK TO FOCUS` : `ODD STREAM (K1) · BYTE #${i} · CLICK TO FOCUS`
      };
      group.add(mesh);
      this.streamCapsules.push(mesh);
    }

    // 9 Rung connectors linking even[k] <-> odd[k] pairs
    for (let k = 0; k < 9; k++) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
      );
      group.add(line);
      this.streamRungs.push(line);
    }

    this.streamPlaqueEven = createHologramPlaque('EVEN LANE · K0', '#00F0FF', 1.3);
    this.streamPlaqueEven.position.set(0, 1.5, 0);
    this.streamPlaqueOdd = createHologramPlaque('ODD LANE · K1', '#FFB020', 1.3);
    this.streamPlaqueOdd.position.set(0, -1.5, 0);
    group.add(this.streamPlaqueEven, this.streamPlaqueOdd);

    return group;
  }

  // ===========================================================================
  // 3. OP-03: Modular Clock Torus & Animated Carry-Spark Chamber
  // ===========================================================================
  buildCarryAssembly() {
    const group = new THREE.Group();

    this.carryClockRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.04, 12, 80),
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
      tick.position.set(Math.sin(a) * 2.25, Math.cos(a) * 2.25, 0);
      tick.rotation.z = -a;
      group.add(tick);
    }

    this.carryPrisms = [];
    this.carryArcs = [];
    this.carrySparkBeads = [];
    const pGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.78, 6);
    const beadGeo = new THREE.SphereGeometry(0.07, 8, 8);

    for (let i = 0; i < 8; i++) {
      const bitIndex = 7 - i;
      const x = (i - 3.5) * 0.58;
      const prism = new THREE.Mesh(
        pGeo,
        new THREE.MeshStandardMaterial({ color: 0x0a1526, emissive: COL_CYAN, emissiveIntensity: 0.18, roughness: 0.2, metalness: 0.8 })
      );
      prism.position.set(x, 0, 0);
      prism.userData = { pickable: true, kind: 'carry-bit', bitIndex, label: `PROBE b${bitIndex} (0x${(1 << bitIndex).toString(16).toUpperCase().padStart(2, '0')}) · CLICK TO TEST` };

      const wire = new THREE.LineSegments(new THREE.EdgesGeometry(pGeo), new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.75 }));
      prism.add(wire);
      prism.userData.wire = wire;

      const plaque = createHologramPlaque(`b${bitIndex}`, bitIndex === 7 ? '#10B981' : '#00F0FF', 0.52);
      plaque.position.set(0, -0.66, 0);
      prism.add(plaque);

      group.add(prism);
      this.carryPrisms.push(prism);
    }

    for (let i = 0; i < 7; i++) {
      const xRight = (7 - i - 3.5) * 0.58;
      const xLeft = (7 - (i + 1) - 3.5) * 0.58;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(xRight, 0.42, 0),
        new THREE.Vector3((xRight + xLeft) / 2, 1.22, 0.25),
        new THREE.Vector3(xLeft, 0.42, 0)
      );
      const arc = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
      );
      group.add(arc);
      this.carryArcs.push(arc);

      const bead = new THREE.Mesh(beadGeo, new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
      bead.userData = { curve, active: false, phase: i * 0.18 };
      group.add(bead);
      this.carrySparkBeads.push(bead);
    }

    this.carryEscapeCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-3.5 * 0.58, 0.42, 0),
      new THREE.Vector3(-2.65, 1.42, 0),
      new THREE.Vector3(-3.3, 2.05, 0)
    );
    this.carryEscapeArc = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(this.carryEscapeCurve.getPoints(24)),
      new THREE.LineBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
    );
    group.add(this.carryEscapeArc);

    this.carryEscapeBead = new THREE.Mesh(beadGeo, new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
    group.add(this.carryEscapeBead);

    this.carryMsbPlaque = createHologramPlaque('MSB ESCAPE · Pr=1.00', '#10B981', 1.9);
    this.carryMsbPlaque.position.set(0, -1.92, 0);
    this.carryMsbPlaque.visible = false;
    group.add(this.carryMsbPlaque);

    return group;
  }

  // ===========================================================================
  // 4. OP-04 & DAILY: Real 3D Speck32/64 4-Stage ARX Core + Shatter Shards
  // ===========================================================================
  buildSpeckAssembly() {
    const group = new THREE.Group();

    const stageConfigs = [
      { x: -2.15, r: 1.25, sides: 6, color: COL_CYAN, label: 'ROR 7', hex: '#00F0FF' },
      { x: -0.75, r: 1.08, sides: 8, color: COL_AMBER, label: 'ADD mod 2¹⁶', hex: '#FFB020' },
      { x: 0.75, r: 1.2, sides: 6, color: COL_CRIMSON, label: 'XOR k₀', hex: '#F43F5E' },
      { x: 2.15, r: 0.98, sides: 8, color: COL_CYAN, label: 'ROL 2', hex: '#00F0FF' }
    ];

    this.speckStages = [];
    stageConfigs.forEach(cfg => {
      const stageGroup = new THREE.Group();
      stageGroup.position.x = cfg.x;

      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.r, 0.075, 6, cfg.sides),
        new THREE.MeshPhysicalMaterial({ color: 0x071322, emissive: cfg.color, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.75, transparent: true, opacity: 0.9 })
      );
      torus.rotation.y = Math.PI / 2;

      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.TorusGeometry(cfg.r, 0.082, 6, cfg.sides)),
        new THREE.LineBasicMaterial({ color: cfg.color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
      );
      edges.rotation.y = Math.PI / 2;

      const plaque = createHologramPlaque(cfg.label, cfg.hex, 1.15);
      plaque.position.set(cfg.x, cfg.r + 0.36, 0);
      group.add(plaque);

      stageGroup.add(torus, edges);
      stageGroup.userData = { torus, edges, plaque };
      group.add(stageGroup);
      this.speckStages.push(stageGroup);
    });

    const crystalGeo = new THREE.OctahedronGeometry(0.62, 0);
    this.speckCrystal = new THREE.Mesh(
      crystalGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x0d1e30, emissive: COL_AMBER, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.8, flatShading: true })
    );
    this.speckCrystal.position.x = 0.75;
    this.speckCrystalWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(crystalGeo),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.speckCrystal.add(this.speckCrystalWire);
    group.add(this.speckCrystal);

    this.speckShards = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.16, 0);
    for (let i = 0; i < 14; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? COL_EMERALD : COL_CYAN, wireframe: i % 3 === 0, transparent: true, opacity: 0 })
      );
      const theta = (i / 14) * Math.PI * 2;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
      shard.userData = { dir: new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)), spin: 0.8 + (i % 4) * 0.45 };
      shard.position.set(0.75, 0, 0);
      group.add(shard);
      this.speckShards.push(shard);
    }

    this.speckBeams = [];
    this.speckPhotons = [];
    const pGeo = new THREE.SphereGeometry(0.055, 6, 6);
    for (let i = 0; i < 9; i++) {
      const spread = (i - 4) * 0.14;
      const zSpread = Math.sin(i * 1.3) * 0.28;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.4, spread, zSpread),
        new THREE.Vector3(-0.75, spread * 0.45, zSpread * 0.4),
        new THREE.Vector3(0.75, spread * 0.12, zSpread * 0.1),
        new THREE.Vector3(3.4, spread * 0.75, -zSpread * 0.5)
      ]);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)),
        new THREE.LineBasicMaterial({ color: i === 4 ? COL_AMBER : COL_CYAN, transparent: true, opacity: i === 4 ? 0.95 : 0.42, blending: THREE.AdditiveBlending })
      );
      group.add(line);
      this.speckBeams.push(line);

      for (let k = 0; k < 2; k++) {
        const pkt = new THREE.Mesh(
          pGeo,
          new THREE.MeshBasicMaterial({ color: i === 4 ? COL_AMBER : COL_CYAN, transparent: true, opacity: i === 4 ? 0.95 : 0.65, blending: THREE.AdditiveBlending })
        );
        pkt.userData = { curve, phase: (i * 0.13 + k * 0.5) % 1, speed: 0.28 + (i % 3) * 0.06, isCore: i === 4 };
        group.add(pkt);
        this.speckPhotons.push(pkt);
      }
    }
    return group;
  }

  // ===========================================================================
  // 5. OP-05: 3D Differential Likelihood Skyline (32 Clickable Towers)
  // ===========================================================================
  buildTrailAssembly() {
    const group = new THREE.Group();

    this.trailHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.03, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending })
    );
    this.trailHalo.rotation.x = Math.PI / 2;
    this.trailHalo.position.y = 1.95;
    group.add(this.trailHalo);

    this.trailTowers = [];
    this.trailBeams = [];
    const towerGeo = new THREE.BoxGeometry(0.19, 1.0, 0.19);
    towerGeo.translate(0, 0.5, 0);
    const towerEdgesGeo = new THREE.EdgesGeometry(towerGeo);

    for (let g = 0; g < 32; g++) {
      const t = (g - 15.5) / 15.5;
      const angle = t * Math.PI * 0.72;
      const radius = 2.65;
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius + 0.55;

      const tower = new THREE.Mesh(
        towerGeo,
        new THREE.MeshStandardMaterial({ color: 0x0a1829, emissive: COL_CYAN, emissiveIntensity: 0.3, roughness: 0.2, metalness: 0.8, transparent: true, opacity: 0.92 })
      );
      tower.position.set(x, -1.65, z);
      tower.lookAt(0, -1.65, 0.55);

      const wire = new THREE.LineSegments(towerEdgesGeo, new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.75 }));
      tower.add(wire);

      const kHex = '0x' + (((g << 9) | 0x0118) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
      tower.userData = { pickable: true, kind: 'trail-tower', index: g, kHex, label: `TOWER #${g} · k₁=${kHex} · CLICK TO INSPECT`, wire, targetHeight: 0.35 };
      group.add(tower);
      this.trailTowers.push(tower);

      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 1.95, z), new THREE.Vector3(x, -1.65, z)]),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
      );
      group.add(beam);
      this.trailBeams.push(beam);
    }

    this.trailReticle = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.022, 8, 32),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.trailReticle.rotation.x = Math.PI / 2;
    this.trailReticle.visible = false;
    group.add(this.trailReticle);

    this.trailLeaderPlaque = createHologramPlaque('AWAITING PAIRS', '#FFB020', 1.65);
    this.trailLeaderPlaque.position.set(0, 1.55, 0);
    group.add(this.trailLeaderPlaque);

    return group;
  }

  // ===========================================================================
  // 6. OP-06: 3D Holographic Bayesian Signal-vs-Noise Sphere (4-Round Speck!)
  // ===========================================================================
  buildBayesAssembly() {
    const group = new THREE.Group();

    // Wireframe celestial sphere
    const sphGeo = new THREE.SphereGeometry(1.95, 24, 16);
    this.bayesSphereWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(sphGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.14 })
    );
    group.add(this.bayesSphereWire);

    // Equator ring (Pr = 0.50 Random Noise Baseline)
    const eqRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.98, 0.02, 8, 72),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
    );
    eqRing.rotation.x = Math.PI / 2;
    group.add(eqRing);

    // North & South Pole rings (Pure Signal Bias Zones)
    [1.45, -1.45].forEach(y => {
      const pRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.28, 0.018, 8, 64),
        new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending })
      );
      pRing.rotation.x = Math.PI / 2;
      pRing.position.y = y;
      group.add(pRing);
    });

    // 16 Orbiting Bit-Satellites (Δy3[0..15] polarize to North/South on REAL Speck, stay flat on DECOY!)
    this.bayesSatellites = [];
    this.bayesSpokes = [];
    const satGeo = new THREE.OctahedronGeometry(0.14, 0);

    for (let b = 0; b < 16; b++) {
      const ang = (b / 16) * Math.PI * 2;
      const sat = new THREE.Mesh(
        satGeo,
        new THREE.MeshStandardMaterial({ color: 0x0b1a2e, emissive: COL_CYAN, emissiveIntensity: 0.7, roughness: 0.2, metalness: 0.7 })
      );
      sat.userData = { bit: b, angle: ang, targetY: 0, targetR: 1.95 };
      group.add(sat);
      this.bayesSatellites.push(sat);

      const spoke = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(ang) * 1.95, 0, Math.sin(ang) * 1.95)]),
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
      );
      group.add(spoke);
      this.bayesSpokes.push(spoke);
    }

    // 6 Clickable Outer Channel Selector Beacons (CH-01 .. CH-06)
    this.bayesChannelNodes = [];
    const chGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    for (let i = 0; i < 6; i++) {
      const ang = ((i - 2.5) / 5) * Math.PI * 0.95;
      const rad = 2.85;
      const node = new THREE.Mesh(
        chGeo,
        new THREE.MeshStandardMaterial({ color: 0x0a1828, emissive: COL_CYAN, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.8 })
      );
      node.position.set(Math.sin(ang) * rad, -1.45, Math.cos(ang) * rad * 0.75);
      node.userData = { pickable: true, kind: 'bayes-ch', index: i, label: `INSPECT CHANNEL CH-0${i + 1} · CLICK TO TUNE` };
      const p = createHologramPlaque(`CH-0${i + 1}`, '#00F0FF', 0.65);
      p.position.set(0, 0.35, 0);
      node.add(p);
      group.add(node);
      this.bayesChannelNodes.push(node);
    }

    this.bayesPlaque = createHologramPlaque('CH-01 · LLR SCAN', '#FFB020', 2.05);
    this.bayesPlaque.position.set(0, -2.05, 0.5);
    group.add(this.bayesPlaque);

    return group;
  }

  // ===========================================================================
  // 7. OP-07: 16x16 3D Holographic Walsh-Hadamard Spectral Wave Terrain (256 keys!)
  // ===========================================================================
  buildWalshAssembly() {
    const group = new THREE.Group();

    // Single InstancedMesh for all 256 (16x16) luminous holographic key pillars — 1 draw call!
    const geo = new THREE.BoxGeometry(0.21, 1.0, 0.21);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88
    });
    this.walshInstanced = new THREE.InstancedMesh(geo, mat, 256);
    this.walshHeights = new Float32Array(256).fill(0.25);
    this.walshTargetHeights = new Float32Array(256).fill(0.25);
    this.walshStage = 0;

    // Glowing 16x16 holographic matrix perimeter frame on floor
    const baseFrame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(5.15, 0.04, 5.15)),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
    );
    baseFrame.position.y = -1.66;
    group.add(baseFrame);

    for (let k = 0; k < 256; k++) {
      const row = (k >>> 4) & 0xf;
      const col = k & 0xf;
      const x = (col - 7.5) * 0.31;
      const z = (row - 7.5) * 0.31;
      this._dummy.position.set(x, -1.65, z);
      this._dummy.scale.set(1, 0.25, 1);
      this._dummy.updateMatrix();
      this.walshInstanced.setMatrixAt(k, this._dummy.matrix);
      this.walshInstanced.setColorAt(k, this._color.setHex(COL_CYAN));
    }
    this.walshInstanced.instanceMatrix.needsUpdate = true;
    this.walshInstanced.instanceColor.needsUpdate = true;
    group.add(this.walshInstanced);

    // Sweeping Holographic Transform Plane
    this.walshSweepPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    this.walshSweepPlane.rotation.x = Math.PI / 2;
    this.walshSweepPlane.position.y = -1.6;
    group.add(this.walshSweepPlane);

    // Seed 79500 Apex Reticle + Plaque over peak key 0xB3 (row 11, col 3)
    this.walshReticle = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.024, 8, 36),
      new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.walshReticle.rotation.x = Math.PI / 2;
    this.walshReticle.visible = false;
    group.add(this.walshReticle);

    this.walshPlaque = createHologramPlaque('STAGE 0 · RAW HISTOGRAM H', '#00F0FF', 2.25);
    this.walshPlaque.position.set(0, 1.65, 0);
    group.add(this.walshPlaque);

    return group;
  }

  // ===========================================================================
  // 8. OP-08: 16x16 3D Holographic Linear Approximation Matrix (Matsui LAT)
  // ===========================================================================
  buildLinearAssembly() {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(0.2, 1.0, 0.2);
    geo.translate(0, 0.5, 0);
    this.linearInstanced = new THREE.InstancedMesh(
      geo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }),
      256
    );
    this.linearHeights = new Float32Array(256).fill(0.15);
    this.linearTargets = new Float32Array(256).fill(0.15);

    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(5.15, 0.04, 5.15)),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending })
    );
    frame.position.y = -1.66;
    group.add(frame, this.linearInstanced);

    this.linearReticle = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.024, 8, 32),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.linearReticle.rotation.x = Math.PI / 2;
    group.add(this.linearReticle);

    this.linearPlaque = createHologramPlaque('LAT[0x3][0x7] · +6/16', '#FFB020', 2.05);
    this.linearPlaque.position.set(0, 1.6, 0);
    group.add(this.linearPlaque);
    return group;
  }

  // ===========================================================================
  // 9. OP-09: 3D Layered Power-Trace Waterfall + 64-Key Pearson CPA Sonar Array
  // ===========================================================================
  buildCpaAssembly() {
    const group = new THREE.Group();

    // 6 suspended glowing 3D power-trace waveforms in the background
    this.cpaTraces = [];
    for (let t = 0; t < 6; t++) {
      const pts = [];
      const z = -1.8 + t * 0.36;
      for (let i = 0; i < 48; i++) {
        const x = (i - 23.5) * 0.14;
        pts.push(new THREE.Vector3(x, -0.4 + Math.sin(i * 0.65 + t * 1.4) * 0.28, z));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: t === 3 ? COL_AMBER : COL_CYAN,
          transparent: true,
          opacity: t === 3 ? 0.85 : 0.35,
          blending: THREE.AdditiveBlending
        })
      );
      group.add(line);
      this.cpaTraces.push(line);
    }

    // 64 Pearson correlation sonar columns along the foreground
    const barGeo = new THREE.BoxGeometry(0.085, 1.0, 0.14);
    barGeo.translate(0, 0.5, 0);
    this.cpaInstanced = new THREE.InstancedMesh(
      barGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
      64
    );
    this.cpaHeights = new Float32Array(64).fill(0.18);
    this.cpaTargets = new Float32Array(64).fill(0.18);
    for (let k = 0; k < 64; k++) {
      this._dummy.position.set((k - 31.5) * 0.105, -1.65, 1.05);
      this._dummy.scale.set(1, 0.18, 1);
      this._dummy.updateMatrix();
      this.cpaInstanced.setMatrixAt(k, this._dummy.matrix);
      this.cpaInstanced.setColorAt(k, this._color.setHex(0x0ea5c6));
    }
    this.cpaInstanced.instanceMatrix.needsUpdate = true;
    this.cpaInstanced.instanceColor.needsUpdate = true;
    group.add(this.cpaInstanced);

    this.cpaReticle = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.022, 8, 32),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.cpaReticle.rotation.x = Math.PI / 2;
    this.cpaReticle.visible = false;
    group.add(this.cpaReticle);

    this.cpaPlaque = createHologramPlaque('AWAITING CPA CORRELATION', '#00F0FF', 2.2);
    this.cpaPlaque.position.set(0, 1.5, 0.6);
    group.add(this.cpaPlaque);

    return group;
  }

  // ===========================================================================
  // 10. OP-10: 3D Sheared Holographic Crystal Lattice (LLL Basis Collapse!)
  // ===========================================================================
  buildLatticeAssembly() {
    const group = new THREE.Group();

    // Central vault core inside lattice
    const coreGeo = new THREE.IcosahedronGeometry(0.55, 0);
    this.latCore = new THREE.Mesh(
      coreGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x091626, emissive: COL_CYAN, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.8, flatShading: true })
    );
    this.latCoreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    this.latCore.add(this.latCoreWire);
    group.add(this.latCore);

    // 25 glowing lattice grid nodes (5x5 around origin)
    const dotGeo = new THREE.SphereGeometry(0.065, 8, 8);
    this.latDots = new THREE.InstancedMesh(
      dotGeo,
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.78 }),
      25
    );
    group.add(this.latDots);

    // Fundamental parallelogram wireframe
    const paraGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()
    ]);
    this.latParaLine = new THREE.Line(
      paraGeo,
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending })
    );
    group.add(this.latParaLine);

    // Blazing Basis Vector Arrows b1 (Cyan) & b2 (Amber)
    this.latArrow1 = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0), 2.0, COL_CYAN, 0.28, 0.16);
    this.latArrow2 = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0), 2.0, COL_AMBER, 0.28, 0.16);
    group.add(this.latArrow1, this.latArrow2);

    this.latPlaque = createHologramPlaque('ANGLE: 0.0° · SHEARED', '#FFB020', 2.2);
    this.latPlaque.position.set(0, 1.85, 0);
    group.add(this.latPlaque);

    return group;
  }

  // ===========================================================================
  // 11. OP-11: 3D Modular Orbital Interferometer (Shanks BSGS in Z*_97)
  // ===========================================================================
  buildBsgsAssembly() {
    const group = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.25, 0.025, 10, 97),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    // 97 residue nodes around the modular ring
    const nGeo = new THREE.SphereGeometry(0.055, 6, 6);
    this.bsgsNodes = new THREE.InstancedMesh(nGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 97);
    for (let k = 0; k < 97; k++) {
      const th = (k / 97) * Math.PI * 2;
      this._dummy.position.set(Math.cos(th) * 2.25, 0, Math.sin(th) * 2.25);
      this._dummy.scale.setScalar(1);
      this._dummy.updateMatrix();
      this.bsgsNodes.setMatrixAt(k, this._dummy.matrix);
      this.bsgsNodes.setColorAt(k, this._color.setHex(0x0d4f6b));
    }
    this.bsgsNodes.instanceMatrix.needsUpdate = true;
    this.bsgsNodes.instanceColor.needsUpdate = true;
    group.add(this.bsgsNodes);

    // Dynamic baby-step & giant-step chord lines
    this.bsgsBabyLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    this.bsgsGiantLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    group.add(this.bsgsBabyLine, this.bsgsGiantLine);

    this.bsgsHitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.025, 8, 32),
      new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.bsgsHitRing.rotation.x = Math.PI / 2;
    this.bsgsHitRing.visible = false;
    group.add(this.bsgsHitRing);

    this.bsgsPlaque = createHologramPlaque('5^x ≡ 68 (mod 97)', '#00F0FF', 2.2);
    this.bsgsPlaque.position.set(0, 1.55, 0);
    group.add(this.bsgsPlaque);
    return group;
  }

  // ===========================================================================
  // 12. OP-12: 3D Twin-Branch CRT-RSA Core & Glitch Fault Cleaver
  // ===========================================================================
  buildBellcoreAssembly() {
    const group = new THREE.Group();
    const halfGeo = new THREE.OctahedronGeometry(0.95, 1);

    this.bcCrystalP = new THREE.Mesh(
      halfGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x071a2b, emissive: COL_CYAN, emissiveIntensity: 0.65, roughness: 0.16, metalness: 0.78, flatShading: true })
    );
    this.bcWireP = new THREE.LineSegments(new THREE.WireframeGeometry(halfGeo), new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
    this.bcCrystalP.add(this.bcWireP);

    this.bcCrystalQ = new THREE.Mesh(
      halfGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x220a14, emissive: COL_CRIMSON, emissiveIntensity: 0.72, roughness: 0.16, metalness: 0.78, flatShading: true })
    );
    this.bcWireQ = new THREE.LineSegments(new THREE.WireframeGeometry(halfGeo), new THREE.LineBasicMaterial({ color: COL_CRIMSON, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending }));
    this.bcCrystalQ.add(this.bcWireQ);

    // Outer N = p*q containment ring
    this.bcRingN = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.03, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending })
    );
    this.bcRingN.rotation.x = Math.PI / 2;

    // Glitch lightning bolt striking the mod-q branch
    this.bcGlitchBolt = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(2.8, 1.9, 0), new THREE.Vector3(1.9, 1.1, 0.2),
        new THREE.Vector3(2.1, 0.5, -0.15), new THREE.Vector3(0.9, 0.1, 0)
      ]),
      new THREE.LineBasicMaterial({ color: COL_CRIMSON, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );

    this.bcPlaqueP = createHologramPlaque('BRANCH mod p (INTACT)', '#00F0FF', 1.65);
    this.bcPlaqueP.position.set(-1.5, 1.45, 0);
    this.bcPlaqueQ = createHologramPlaque('BRANCH mod q (GLITCHED!)', '#F43F5E', 1.75);
    this.bcPlaqueQ.position.set(1.5, 1.45, 0);

    group.add(this.bcCrystalP, this.bcCrystalQ, this.bcRingN, this.bcGlitchBolt, this.bcPlaqueP, this.bcPlaqueQ);
    return group;
  }

  // ===========================================================================
  // 13. OP-13: 3D Paper Audit — Claimed Model vs Measured Reality Discrepancy
  // ===========================================================================
  buildAuditAssembly() {
    const group = new THREE.Group();
    const barGeo = new THREE.BoxGeometry(0.36, 1.0, 0.36);
    barGeo.translate(0, 0.5, 0);

    this.auditClaimedBars = [];
    this.auditRealBars = [];
    for (let r = 0; r < 8; r++) {
      const x = (r - 3.5) * 0.68;

      // Back row: Rival Paper's Claimed Model (Crimson wireframe)
      const cBar = new THREE.Mesh(
        barGeo,
        new THREE.MeshBasicMaterial({ color: COL_CRIMSON, wireframe: true, transparent: true, opacity: 0.8 })
      );
      cBar.position.set(x, -1.65, -0.55);
      cBar.scale.y = r === 0 ? 3.1 : 0.08;
      group.add(cBar);
      this.auditClaimedBars.push(cBar);

      // Front row: Empirical Measured Reality (Luminous Cyan / Emerald)
      const rBar = new THREE.Mesh(
        barGeo,
        new THREE.MeshBasicMaterial({ color: r === 0 ? COL_EMERALD : COL_CYAN, transparent: true, opacity: 0.88 })
      );
      rBar.position.set(x, -1.65, 0.45);
      rBar.scale.y = 0.12;
      rBar.userData = { targetH: 0.12 };
      group.add(rBar);
      this.auditRealBars.push(rBar);

      const lbl = createHologramPlaque(`run=${r}`, r === 0 ? '#10B981' : '#00F0FF', 0.62);
      lbl.position.set(x, -1.92, 0.95);
      group.add(lbl);
    }

    this.auditPlaque = createHologramPlaque('RIVAL CLAIM: 100% vs REALITY', '#F43F5E', 2.45);
    this.auditPlaque.position.set(0, 1.65, 0);
    group.add(this.auditPlaque);

    return group;
  }

  // ===========================================================================
  // 14. OP-14: 4x4 3D Holographic ECB Block-Grid (Exposes Hidden '7' Silhouette!)
  // ===========================================================================
  buildEcbAssembly() {
    const group = new THREE.Group();
    this.ecbTiles = [];
    const tileGeo = new THREE.BoxGeometry(0.76, 0.76, 0.24);
    const tileEdges = new THREE.EdgesGeometry(tileGeo);

    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / 4);
      const c = i % 4;
      const x = (c - 1.5) * 0.86;
      const y = (1.5 - r) * 0.84 - 0.08;

      const mesh = new THREE.Mesh(
        tileGeo,
        new THREE.MeshStandardMaterial({ color: 0x0b1628, emissive: COL_CYAN, emissiveIntensity: 0.2, roughness: 0.2, metalness: 0.8 })
      );
      mesh.position.set(x, y, 0);
      const wire = new THREE.LineSegments(tileEdges, new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.65 }));
      mesh.add(wire);
      mesh.userData = { wire, targetZ: 0, pickable: true, kind: 'ecb-tile', index: i, label: `ECB BLOCK #${i} · CLICK TO CLUSTER` };
      group.add(mesh);
      this.ecbTiles.push(mesh);
    }

    this.ecbPlaque = createHologramPlaque('16 ECB BLOCKS · UNCLUSTERED', '#00F0FF', 2.35);
    this.ecbPlaque.position.set(0, -2.02, 0);
    group.add(this.ecbPlaque);
    return group;
  }

  // ===========================================================================
  // 15. OP-15: 3D Cascading CBC Padding Oracle Block-Chain
  // ===========================================================================
  buildCbcAssembly() {
    const group = new THREE.Group();
    this.cbcLanes = [];
    const blkGeo = new THREE.BoxGeometry(0.68, 0.42, 0.42);
    const blkEdges = new THREE.EdgesGeometry(blkGeo);

    for (let pos = 0; pos < 4; pos++) {
      const x = (pos - 1.5) * 1.15;
      // Top: IV byte, Middle: Intermediate D_K(C1), Bottom: Recovered Plaintext
      const ivBox = new THREE.Mesh(blkGeo, new THREE.MeshStandardMaterial({ color: 0x091626, emissive: COL_CYAN, emissiveIntensity: 0.35, roughness: 0.2, metalness: 0.8 }));
      ivBox.position.set(x, 1.05, 0);
      ivBox.add(new THREE.LineSegments(blkEdges, new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.85 })));

      const interBox = new THREE.Mesh(blkGeo, new THREE.MeshStandardMaterial({ color: 0x101828, emissive: COL_AMBER, emissiveIntensity: 0.2, roughness: 0.2, metalness: 0.8 }));
      interBox.position.set(x, 0, 0);
      const interWire = new THREE.LineSegments(blkEdges, new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.65 }));
      interBox.add(interWire);

      const ptBox = new THREE.Mesh(blkGeo, new THREE.MeshStandardMaterial({ color: 0x081a18, emissive: COL_EMERALD, emissiveIntensity: 0.1, roughness: 0.2, metalness: 0.8 }));
      ptBox.position.set(x, -1.05, 0);
      const ptWire = new THREE.LineSegments(blkEdges, new THREE.LineBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.45 }));
      ptBox.add(ptWire);

      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0.82, 0), new THREE.Vector3(x, -0.82, 0)]),
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
      );

      const lbl = createHologramPlaque(`BYTE ${pos}`, '#00F0FF', 0.72);
      lbl.position.set(x, 1.52, 0);

      group.add(ivBox, interBox, ptBox, line, lbl);
      this.cbcLanes.push({ ivBox, interBox, interWire, ptBox, ptWire, line, lbl });
    }

    this.cbcPlaque = createHologramPlaque('PKCS#7 PADDING ORACLE READY', '#FFB020', 2.4);
    this.cbcPlaque.position.set(0, -1.8, 0);
    group.add(this.cbcPlaque);
    return group;
  }

  // ===========================================================================
  // 16. OP-17: 3D Dual-Signature Intersection Chamber (ECDSA Nonce Reuse!)
  // ===========================================================================
  buildEcdsaAssembly() {
    const group = new THREE.Group();
    const planeGeo = new THREE.PlaneGeometry(3.6, 2.4, 8, 6);

    this.ecPlane1 = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    this.ecPlane1.add(new THREE.LineSegments(new THREE.WireframeGeometry(planeGeo), new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.65 })));
    this.ecPlane1.rotation.y = 0.55;

    this.ecPlane2 = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.18, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    this.ecPlane2.add(new THREE.LineSegments(new THREE.WireframeGeometry(planeGeo), new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.65 })));
    this.ecPlane2.rotation.y = -0.55;

    // Intersection spine beam where both signature planes collide!
    this.ecSpine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 3.0, 12),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );

    this.ecKeyNode = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x0a1c28, emissive: COL_AMBER, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.8, flatShading: true })
    );

    this.ecPlaque = createHologramPlaque('REUSED r = 3812 · 2 EQ / 2 UNKNOWNS', '#FFB020', 2.5);
    this.ecPlaque.position.set(0, 1.75, 0);

    group.add(this.ecPlane1, this.ecPlane2, this.ecSpine, this.ecKeyNode, this.ecPlaque);
    return group;
  }

  // ===========================================================================
  // 17. OP-18: 3D Integral ALL-Set Zero-Sum Cancellation Chamber (4 Chips)
  // ===========================================================================
  buildIntegralAssembly() {
    const group = new THREE.Group();
    this.intChips = [];
    const chipGeo = new THREE.BoxGeometry(0.85, 0.85, 0.85);
    const chipEdges = new THREE.EdgesGeometry(chipGeo);

    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.38;
      const mesh = new THREE.Mesh(
        chipGeo,
        new THREE.MeshStandardMaterial({ color: 0x0a1728, emissive: COL_CYAN, emissiveIntensity: 0.3, roughness: 0.2, metalness: 0.8 })
      );
      mesh.position.set(x, 0, 0);
      const wire = new THREE.LineSegments(chipEdges, new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.8 }));
      mesh.add(wire);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.02, 8, 36),
        new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      mesh.add(ring);

      const lbl = createHologramPlaque(`CHIP ${String.fromCharCode(65 + i)}`, '#00F0FF', 1.15);
      lbl.position.set(x, 1.08, 0);
      mesh.userData = { pickable: true, kind: 'integral-chip', index: i, label: `CHIP-${String.fromCharCode(65 + i)} · CLICK TO SATURATE ALL-SET` };

      group.add(mesh, lbl);
      this.intChips.push({ mesh, wire, ring, lbl });
    }

    this.intPlaque = createHologramPlaque('16-INPUT ALL-SET INTEGRAL PROBE', '#00F0FF', 2.45);
    this.intPlaque.position.set(0, -1.55, 0);
    group.add(this.intPlaque);
    return group;
  }

  // ===========================================================================
  // 18. OP-19: 3D Concentric Planetary CRT Gears (Pohlig-Hellman mod 2,3,5,7)
  // ===========================================================================
  buildPohligAssembly() {
    const group = new THREE.Group();
    this.phRings = [];
    const mods = [2, 3, 5, 7];
    const radii = [0.78, 1.25, 1.72, 2.2];

    mods.forEach((m, idx) => {
      const holder = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radii[idx], 0.036, 10, 48),
        new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
      );
      ring.rotation.x = Math.PI / 2;
      holder.add(ring);

      const notch = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshBasicMaterial({ color: COL_AMBER })
      );
      notch.position.set(radii[idx], 0, 0);
      ring.userData = { pickable: true, kind: 'pohlig-gear', index: idx, label: `GEAR mod ${m} · CLICK TO CRACK SUB-ORBIT` };
      holder.add(notch);

      holder.position.y = (idx - 1.5) * 0.34;
      group.add(holder);
      this.phRings.push({ holder, ring, notch, mod: m, locked: false, targetAngle: 0 });
    });

    this.phCore = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 2.2, 12),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending })
    );
    group.add(this.phCore);

    this.phPlaque = createHologramPlaque('p-1 = 2 × 3 × 5 × 7 (SMOOTH!)', '#00F0FF', 2.45);
    this.phPlaque.position.set(0, 1.72, 0);
    group.add(this.phPlaque);
    return group;
  }

  // ===========================================================================
  // 19. OP-20: 3D Triple-Prism CRT Broadcast Convergence (Hastad RSA e=3)
  // ===========================================================================
  buildHastadAssembly() {
    const group = new THREE.Group();
    this.hsPrisms = [];
    this.hsBeams = [];
    const cols = [COL_CYAN, COL_AMBER, 0xa78bfa];
    const labels = ['N₁ = 1927', 'N₂ = 3127', 'N₃ = 5893'];

    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(ang) * 2.15;
      const pz = Math.sin(ang) * 2.15;
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.95, 4),
        new THREE.MeshPhysicalMaterial({ color: 0x0b1628, emissive: cols[i], emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.8, flatShading: true })
      );
      mesh.position.set(px, 0, pz);
      group.add(mesh);

      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(px, 0, pz), new THREE.Vector3(0, 0, 0)]),
        new THREE.LineBasicMaterial({ color: cols[i], transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
      );
      group.add(beam);

      const lbl = createHologramPlaque(labels[i], i === 0 ? '#00F0FF' : i === 1 ? '#FFB020' : '#A78BFA', 1.45);
      lbl.position.set(px, 0.96, pz);
      group.add(lbl);

      this.hsPrisms.push(mesh);
      this.hsBeams.push(beam);
    }

    this.hsCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.62, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x081a24, emissive: COL_AMBER, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.8, flatShading: true })
    );
    this.hsCoreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.65, 0)),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    this.hsCore.add(this.hsCoreWire);
    group.add(this.hsCore);

    this.hsPlaque = createHologramPlaque('3× RSA (e=3) BROADCAST INTERCEPT', '#FFB020', 2.5);
    this.hsPlaque.position.set(0, -1.96, 0);
    group.add(this.hsPlaque);
    return group;
  }

  // ===========================================================================
  // 20. OP-21: 3D 16-Column Live Microsecond Timing Histogram (Timing Side-Channel)
  // ===========================================================================
  buildTimingAssembly() {
    const group = new THREE.Group();
    const barGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
    barGeo.translate(0, 0.5, 0);
    this.tmInstanced = new THREE.InstancedMesh(
      barGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
      16
    );
    this.tmHeights = new Float32Array(16).fill(0.28);
    this.tmTargets = new Float32Array(16).fill(0.28);
    for (let i = 0; i < 16; i++) {
      this._dummy.position.set((i - 7.5) * 0.34, -1.35, 0);
      this._dummy.scale.set(1, 0.28, 1);
      this._dummy.updateMatrix();
      this.tmInstanced.setMatrixAt(i, this._dummy.matrix);
      this.tmInstanced.setColorAt(i, this._color.setHex(COL_CYAN));
    }
    this.tmInstanced.instanceMatrix.needsUpdate = true;
    this.tmInstanced.instanceColor.needsUpdate = true;
    group.add(this.tmInstanced);

    this.tmSlots = [];
    for (let s = 0; s < 4; s++) {
      const lbl = createHologramPlaque('?', '#00F0FF', 1.25);
      lbl.position.set((s - 1.5) * 1.22, 1.36, 0);
      group.add(lbl);
      this.tmSlots.push(lbl);
    }

    this.tmPlaque = createHologramPlaque('CHRONOMETER READY · +22 µs PER MATCH', '#00F0FF', 2.5);
    this.tmPlaque.position.set(0, -1.85, 0);
    group.add(this.tmPlaque);
    return group;
  }

  // ===========================================================================
  // 21. OP-22: 3D Post-Quantum LWE Noisy Hyperplane Cloud (mod 97)
  // ===========================================================================
  buildLweAssembly() {
    const group = new THREE.Group();
    const planeGeo = new THREE.PlaneGeometry(4.4, 4.4, 10, 10);
    this.lwePlane = new THREE.Mesh(
      planeGeo,
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
    );
    this.lwePlaneWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(planeGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.45 })
    );
    this.lwePlane.add(this.lwePlaneWire);
    this.lwePlane.rotation.x = -Math.PI / 2;
    group.add(this.lwePlane);

    this.lweDots = [];
    this.lweStems = [];
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const rad = 0.85 + (i % 3) * 0.58;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const dot = new THREE.Mesh(
        dotGeo,
        new THREE.MeshBasicMaterial({ color: COL_AMBER })
      );
      dot.position.set(x, 0.9 * (i % 2 === 0 ? 1 : -1), z);
      dot.userData = { targetY: dot.position.y };
      group.add(dot);

      const stem = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0, z), new THREE.Vector3(x, dot.position.y, z)]),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.65 })
      );
      group.add(stem);
      this.lweDots.push(dot);
      this.lweStems.push(stem);
    }

    this.lwePlaque = createHologramPlaque('LWE NOISE CLOUD · 12 SAMPLES mod 97', '#FFB020', 2.55);
    this.lwePlaque.position.set(0, -1.82, 0);
    group.add(this.lwePlaque);
    return group;
  }

  // ===========================================================================
  // 22. OP-23: 3D 6D-LLL Tesseract Hypercube Projection (Biased-Nonce ECDSA HNP)
  // ===========================================================================
  buildHnpAssembly() {
    const group = new THREE.Group();
    const outerGeo = new THREE.BoxGeometry(2.5, 2.5, 2.5);
    const innerGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);
    this.hnpOuter = new THREE.LineSegments(
      new THREE.EdgesGeometry(outerGeo),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
    );
    this.hnpInner = new THREE.Mesh(
      innerGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x0a1c28, emissive: COL_CYAN, emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.8, flatShading: true })
    );
    this.hnpInnerWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(innerGeo),
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    this.hnpInner.add(this.hnpInnerWire);

    // 8 tesseract struts connecting outer corners to inner corners
    const strutPts = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      strutPts.push(new THREE.Vector3(sx * 1.25, sy * 1.25, sz * 1.25), new THREE.Vector3(sx * 0.575, sy * 0.575, sz * 0.575));
    }
    this.hnpStruts = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(strutPts),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );

    // Short-vector axis blazing through the tesseract once LLL collapses shear
    this.hnpVector = new THREE.ArrowHelper(new THREE.Vector3(0.6, 0.7, 0.4).normalize(), new THREE.Vector3(-1.3, -1.2, -0.8), 2.9, COL_EMERALD, 0.34, 0.18);
    this.hnpVector.visible = false;

    this.hnpPlaque = createHologramPlaque('6×6 HNP LATTICE · 4 BIASED NONCES', '#FFB020', 2.55);
    this.hnpPlaque.position.set(0, -1.92, 0);

    group.add(this.hnpOuter, this.hnpInner, this.hnpStruts, this.hnpVector, this.hnpPlaque);
    return group;
  }

  // ===========================================================================
  // 23. OP-24: 3D Elliptic Curve F_101 + 3 Clickable Invalid-Curve Rings
  // ===========================================================================
  buildEccAssembly() {
    const group = new THREE.Group();
    // Main curve torus E: y^2 = x^3 + 2x + 44 (mod 101), prime order 109
    this.eccMain = new THREE.Mesh(
      new THREE.TorusGeometry(1.75, 0.04, 12, 72),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending })
    );
    this.eccMain.rotation.x = Math.PI / 2;
    group.add(this.eccMain);

    this.eccOrbits = [];
    const specs = [
      { ord: 3, x: -1.65, col: COL_AMBER, tilt: 0.55 },
      { ord: 5, x: 0, col: 0xa78bfa, tilt: -0.45 },
      { ord: 7, x: 1.65, col: COL_CRIMSON, tilt: 0.65 }
    ];
    specs.forEach((sp, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.68, 0.036, 10, 36),
        new THREE.MeshBasicMaterial({ color: sp.col, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      ring.position.set(sp.x, 0, 0);
      ring.rotation.x = sp.tilt;
      ring.userData = { pickable: true, kind: 'ecc-orbit', index: idx, label: `INVALID CURVE (ord=${sp.ord}) · CLICK TO CONFINE` };

      const lbl = createHologramPlaque(`ord=${sp.ord}`, '#FFB020', 0.92);
      lbl.position.set(sp.x, 1.05, 0);
      group.add(ring, lbl);
      this.eccOrbits.push({ ring, lbl, ord: sp.ord, locked: false });
    });

    this.eccPlaque = createHologramPlaque('ECDH y²=x³+2x+44 (mod 101) · NO CHECK', '#00F0FF', 2.6);
    this.eccPlaque.position.set(0, -1.78, 0);
    group.add(this.eccPlaque);
    return group;
  }

  // ===========================================================================
  // 24. OP-25: 3D 16-Bit Lipmaa-Moriai Automated SAT Differential Trail Searcher
  // ===========================================================================
  buildSatTrailAssembly() {
    const group = new THREE.Group();
    this.satColumns = [];
    const geo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
    geo.translate(0, 0.5, 0);

    for (let b = 0; b < 16; b++) {
      const x = (b - 7.5) * 0.34;
      const mat = new THREE.MeshStandardMaterial({ color: 0x0b1628, emissive: COL_CYAN, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.78 });
      const bar = new THREE.Mesh(geo, mat);
      bar.position.set(x, -1.35, 0);
      bar.scale.y = 0.3;
      bar.userData = { pickable: true, kind: 'sat-bit', bitIdx: b, targetH: 0.3, label: `BIT b${b} (0x${(1 << b).toString(16).toUpperCase().padStart(4, '0')}) · CLICK TO TEST 3R WEIGHT` };
      group.add(bar);
      this.satColumns.push(bar);
    }

    this.satReticle = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.025, 8, 32),
      new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
    );
    this.satReticle.rotation.x = Math.PI / 2;
    this.satReticle.visible = false;
    group.add(this.satReticle);

    this.satPlaque = createHologramPlaque('SAT TRAIL SEARCH · 16 SINGLE-BIT INPUTS', '#00F0FF', 2.6);
    this.satPlaque.position.set(0, -1.85, 0);
    group.add(this.satPlaque);
    return group;
  }

  // ===========================================================================
  // 25. OP-26: 3D Formal Proof Monolith (3 Platonic Lean 4 Q.E.D. Crystals)
  // ===========================================================================
  buildLeanAssembly() {
    const group = new THREE.Group();
    const geos = [
      new THREE.TetrahedronGeometry(0.62),
      new THREE.OctahedronGeometry(0.62),
      new THREE.DodecahedronGeometry(0.58)
    ];
    const names = ['PAIR-FOLD', 'TWIN-KEY', 'FWHT CONV'];
    this.leanCrystals = [];

    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.85;
      const mesh = new THREE.Mesh(
        geos[i],
        new THREE.MeshPhysicalMaterial({ color: 0x091626, emissive: COL_CYAN, emissiveIntensity: 0.38, roughness: 0.14, metalness: 0.85, flatShading: true })
      );
      mesh.position.set(x, 0.05, 0);
      const wire = new THREE.LineSegments(
        new THREE.WireframeGeometry(geos[i]),
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      mesh.add(wire);
      mesh.userData = { pickable: true, kind: 'lean-lemma', index: i, label: `LEMMA ${i + 1}: ${names[i]} · CLICK TO AUDIT` };

      const lbl = createHologramPlaque(names[i], '#00F0FF', 1.25);
      lbl.position.set(x, 1.15, 0);
      group.add(mesh, lbl);
      this.leanCrystals.push({ mesh, wire, lbl, name: names[i] });
    }

    this.leanHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.025, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );
    this.leanHalo.rotation.x = Math.PI / 2;
    group.add(this.leanHalo);

    this.leanPlaque = createHologramPlaque('PAPER 2 // LEAN 4 PROOF AUDIT', '#FFB020', 2.55);
    this.leanPlaque.position.set(0, -1.75, 0);
    group.add(this.leanPlaque);
    return group;
  }

  // 26. OP-27 MEET IN THE MIDDLE — twin opposing cipher funnels meeting at a middle-state collision prism
  buildMitmAssembly() {
    const group = new THREE.Group();
    const coneGeo = new THREE.ConeGeometry(0.92, 1.8, 6, 1, true);
    this.mitmLeft = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({ color: COL_CYAN, wireframe: true, transparent: true, opacity: 0.58 })
    );
    this.mitmLeft.position.set(-1.6, 0, 0);
    this.mitmLeft.rotation.z = -Math.PI / 2;

    this.mitmRight = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({ color: COL_AMBER, wireframe: true, transparent: true, opacity: 0.58 })
    );
    this.mitmRight.position.set(1.6, 0, 0);
    this.mitmRight.rotation.z = Math.PI / 2;

    const coreGeo = new THREE.OctahedronGeometry(0.68, 0);
    this.mitmCore = new THREE.Mesh(
      coreGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x0a1728, emissive: COL_CYAN, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.85, flatShading: true })
    );
    this.mitmCoreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
    );
    this.mitmCore.add(this.mitmCoreWire);

    this.mitmRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.025, 10, 56),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );
    this.mitmRing.rotation.y = Math.PI / 2;

    const lblL = createHologramPlaque('E_k1(P₁) →', '#00F0FF', 1.18);
    lblL.position.set(-1.75, 1.2, 0);
    const lblR = createHologramPlaque('← D_k2(C₁)', '#FFB020', 1.18);
    lblR.position.set(1.75, 1.2, 0);
    this.mitmPlaque = createHologramPlaque('DOUBLE NANO16 · MEET IN THE MIDDLE', '#00F0FF', 2.65);
    this.mitmPlaque.position.set(0, -1.78, 0);
    group.add(this.mitmLeft, this.mitmRight, this.mitmCore, this.mitmRing, lblL, lblR, this.mitmPlaque);
    return group;
  }

  // 27. OP-28 WIENER'S FRACTION — continued-fraction convergent rings tightening onto the e/N axis
  buildWienerAssembly() {
    const group = new THREE.Group();
    const axis = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 4.6, 12),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.6 })
    );
    axis.rotation.z = Math.PI / 2;
    group.add(axis);

    this.wienerRings = [];
    for (let i = 0; i < 9; i++) {
      const r = 1.45 - i * 0.125;
      const x = -2.0 + i * 0.5;
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.032, 10, 36),
        new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending })
      );
      mesh.position.set(x, (i % 2 === 0 ? 1 : -1) * Math.max(0.04, 0.48 - i * 0.06), 0);
      mesh.rotation.y = Math.PI / 2;
      group.add(mesh);
      this.wienerRings.push(mesh);
    }

    this.wienerPlaque = createHologramPlaque('CONVERGENTS OF e/N → k/d', '#00F0FF', 2.55);
    this.wienerPlaque.position.set(0, -1.8, 0);
    group.add(this.wienerPlaque);
    return group;
  }

  // 28. OP-29 BLEICHENBACHER ORACLE — holographic RSA interval vise [a, b]
  buildBleichAssembly() {
    const group = new THREE.Group();
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(4.8, 0.07, 0.14),
      new THREE.MeshBasicMaterial({ color: COL_SLATE, transparent: true, opacity: 0.55 })
    );
    group.add(rail);

    const jawGeo = new THREE.BoxGeometry(0.18, 1.9, 0.52);
    this.bleichJawA = new THREE.Mesh(
      jawGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x091626, emissive: COL_CYAN, emissiveIntensity: 0.75, roughness: 0.18, metalness: 0.85 })
    );
    this.bleichJawB = new THREE.Mesh(
      jawGeo,
      new THREE.MeshPhysicalMaterial({ color: 0x091626, emissive: COL_AMBER, emissiveIntensity: 0.75, roughness: 0.18, metalness: 0.85 })
    );
    this.bleichJawA.position.set(-2.1, 0, 0);
    this.bleichJawB.position.set(2.1, 0, 0);

    this.bleichSpan = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.42, 0.28),
      new THREE.MeshBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending })
    );

    this.bleichCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshPhysicalMaterial({ color: 0x081624, emissive: COL_EMERALD, emissiveIntensity: 0.9, roughness: 0.1, metalness: 0.85 })
    );

    this.bleichPlaque = createHologramPlaque('PKCS#1 v1.5 INTERVAL VISE [2B, 3B−1]', '#00F0FF', 2.7);
    this.bleichPlaque.position.set(0, -1.78, 0);
    group.add(this.bleichJawA, this.bleichJawB, this.bleichSpan, this.bleichCore, this.bleichPlaque);
    return group;
  }

  // ===========================================================================
  // PUBLIC STATE UPDATES
  // ===========================================================================
  setMode(mode) {
    this.mode = mode;
    this.xorGroup.visible = mode === 'xor';
    this.streamGroup.visible = mode === 'stream';
    this.carryGroup.visible = mode === 'carry';
    this.speckGroup.visible = mode === 'speck' || mode === 'daily';
    this.trailGroup.visible = mode === 'trail';
    this.bayesGroup.visible = mode === 'bayes';
    this.walshGroup.visible = mode === 'walsh';
    this.linearGroup.visible = mode === 'linear';
    this.cpaGroup.visible = mode === 'cpa';
    this.latticeGroup.visible = mode === 'lattice';
    this.bsgsGroup.visible = mode === 'bsgs';
    this.bellcoreGroup.visible = mode === 'bellcore' || mode === 'fermat';
    this.auditGroup.visible = mode === 'audit';
    this.ecbGroup.visible = mode === 'ecb';
    this.cbcGroup.visible = mode === 'cbc';
    this.ecdsaGroup.visible = mode === 'ecdsa';
    this.integralGroup.visible = mode === 'integral';
    this.pohligGroup.visible = mode === 'pohlig';
    this.hastadGroup.visible = mode === 'hastad';
    this.timingGroup.visible = mode === 'timing';
    this.lweGroup.visible = mode === 'lwe';
    this.hnpGroup.visible = mode === 'hnp';
    this.eccGroup.visible = mode === 'ecc';
    this.satGroup.visible = mode === 'sattrail';
    this.leanGroup.visible = mode === 'lean';
    this.mitmGroup.visible = mode === 'mitm';
    this.wienerGroup.visible = mode === 'wiener';
    this.bleichGroup.visible = mode === 'bleich';
    this.breached = false;
    this.breachPulse = 0;

    if (mode === 'speck' || mode === 'daily') {
      this.targetYaw = 0.52; this.targetPitch = 0.2; this.distance = 7.4;
    } else if (mode === 'carry') {
      this.targetYaw = 0.1; this.targetPitch = 0.18; this.distance = 7.1;
    } else if (mode === 'trail') {
      this.targetYaw = 0.0; this.targetPitch = 0.34; this.distance = 7.6;
    } else if (mode === 'stream' || mode === 'bellcore' || mode === 'fermat' || mode === 'cbc' || mode === 'integral' || mode === 'timing' || mode === 'sattrail' || mode === 'lean' || mode === 'mitm' || mode === 'wiener' || mode === 'bleich') {
      this.targetYaw = 0.16; this.targetPitch = 0.2; this.distance = 7.5;
    } else if (mode === 'ecb') {
      this.targetYaw = 0.12; this.targetPitch = 0.14; this.distance = 6.9;
    } else if (mode === 'ecdsa' || mode === 'hastad' || mode === 'pohlig' || mode === 'ecc') {
      this.targetYaw = 0.32; this.targetPitch = 0.36; this.distance = 7.2;
    } else if (mode === 'lwe' || mode === 'hnp') {
      this.targetYaw = 0.45; this.targetPitch = 0.38; this.distance = 7.2;
    } else if (mode === 'bayes') {
      this.targetYaw = 0.2; this.targetPitch = 0.22; this.distance = 7.5;
    } else if (mode === 'walsh' || mode === 'linear') {
      this.targetYaw = 0.62; this.targetPitch = 0.52; this.distance = 8.4;
    } else if (mode === 'cpa' || mode === 'audit') {
      this.targetYaw = 0.16; this.targetPitch = 0.28; this.distance = 7.8;
    } else if (mode === 'lattice' || mode === 'bsgs') {
      this.targetYaw = 0.48; this.targetPitch = 0.52; this.distance = 7.4;
    } else {
      this.targetYaw = 0.4; this.targetPitch = 0.26; this.distance = 6.9;
    }
  }

  updateXorVisuals(maskByte, clarity, breached) {
    this.clarity = clarity;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : clarity > 0.5 ? COL_AMBER : COL_CYAN);

    this.xorBitCells.forEach((cell, idx) => {
      const bitIndex = cell.userData.bitIndex;
      const isOn = ((maskByte >>> bitIndex) & 1) === 1;
      cell.userData.targetY = isOn ? 0.44 : -0.16;
      cell.material.emissive.setHex(breached ? COL_EMERALD : isOn ? COL_CYAN : 0x0a1c2a);
      cell.material.emissiveIntensity = breached ? 1.15 : isOn ? 0.98 : 0.12;
      cell.userData.edge.material.color.setHex(breached ? COL_EMERALD : isOn ? COL_CYAN : COL_SLATE);
      cell.userData.edge.material.opacity = isOn ? 1.0 : 0.38;

      const beam = this.xorBitBeams[idx];
      beam.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
      beam.material.opacity = breached ? 0.95 : isOn ? 0.8 : 0.05;

      const photon = this.xorPhotons[idx];
      photon.userData.active = isOn || breached;
      photon.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    });

    const coreCol = breached ? COL_EMERALD : clarity > 0.5 ? COL_AMBER : COL_CYAN;
    this.xorCoreWire.material.color.setHex(coreCol);
    this.xorOuterRing.material.color.setHex(breached ? COL_EMERALD : COL_CYAN);
    this.xorInnerRing.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
  }

  updateStreamVisuals(isSplit, k0Ok, k1Ok, breached) {
    this.streamSplit = isSplit;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : isSplit ? COL_AMBER : COL_CYAN);

    this.streamCapsules.forEach(cap => {
      const isEven = cap.userData.lane === 0;
      const ok = isEven ? k0Ok : k1Ok;
      const col = ok || breached ? COL_EMERALD : isEven ? COL_CYAN : COL_AMBER;
      cap.material.emissive.setHex(col);
      cap.material.emissiveIntensity = ok ? 1.1 : 0.55;
      cap.userData.wire.material.color.setHex(col);
    });

    updateHologramPlaque(this.streamPlaqueEven, k0Ok ? 'EVEN LANE · K0 = 0x5A ✓' : 'EVEN LANE · K0', k0Ok ? '#10B981' : '#00F0FF');
    updateHologramPlaque(this.streamPlaqueOdd, k1Ok ? 'ODD LANE · K1 = 0x3C ✓' : 'ODD LANE · K1', k1Ok ? '#10B981' : '#FFB020');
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
        prism.material.emissive.setHex(COL_EMERALD); prism.material.emissiveIntensity = 1.25;
        prism.userData.wire.material.color.setHex(COL_EMERALD); prism.userData.targetScaleY = 1.48;
      } else if (isProbed) {
        prism.material.emissive.setHex(COL_AMBER); prism.material.emissiveIntensity = 1.12;
        prism.userData.wire.material.color.setHex(COL_AMBER); prism.userData.targetScaleY = 1.4;
      } else if (hasCarry) {
        prism.material.emissive.setHex(COL_CRIMSON); prism.material.emissiveIntensity = 0.85;
        prism.userData.wire.material.color.setHex(COL_CRIMSON); prism.userData.targetScaleY = 1.2;
      } else {
        prism.material.emissive.setHex(COL_CYAN); prism.material.emissiveIntensity = 0.16;
        prism.userData.wire.material.color.setHex(COL_CYAN); prism.userData.targetScaleY = 0.92;
      }
    });

    this.carryArcs.forEach((arc, idx) => {
      const active = ((carriesMask >>> (idx + 1)) & 1) === 1;
      arc.material.opacity = active ? 0.98 : 0.05;
      arc.material.color.setHex(active ? COL_AMBER : COL_CYAN);
      this.carrySparkBeads[idx].userData.active = active;
    });

    const escActive = probeBit === 7 || overflow;
    this.carryEscapeArc.material.opacity = escActive ? 1.0 : 0.0;
    this.carryEscapeBead.userData.active = escActive;
    this.carryMsbPlaque.visible = probeBit === 7;
    this.carryClockRing.material.color.setHex(breached || probeBit === 7 ? COL_EMERALD : COL_CYAN);
  }

  updateSpeckVisuals(clarity, breached, showDiffPulse = false, keyHexText = '0x1918') {
    this.clarity = clarity;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : showDiffPulse ? COL_AMBER : COL_CYAN);

    const keyStage = this.speckStages[2];
    const col = breached ? COL_EMERALD : showDiffPulse ? COL_AMBER : COL_CRIMSON;
    keyStage.userData.torus.material.emissive.setHex(col);
    keyStage.userData.edges.material.color.setHex(col);
    updateHologramPlaque(keyStage.userData.plaque, breached ? `k₀ = ${keyHexText} ✓` : 'XOR k₀', breached ? '#10B981' : '#F43F5E');

    this.speckCrystal.material.emissive.setHex(breached ? COL_EMERALD : COL_AMBER);
    this.speckCrystalWire.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);

    this.speckBeams.forEach((b, i) => {
      if (breached) {
        b.material.color.setHex(i === 4 ? COL_EMERALD : COL_CYAN);
        b.material.opacity = i === 4 ? 1.0 : 0.72;
      } else {
        b.material.color.setHex(showDiffPulse || i === 4 ? COL_AMBER : COL_CYAN);
        b.material.opacity = showDiffPulse ? 0.92 : i === 4 ? 0.95 : 0.35;
      }
    });

    this.speckPhotons.forEach(p => {
      p.material.color.setHex(breached ? COL_EMERALD : p.userData.isCore || showDiffPulse ? COL_AMBER : COL_CYAN);
    });
  }

  updateTrailVisuals(scores, pairCount, selectedIdx, breached) {
    this.breached = breached;
    const maxScore = pairCount > 0 ? Math.max(...scores) : 0;
    const bestIdx = pairCount > 0 ? scores.indexOf(maxScore) : -1;
    const focusIdx = selectedIdx !== null ? selectedIdx : bestIdx;

    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : pairCount > 0 ? COL_AMBER : COL_CYAN);

    this.trailTowers.forEach((tower, g) => {
      const s = scores[g] || 0;
      const ratio = pairCount > 0 ? s / pairCount : 0.12;
      const h = pairCount > 0 ? 0.22 + Math.pow(ratio, 2.2) * 2.95 : 0.25 + (g % 5) * 0.05;
      tower.userData.targetHeight = h;
      tower.userData.label = `TOWER #${g} · k₁=${tower.userData.kHex} · ${pairCount > 0 ? `${s}/${pairCount} (${Math.round(ratio * 100)}%)` : 'NO DATA'}`;

      const isBest = g === bestIdx && pairCount > 0;
      const isSelected = g === selectedIdx;
      const col = isBest && breached ? COL_EMERALD : isBest ? COL_AMBER : isSelected ? COL_CYAN : ratio > 0.78 ? 0x38bdf8 : COL_CYAN;
      tower.material.emissive.setHex(col);
      tower.material.emissiveIntensity = isBest ? 1.25 : isSelected ? 0.9 : 0.18 + ratio * 0.35;
      tower.userData.wire.material.color.setHex(col);
      tower.userData.wire.material.opacity = isBest || isSelected ? 1.0 : 0.45 + ratio * 0.4;
    });

    if (focusIdx >= 0 && pairCount > 0) {
      const t = this.trailTowers[focusIdx];
      const topY = -1.65 + t.userData.targetHeight;
      this.trailReticle.visible = true;
      this.trailReticle.userData.targetPos = new THREE.Vector3(t.position.x, topY + 0.16, t.position.z);
      this.trailReticle.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
      updateHologramPlaque(this.trailLeaderPlaque, `${t.userData.kHex} · ${scores[focusIdx]}/${pairCount}`, breached ? '#10B981' : '#FFB020');
      this.trailLeaderPlaque.position.set(t.position.x, topY + 0.56, t.position.z);
    } else {
      this.trailReticle.visible = false;
      updateHologramPlaque(this.trailLeaderPlaque, 'FIRE CHOSEN PAIRS', '#00F0FF');
      this.trailLeaderPlaque.position.set(0, 1.35, 0);
    }
  }

  updateBayesVisuals(activeChIdx, bitMeans, llr, userTags, breached) {
    this.breached = breached;
    // llr === null => verdict hidden until the player has classified every channel themselves
    const hidden = llr === null || llr === undefined;
    const isSignal = !hidden && llr > 0;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : hidden ? COL_CYAN : isSignal ? COL_AMBER : COL_CYAN);

    this.bayesSatellites.forEach((sat, b) => {
      const m = bitMeans[b] ?? 0.5;
      const bias = Math.abs(m - 0.5) * 2; // 0..1
      const y = (m - 0.5) * 3.6;
      const r = Math.sqrt(Math.max(0.22, 1.95 * 1.95 - y * y));
      sat.userData.targetY = y;
      sat.userData.targetR = r;
      const col = bias > 0.32 ? COL_AMBER : COL_CYAN;
      sat.material.emissive.setHex(breached ? COL_EMERALD : col);
      sat.material.emissiveIntensity = 0.4 + bias * 1.1;
      this.bayesSpokes[b].material.color.setHex(breached ? COL_EMERALD : col);
      this.bayesSpokes[b].material.opacity = 0.22 + bias * 0.65;
    });

    this.bayesChannelNodes.forEach((node, i) => {
      const tag = userTags[i];
      const active = i === activeChIdx;
      const col = tag === 'real' ? COL_AMBER : tag === 'decoy' ? COL_SLATE : active ? COL_CYAN : 0x164e63;
      node.material.emissive.setHex(breached ? COL_EMERALD : col);
      node.material.emissiveIntensity = active ? 1.2 : 0.45;
      node.scale.setScalar(active ? 1.28 : 0.92);
    });

    if (hidden) {
      updateHologramPlaque(this.bayesPlaque, `CH-0${activeChIdx + 1} · 16 BIT FREQUENCIES · YOUR CALL`, '#00F0FF');
    } else {
      const sign = llr >= 0 ? '+' : '';
      const verdict = isSignal ? 'SIGNAL POLARIZED' : 'FLAT NOISE';
      updateHologramPlaque(
        this.bayesPlaque,
        `CH-0${activeChIdx + 1} · LLR ${sign}${llr.toFixed(0)}b · ${verdict}`,
        breached ? '#10B981' : isSignal ? '#FFB020' : '#00F0FF'
      );
    }
  }

  updateWalshVisuals(stage, values, peakKey, breached) {
    this.walshStage = stage;
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : stage === 2 ? COL_AMBER : COL_CYAN);

    // Normalize 256 values cleanly into 3D heights
    let minV = Infinity, maxV = -Infinity;
    for (let i = 0; i < 256; i++) {
      const v = stage === 1 ? Math.abs(values[i]) : values[i];
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
    const span = Math.max(1e-6, maxV - minV);

    for (let k = 0; k < 256; k++) {
      const raw = stage === 1 ? Math.abs(values[k]) : values[k];
      const norm = (raw - minV) / span;
      const h = stage === 2 ? 0.12 + Math.pow(norm, 2.6) * 3.1 : 0.15 + Math.pow(norm, 1.35) * 2.1;
      this.walshTargetHeights[k] = h;

      const isPeak = stage === 2 && k === peakKey;
      const isTwin = stage === 2 && k === (peakKey ^ 0x80);
      if (isPeak) this._color.setHex(breached ? 0x34d399 : 0xffc845);
      else if (isTwin) this._color.setHex(0xff9f1c);
      else if (stage === 1) this._color.setHex(norm > 0.35 ? 0xffb020 : 0x00d4ff);
      else this._color.setHex(norm > 0.58 ? 0x38e8ff : norm > 0.3 ? 0x0ea5c6 : 0x0b4f6c);
      this.walshInstanced.setColorAt(k, this._color);
    }
    this.walshInstanced.instanceColor.needsUpdate = true;

    if (stage === 2) {
      const row = (peakKey >>> 4) & 0xf;
      const col = peakKey & 0xf;
      const x = (col - 7.5) * 0.31;
      const z = (row - 7.5) * 0.31;
      const topY = -1.65 + this.walshTargetHeights[peakKey];
      this.walshReticle.visible = true;
      this.walshReticle.position.set(x, topY + 0.16, z);
      this.walshReticle.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
      const kHex = '0x' + peakKey.toString(16).toUpperCase().padStart(2, '0');
      updateHologramPlaque(this.walshPlaque, `PEAK k = ${kHex} · ${values[peakKey].toFixed(1)}`, breached ? '#10B981' : '#FFB020');
      this.walshPlaque.position.set(x, topY + 0.54, z);
    } else if (stage === 1) {
      this.walshReticle.visible = false;
      updateHologramPlaque(this.walshPlaque, 'WALSH SPECTRUM · FWHT(H) ⊙ FWHT(T)', '#FFB020');
      this.walshPlaque.position.set(0, 1.45, 0);
    } else {
      this.walshReticle.visible = false;
      updateHologramPlaque(this.walshPlaque, 'RAW HISTOGRAM H[0..255]', '#00F0FF');
      this.walshPlaque.position.set(0, 1.45, 0);
    }
  }

  triggerWalshSweep() {
    this.walshSweepT = 0.0;
  }

  updateLinearVisuals(lat, selA, selB, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    for (let a = 0; a < 16; a++) {
      for (let b = 0; b < 16; b++) {
        const idx = a * 16 + b;
        const val = (a === 0 && b === 0) ? 0 : Math.abs(lat[a][b]); // 0..6
        const norm = val / 6;
        this.linearTargets[idx] = 0.1 + Math.pow(norm, 1.5) * 2.65;
        const isSel = a === selA && b === selB;
        if (isSel) this._color.setHex(breached ? 0x34d399 : 0xffc845);
        else if (val >= 6) this._color.setHex(0xff9f1c);
        else if (val >= 4) this._color.setHex(0x38e8ff);
        else this._color.setHex(0x0b4f6c);
        this.linearInstanced.setColorAt(idx, this._color);
      }
    }
    this.linearInstanced.instanceColor.needsUpdate = true;

    const sx = (selB - 7.5) * 0.31;
    const sz = (selA - 7.5) * 0.31;
    const topY = -1.65 + this.linearTargets[selA * 16 + selB];
    this.linearReticle.position.set(sx, topY + 0.16, sz);
    this.linearReticle.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    const bias = lat[selA][selB];
    updateHologramPlaque(
      this.linearPlaque,
      `LAT[0x${selA.toString(16).toUpperCase()}][0x${selB.toString(16).toUpperCase()}] = ${bias >= 0 ? '+' : ''}${bias}/16`,
      breached ? '#10B981' : Math.abs(bias) >= 6 ? '#FFB020' : '#00F0FF'
    );
    this.linearPlaque.position.set(sx, topY + 0.56, sz);
  }

  updateCpaVisuals(corrs, scanned, peakKey, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : scanned ? COL_AMBER : COL_CYAN);
    for (let k = 0; k < 64; k++) {
      const r = scanned ? Math.abs(corrs[k]) : 0.12 + (k % 5) * 0.03;
      this.cpaTargets[k] = 0.16 + Math.pow(r, 1.8) * 3.1;
      const isPeak = scanned && k === peakKey;
      if (isPeak) this._color.setHex(breached ? 0x34d399 : 0xffc845);
      else if (scanned && r > 0.5) this._color.setHex(0x38e8ff);
      else this._color.setHex(0x0d5c78);
      this.cpaInstanced.setColorAt(k, this._color);
    }
    this.cpaInstanced.instanceColor.needsUpdate = true;

    if (scanned && peakKey !== null) {
      const px = (peakKey - 31.5) * 0.105;
      const topY = -1.65 + this.cpaTargets[peakKey];
      this.cpaReticle.visible = true;
      this.cpaReticle.position.set(px, topY + 0.16, 1.05);
      this.cpaReticle.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
      const kHex = '0x' + peakKey.toString(16).toUpperCase().padStart(2, '0');
      updateHologramPlaque(this.cpaPlaque, `PEAK KEY ${kHex} · r = ${corrs[peakKey].toFixed(3)}`, breached ? '#10B981' : '#FFB020');
      this.cpaPlaque.position.set(px, topY + 0.58, 1.05);
    } else {
      this.cpaReticle.visible = false;
      updateHologramPlaque(this.cpaPlaque, '48 POWER TRACES CAPTURED', '#00F0FF');
      this.cpaPlaque.position.set(0, 1.45, 0.5);
    }
  }

  updateLatticeVisuals(b1, b2, angleDeg, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : angleDeg > 45 ? COL_AMBER : COL_CYAN);
    const maxLen = Math.max(Math.hypot(b1[0], b1[1]), Math.hypot(b2[0], b2[1]), 1);
    const scale = 2.15 / maxLen;
    const u1 = new THREE.Vector3(b1[0] * scale, 0, b1[1] * scale);
    const u2 = new THREE.Vector3(b2[0] * scale, 0, b2[1] * scale);

    // Update 25 lattice dots in the x-z plane
    let idx = 0;
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        this._dummy.position.set(i * u1.x + j * u2.x, 0, i * u1.z + j * u2.z);
        this._dummy.scale.setScalar(i === 0 && j === 0 ? 1.5 : 0.9);
        this._dummy.updateMatrix();
        this.latDots.setMatrixAt(idx++, this._dummy.matrix);
      }
    }
    this.latDots.instanceMatrix.needsUpdate = true;

    // Update fundamental parallelogram
    const pPos = this.latParaLine.geometry.attributes.position;
    pPos.setXYZ(0, 0, 0, 0);
    pPos.setXYZ(1, u1.x, 0, u1.z);
    pPos.setXYZ(2, u1.x + u2.x, 0, u1.z + u2.z);
    pPos.setXYZ(3, u2.x, 0, u2.z);
    pPos.setXYZ(4, 0, 0, 0);
    pPos.needsUpdate = true;

    const len1 = Math.max(0.2, u1.length());
    const len2 = Math.max(0.2, u2.length());
    this.latArrow1.setDirection(u1.clone().normalize());
    this.latArrow1.setLength(len1, 0.3, 0.16);
    this.latArrow1.setColor(breached ? COL_EMERALD : COL_CYAN);

    this.latArrow2.setDirection(u2.clone().normalize());
    this.latArrow2.setLength(len2, 0.3, 0.16);
    this.latArrow2.setColor(breached ? COL_EMERALD : COL_AMBER);

    this.latCoreWire.material.color.setHex(breached ? COL_EMERALD : COL_CYAN);
    this.latCore.material.emissive.setHex(breached ? COL_EMERALD : COL_CYAN);
    const norm1 = Math.hypot(b1[0], b1[1]).toFixed(1);
    updateHologramPlaque(
      this.latPlaque,
      `ANGLE: ${angleDeg.toFixed(1)}° · ‖b₁‖ = ${norm1}`,
      breached ? '#10B981' : angleDeg > 45 ? '#FFB020' : '#00F0FF'
    );
  }

  updateBsgsVisuals(p, babyMap, giants, match, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached || match ? COL_EMERALD : COL_AMBER);
    const posOf = val => {
      const th = ((val % p) / p) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(th) * 2.25, 0, Math.sin(th) * 2.25);
    };

    for (let k = 0; k < p; k++) {
      const isMatch = match && match.val === k;
      const isBaby = babyMap.has(k);
      const isGiant = giants.some(g => g.val === k);
      this._color.setHex(isMatch ? 0x34d399 : isGiant ? 0xffb020 : isBaby ? 0x00f0ff : 0x0b3a50);
      this.bsgsNodes.setColorAt(k, this._color);
    }
    this.bsgsNodes.instanceColor.needsUpdate = true;

    const babyPts = Array.from(babyMap.entries()).sort((a, b) => a[1] - b[1]).map(([v]) => posOf(v));
    this.bsgsBabyLine.geometry.dispose();
    this.bsgsBabyLine.geometry = new THREE.BufferGeometry().setFromPoints(babyPts.length ? babyPts : [new THREE.Vector3()]);

    const giantPts = giants.map(g => posOf(g.val));
    this.bsgsGiantLine.geometry.dispose();
    this.bsgsGiantLine.geometry = new THREE.BufferGeometry().setFromPoints(giantPts.length ? giantPts : [new THREE.Vector3()]);

    if (match) {
      const mp = posOf(match.val);
      this.bsgsHitRing.visible = true;
      this.bsgsHitRing.position.set(mp.x, 0.05, mp.z);
      updateHologramPlaque(this.bsgsPlaque, `COLLISION! x = ${match.x} (i=${match.i}, j=${match.j})`, '#10B981');
    } else {
      this.bsgsHitRing.visible = false;
      updateHologramPlaque(this.bsgsPlaque, `GIANT STEP i = ${giants.length - 1} · SEEKING COLLISION`, '#FFB020');
    }
  }

  updateBellcoreVisuals(cleaved, p, q, leftIdle = 'BRANCH mod p (INTACT)', rightIdle = 'BRANCH mod q (GLITCHED!)') {
    this.breached = cleaved;
    this.coreGlow.material.color.setHex(cleaved ? COL_EMERALD : COL_CRIMSON);
    this.bcCrystalP.userData.targetX = cleaved ? -1.65 : -0.32;
    this.bcCrystalQ.userData.targetX = cleaved ? 1.65 : 0.32;

    const colP = cleaved ? COL_EMERALD : COL_CYAN;
    const colQ = cleaved ? COL_EMERALD : COL_CRIMSON;
    this.bcCrystalP.material.emissive.setHex(colP);
    this.bcWireP.material.color.setHex(colP);
    this.bcCrystalQ.material.emissive.setHex(colQ);
    this.bcWireQ.material.color.setHex(colQ);
    this.bcGlitchBolt.visible = !cleaved && leftIdle.includes('BRANCH');
    this.bcRingN.material.color.setHex(cleaved ? COL_EMERALD : COL_AMBER);

    updateHologramPlaque(this.bcPlaqueP, cleaved ? `PRIME p = ${p} ✓` : leftIdle, cleaved ? '#10B981' : '#00F0FF');
    updateHologramPlaque(this.bcPlaqueQ, cleaved ? `PRIME q = ${q} ✓` : rightIdle, cleaved ? '#10B981' : '#F43F5E');
  }

  updateEcbVisuals(grid, clustered, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : clustered ? COL_AMBER : COL_CYAN);
    this.ecbTiles.forEach((tile, i) => {
      const isFg = grid[i] === 1;
      if (clustered || breached) {
        const col = isFg ? (breached ? COL_EMERALD : COL_AMBER) : 0x0d3247;
        tile.material.emissive.setHex(col);
        tile.material.emissiveIntensity = isFg ? 1.2 : 0.15;
        tile.userData.wire.material.color.setHex(col);
        tile.userData.targetZ = isFg ? 0.55 : -0.2;
      } else {
        tile.material.emissive.setHex(COL_CYAN);
        tile.material.emissiveIntensity = 0.18;
        tile.userData.wire.material.color.setHex(COL_CYAN);
        tile.userData.targetZ = 0;
      }
    });
    updateHologramPlaque(
      this.ecbPlaque,
      breached ? 'ECB SILHOUETTE REVEALED: "7" ✓' : clustered ? 'DUPLICATE BLOCKS CLUSTERED!' : '16 ECB BLOCKS · UNCLUSTERED',
      breached ? '#10B981' : clustered ? '#FFB020' : '#00F0FF'
    );
  }

  updateCbcVisuals(crackedCount, plainChars, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : crackedCount > 0 ? COL_AMBER : COL_CYAN);
    for (let pos = 0; pos < 4; pos++) {
      const cracked = pos >= 4 - crackedCount;
      const lane = this.cbcLanes[pos];
      const col = cracked ? COL_EMERALD : COL_CYAN;
      lane.interBox.material.emissive.setHex(cracked ? COL_EMERALD : COL_AMBER);
      lane.interBox.material.emissiveIntensity = cracked ? 1.0 : 0.25;
      lane.ptBox.material.emissive.setHex(cracked ? COL_EMERALD : 0x0a1c28);
      lane.ptBox.material.emissiveIntensity = cracked ? 1.15 : 0.1;
      lane.line.material.color.setHex(col);
      updateHologramPlaque(lane.lbl, cracked ? plainChars[pos] : `BYTE ${pos}`, cracked ? '#10B981' : '#00F0FF');
    }
    updateHologramPlaque(
      this.cbcPlaque,
      breached ? 'PLAINTEXT "KEY" DECRYPTED ✓' : `ORACLE CRACKED ${crackedCount} / 4 BYTES`,
      breached ? '#10B981' : '#FFB020'
    );
  }

  updateEcdsaVisuals(solvedK, solvedD, breached) {
    this.breached = breached;
    const col = breached ? COL_EMERALD : solvedK ? COL_AMBER : COL_CYAN;
    this.coreGlow.material.color.setHex(col);
    this.ecSpine.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    this.ecKeyNode.material.emissive.setHex(breached ? COL_EMERALD : COL_AMBER);
    updateHologramPlaque(
      this.ecPlaque,
      breached ? 'PRIVATE KEY d = 4219 EXTRACTED ✓' : solvedK ? 'NONCE k = 7950 FOUND · SOLVE d' : 'REUSED r = 3812 · INTERSECT PLANES',
      breached ? '#10B981' : '#FFB020'
    );
  }

  updateIntegralVisuals(swept, xorSums, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : swept ? COL_AMBER : COL_CYAN);
    this.intChips.forEach((c, idx) => {
      const sum = xorSums[idx];
      const isZero = swept && sum === 0;
      const col = isZero ? COL_EMERALD : swept ? COL_CRIMSON : COL_CYAN;
      c.mesh.material.emissive.setHex(col);
      c.mesh.material.emissiveIntensity = isZero ? 1.15 : 0.45;
      c.wire.material.color.setHex(col);
      c.ring.material.color.setHex(col);
      updateHologramPlaque(c.lbl, swept ? `CHIP ${String.fromCharCode(65 + idx)}: 0x${sum.toString(16).toUpperCase()}` : `CHIP ${String.fromCharCode(65 + idx)}`, isZero ? '#10B981' : swept ? '#F43F5E' : '#00F0FF');
    });
    updateHologramPlaque(
      this.intPlaque,
      breached ? 'BALANCED CHIPS (A & C) EXPOSED ✓' : swept ? 'ALL-SET SWEEP COMPLETE · FLAG 0x0' : '16-INPUT ALL-SET INTEGRAL PROBE',
      breached ? '#10B981' : swept ? '#FFB020' : '#00F0FF'
    );
  }

  updatePohligVisuals(solvedMods, secretX, breached) {
    this.breached = breached;
    const count = solvedMods.filter(v => v !== null).length;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : count > 0 ? COL_AMBER : COL_CYAN);
    this.phCore.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    this.phCore.material.opacity = breached ? 0.95 : 0.35 + count * 0.12;
    this.phRings.forEach((r, idx) => {
      const val = solvedMods[idx];
      r.locked = val !== null;
      const col = breached ? COL_EMERALD : r.locked ? COL_AMBER : COL_CYAN;
      r.ring.material.color.setHex(col);
      r.notch.material.color.setHex(breached ? COL_EMERALD : r.locked ? COL_AMBER : COL_CYAN);
      if (r.locked) r.targetAngle = (val / r.mod) * Math.PI * 2;
    });
    updateHologramPlaque(
      this.phPlaque,
      breached ? `CRT LOCKED: x = ${secretX} ✓` : `SUB-ORBITS LOCKED: ${count} / 4`,
      breached ? '#10B981' : count > 0 ? '#FFB020' : '#00F0FF'
    );
  }

  updateHastadVisuals(combined, M, breached) {
    this.breached = breached;
    const col = breached ? COL_EMERALD : combined ? COL_AMBER : COL_CYAN;
    this.coreGlow.material.color.setHex(col);
    this.hsCore.material.emissive.setHex(col);
    this.hsCore.material.emissiveIntensity = breached ? 1.2 : combined ? 0.8 : 0.4;
    this.hsCoreWire.material.color.setHex(col);
    this.hsBeams.forEach(b => { b.material.opacity = breached || combined ? 0.98 : 0.55; });
    updateHologramPlaque(
      this.hsPlaque,
      breached ? `CUBE ROOT M = ${M} DECRYPTED ✓` : combined ? 'CRT M³ = 2,389,979,753 · TAKE ∛C' : '3× RSA (e=3) BROADCAST INTERCEPT',
      breached ? '#10B981' : '#FFB020'
    );
  }

  updateTimingVisuals(foundStr, lastTimings, peakIdx, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : foundStr.length > 0 ? COL_AMBER : COL_CYAN);
    const maxT = Math.max(80, ...lastTimings);
    const minT = Math.min(38, ...lastTimings.filter(v => v > 0));
    for (let i = 0; i < 16; i++) {
      const v = lastTimings[i] || 42;
      const norm = Math.max(0.15, (v - minT) / Math.max(1, maxT - minT));
      this.tmTargets[i] = 0.25 + norm * 2.15;
      const isPeak = i === peakIdx;
      this.tmInstanced.setColorAt(i, this._color.setHex(isPeak ? (breached ? COL_EMERALD : COL_AMBER) : COL_CYAN));
    }
    this.tmInstanced.instanceColor.needsUpdate = true;

    for (let s = 0; s < 4; s++) {
      const ch = foundStr[s] || '?';
      updateHologramPlaque(this.tmSlots[s], ch, foundStr[s] ? '#10B981' : '#00F0FF');
    }
    updateHologramPlaque(
      this.tmPlaque,
      breached ? `TOKEN "${foundStr}" STOLEN VIA TIMING ✓` : foundStr.length > 0 ? `PREFIX LOCKED: "${foundStr}" (${foundStr.length}/4)` : 'CHRONOMETER READY · +22 µs PER MATCH',
      breached ? '#10B981' : foundStr.length > 0 ? '#FFB020' : '#00F0FF'
    );
  }

  updateLweVisuals(residuals, solved, secretS, breached) {
    this.breached = breached;
    const col = breached || solved ? COL_EMERALD : COL_AMBER;
    this.coreGlow.material.color.setHex(breached || solved ? COL_EMERALD : COL_CYAN);
    this.lwePlane.material.color.setHex(breached || solved ? COL_EMERALD : COL_CYAN);
    this.lwePlaneWire.material.color.setHex(breached || solved ? COL_EMERALD : COL_CYAN);
    this.lweDots.forEach((dot, i) => {
      const r = residuals ? residuals[i] : (i % 2 === 0 ? 18 : -16);
      const y = Math.max(-1.45, Math.min(1.45, r * (solved || breached ? 0.16 : 0.055)));
      dot.userData.targetY = y;
      dot.material.color.setHex(col);
      this.lweStems[i].material.color.setHex(col);
    });
    updateHologramPlaque(
      this.lwePlaque,
      breached || solved ? `LWE LOCKED: s = (${secretS[0]}, ${secretS[1]}) · |e| ≤ 1 ✓` : 'LWE NOISE CLOUD · 12 SAMPLES mod 97',
      breached || solved ? '#10B981' : '#FFB020'
    );
  }

  updateHnpVisuals(reduced, privKeyD, breached) {
    this.breached = breached;
    const ok = reduced || breached;
    const col = ok ? COL_EMERALD : COL_AMBER;
    this.coreGlow.material.color.setHex(ok ? COL_EMERALD : COL_AMBER);
    this.hnpOuter.material.color.setHex(col);
    this.hnpStruts.material.color.setHex(col);
    this.hnpInner.material.emissive.setHex(ok ? COL_EMERALD : COL_CYAN);
    this.hnpInnerWire.material.color.setHex(ok ? COL_EMERALD : COL_CYAN);
    this.hnpVector.visible = ok;
    updateHologramPlaque(
      this.hnpPlaque,
      ok ? `6D LLL EXTRACTED KEY d = ${privKeyD} ✓` : '6×6 HNP LATTICE · 4 BIASED NONCES',
      ok ? '#10B981' : '#FFB020'
    );
  }

  updateEccVisuals(rems, secretD, breached) {
    this.breached = breached;
    const locked = rems.filter(v => v !== null).length;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : locked > 0 ? COL_AMBER : COL_CYAN);
    this.eccMain.material.color.setHex(breached ? COL_EMERALD : COL_CYAN);
    this.eccOrbits.forEach((o, idx) => {
      const r = rems[idx];
      o.locked = r !== null;
      const col = breached ? COL_EMERALD : o.locked ? COL_EMERALD : idx === 0 ? COL_AMBER : idx === 1 ? 0xa78bfa : COL_CRIMSON;
      o.ring.material.color.setHex(col);
      updateHologramPlaque(o.lbl, o.locked ? `d≡${r} (mod ${o.ord})` : `ord=${o.ord}`, o.locked ? '#10B981' : '#FFB020');
    });
    updateHologramPlaque(
      this.eccPlaque,
      breached ? `ECDH SCALAR d = ${secretD} EXTRACTED ✓` : `INVALID-CURVE PROBES: ${locked} / 3`,
      breached ? '#10B981' : locked > 0 ? '#FFB020' : '#00F0FF'
    );
  }

  updateSatTrailVisuals(trails, scanned, selectedBit, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : scanned ? COL_AMBER : COL_CYAN);
    this.satColumns.forEach((bar, b) => {
      const w = trails[b].totalWeight;
      // Shorter weight = HIGHER survival probability -> TALLER spire!
      const h = scanned || breached ? Math.max(0.3, (8 - w) * 0.48) : 0.3;
      bar.userData.targetH = h;
      const isOpt = b === 6;
      const isSel = b === selectedBit;
      const col = (breached || scanned) && isOpt ? COL_EMERALD : isSel ? COL_AMBER : COL_CYAN;
      bar.material.emissive.setHex(col);
      bar.material.emissiveIntensity = isOpt && (scanned || breached) ? 1.1 : isSel ? 0.85 : 0.35;
    });
    if (scanned || breached) {
      this.satReticle.visible = true;
      this.satReticle.position.set((6 - 7.5) * 0.34, -1.35 + (8 - trails[6].totalWeight) * 0.48 + 0.14, 0);
    } else {
      this.satReticle.visible = false;
    }
    updateHologramPlaque(
      this.satPlaque,
      breached ? 'OPTIMAL TRAIL Δ₀ = 0x0040 (w=3) ✓' : scanned ? 'BIT 6 (0x0040) ISOLATED · MIN WEIGHT 3!' : 'SAT TRAIL SEARCH · 16 SINGLE-BIT INPUTS',
      breached ? '#10B981' : scanned ? '#FFB020' : '#00F0FF'
    );
  }

  updateLeanVisuals(proven, breached) {
    this.breached = breached;
    const count = proven.filter(Boolean).length;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : count > 0 ? COL_AMBER : COL_CYAN);
    this.leanHalo.material.color.setHex(breached ? COL_EMERALD : COL_AMBER);
    this.leanCrystals.forEach((c, idx) => {
      const ok = Boolean(proven[idx]) || breached;
      const col = ok ? COL_EMERALD : COL_CYAN;
      c.mesh.material.emissive.setHex(col);
      c.mesh.material.emissiveIntensity = ok ? 1.1 : 0.35;
      c.wire.material.color.setHex(col);
      updateHologramPlaque(c.lbl, ok ? `${c.name} ✓` : c.name, ok ? '#10B981' : '#00F0FF');
    });
    updateHologramPlaque(
      this.leanPlaque,
      breached ? 'ALL 3 PAPER 2 THEOREMS Q.E.D. ✓' : `LEAN 4 KERNEL AUDIT: ${count} / 3 PROVEN`,
      breached ? '#10B981' : count > 0 ? '#FFB020' : '#00F0FF'
    );
  }

  updateMitmVisuals(stage, candCount, breached) {
    this.breached = breached;
    const col = breached ? COL_EMERALD : stage >= 2 ? COL_AMBER : COL_CYAN;
    this.coreGlow.material.color.setHex(col);
    this.mitmCore.material.emissive.setHex(col);
    this.mitmCore.material.emissiveIntensity = breached ? 1.15 : 0.4 + stage * 0.22;
    this.mitmRing.material.color.setHex(col);
    const lbl = breached
      ? 'UNIQUE SURVIVOR (0x5A3, 0xC17) ✓'
      : stage === 3 ? 'PAIR-2 FILTER READY · LOCK SURVIVOR'
      : stage === 2 ? `${candCount} PAIR-1 COLLISIONS · NEED PAIR 2`
      : stage === 1 ? '4,096 FORWARD STATES INDEXED'
      : 'DOUBLE NANO16 · MEET IN THE MIDDLE';
    updateHologramPlaque(this.mitmPlaque, lbl, breached ? '#10B981' : stage >= 2 ? '#FFB020' : '#00F0FF');
  }

  updateWienerVisuals(expanded, pickedIdx, hitIdx, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : expanded ? COL_AMBER : COL_CYAN);
    this.wienerRings.forEach((ring, i) => {
      const isHit = breached && i === hitIdx;
      const isPicked = pickedIdx === i;
      const col = isHit ? COL_EMERALD : isPicked ? COL_AMBER : COL_CYAN;
      ring.material.color.setHex(col);
      ring.material.opacity = isHit || isPicked ? 0.95 : expanded ? 0.5 : 0.25;
      ring.scale.setScalar(isHit || isPicked ? 1.12 : 1.0);
    });
    updateHologramPlaque(
      this.wienerPlaque,
      breached ? 'CONVERGENT #7: 229/263 → p = 1,048,601 ✓' : expanded ? 'INSPECT rem=0 CONVERGENTS FOR EXACT √Δ' : 'CONVERGENTS OF e/N → k/d',
      breached ? '#10B981' : expanded ? '#FFB020' : '#00F0FF'
    );
  }

  updateBleichVisuals(width, maxWidth, rounds, queries, breached) {
    this.breached = breached;
    const logFrac = width <= 1 ? 0 : Math.min(1, Math.log2(Math.max(1, width)) / Math.log2(Math.max(2, maxWidth)));
    const half = 0.22 + logFrac * 1.9;
    this.bleichJawA.userData.targetX = -half;
    this.bleichJawB.userData.targetX = half;
    const col = breached || width <= 1 ? COL_EMERALD : rounds > 0 ? COL_AMBER : COL_CYAN;
    this.coreGlow.material.color.setHex(col);
    this.bleichSpan.material.color.setHex(col);
    this.bleichJawA.material.emissive.setHex(breached ? COL_EMERALD : COL_CYAN);
    this.bleichJawB.material.emissive.setHex(breached ? COL_EMERALD : COL_AMBER);
    const lbl = breached
      ? 'BLOCK 00 02 5C 00 4F 4B → "OK" ✓'
      : width <= 1 ? `PINNED TO 1 VALUE (${queries} QUERIES) · DECODE ASCII`
      : rounds > 0 ? `ROUND ${rounds} · WIDTH ${width.toLocaleString()} · ${queries} QUERIES`
      : 'PKCS#1 v1.5 INTERVAL VISE [2B, 3B−1]';
    updateHologramPlaque(this.bleichPlaque, lbl, breached || width <= 1 ? '#10B981' : rounds > 0 ? '#FFB020' : '#00F0FF');
  }

  resetCamera() {
    this.setMode(this.mode);
  }

  toggleAutoOrbit() {
    this.autoOrbit = !this.autoOrbit;
    return this.autoOrbit;
  }

  updateAuditVisuals(ranAudit, measured, trueProb, breached) {
    this.breached = breached;
    this.coreGlow.material.color.setHex(breached ? COL_EMERALD : ranAudit ? COL_AMBER : COL_CRIMSON);
    for (let r = 0; r < 8; r++) {
      this.auditRealBars[r].userData.targetH = ranAudit ? Math.max(0.08, measured[r] * 3.1) : 0.1;
    }
    if (ranAudit) {
      updateHologramPlaque(
        this.auditPlaque,
        `CLAIMED 100% vs AUDITED ${(trueProb * 100).toFixed(1)}%`,
        breached ? '#10B981' : '#FFB020'
      );
    } else {
      updateHologramPlaque(this.auditPlaque, 'RIVAL CLAIM: Pr(Δx₂=0x8100) = 1.000', '#F43F5E');
    }
  }

  triggerRainPulse() {
    this.rainPulse = 1.0;
  }

  triggerBreachFlash() {
    this.breachPulse = 1.0;
    this.shockwaveT = 0.0;
  }

  // ===========================================================================
  // RAYCASTING & ORBIT EVENTS
  // ===========================================================================
  getActivePickables() {
    if (this.mode === 'xor') return this.xorBitCells;
    if (this.mode === 'stream') return this.streamCapsules;
    if (this.mode === 'carry') return this.carryPrisms;
    if (this.mode === 'trail') return this.trailTowers;
    if (this.mode === 'bayes') return this.bayesChannelNodes;
    if (this.mode === 'ecb') return this.ecbTiles;
    if (this.mode === 'integral') return this.intChips.map(c => c.mesh);
    if (this.mode === 'pohlig') return this.phRings.map(r => r.ring);
    if (this.mode === 'ecc') return this.eccOrbits.map(o => o.ring);
    if (this.mode === 'sattrail') return this.satColumns;
    if (this.mode === 'lean') return this.leanCrystals.map(c => c.mesh);
    return [];
  }

  updatePointerNDC(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  raycastPick() {
    const targets = this.getActivePickables();
    if (!targets.length) return null;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length ? hits[0].object : null;
  }

  bindEvents() {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    dom.addEventListener('pointerdown', e => {
      this.dragging = true;
      this.pointerMoved = false;
      this.downX = this.lastX = e.clientX;
      this.downY = this.lastY = e.clientY;
      this.updatePointerNDC(e);
    });

    dom.addEventListener('pointermove', e => {
      this.updatePointerNDC(e);
      if (this.dragging) {
        if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) this.pointerMoved = true;
        this.targetYaw -= (e.clientX - this.lastX) * 0.007;
        this.targetPitch = Math.max(-0.65, Math.min(1.05, this.targetPitch + (e.clientY - this.lastY) * 0.007));
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        return;
      }

      const hit = this.raycastPick();
      if (hit !== this.hoveredMesh) {
        this.hoveredMesh = hit;
        dom.style.cursor = hit ? 'pointer' : 'grab';
        this.callbacks.onObjectHover?.(hit ? hit.userData : null);
      }
    });

    window.addEventListener('pointerup', e => {
      if (this.dragging && !this.pointerMoved) {
        this.updatePointerNDC(e);
        const hit = this.raycastPick();
        if (hit && hit.userData.pickable) this.callbacks.onObjectClick?.(hit.userData);
      }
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

  // ===========================================================================
  // 60FPS ANIMATION LOOP
  // ===========================================================================
  render(audioEnergy = 0) {
    this.time += 0.016;
    if (!this.dragging && this.autoOrbit) {
      if (this.mode === 'trail' || this.mode === 'ecb' || this.mode === 'cbc' || this.mode === 'integral' || this.mode === 'timing' || this.mode === 'sattrail' || this.mode === 'lean') this.targetYaw = Math.sin(this.time * 0.28) * 0.34;
      else if (this.mode === 'walsh') this.targetYaw += 0.003;
      else this.targetYaw += 0.0022;
    }

    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const r = this.distance;
    this.camera.position.x = Math.sin(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.position.y = Math.sin(this.pitch) * r;
    this.camera.position.z = Math.cos(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.lookAt(0, this.mode === 'trail' || this.mode === 'walsh' ? -0.15 : 0, 0);

    this.breachPulse *= 0.93;
    const glowScale = 4.8 + audioEnergy * 1.6 + this.breachPulse * 3.2;
    this.coreGlow.scale.set(glowScale, glowScale, 1);
    this.coreGlow.material.opacity = 0.26 + audioEnergy * 0.18 + this.breachPulse * 0.5;
    this.motes.rotation.y = this.time * 0.04;

    if (this.shockwaveT < 1.2) {
      this.shockwaveT += 0.028;
      const s = 0.5 + this.shockwaveT * 5.2;
      this.shockwave.scale.set(s, s, 1);
      this.shockwave.material.opacity = Math.max(0, 1 - this.shockwaveT) * 0.95;
    } else {
      this.shockwave.material.opacity = 0;
    }

    if (this.mode === 'xor') {
      this.xorCore.rotation.y = this.time * (this.breached ? 1.0 : 0.35);
      this.xorCore.rotation.x = Math.sin(this.time * 0.5) * 0.25;
      this.xorOuterRing.rotation.z = this.time * 0.55;
      this.xorInnerRing.rotation.z = this.time * (this.breached ? 0.55 : -0.7);
      this.xorBitCells.forEach((cell, idx) => {
        const ty = (cell.userData.targetY ?? 0) + (cell === this.hoveredMesh ? 0.14 : 0);
        cell.position.y += (ty - cell.position.y) * 0.14;
        const pkt = this.xorPhotons[idx];
        if (pkt.userData.active) {
          const u = (this.time * 0.75 + pkt.userData.phase) % 1;
          pkt.position.lerpVectors(pkt.userData.start, new THREE.Vector3(0, 0, 0), u);
          pkt.material.opacity = Math.sin(u * Math.PI) * 0.95;
        } else pkt.material.opacity = 0;
      });
    } else if (this.mode === 'stream') {
      // Smoothly unwind double helix into 2 parallel horizontal streams when split!
      this.streamCapsules.forEach(cap => {
        const isEven = cap.userData.lane === 0;
        const k = cap.userData.laneIdx;
        const phase = k * 0.72 + this.time * 1.15;
        const tx = cap.userData.baseX;
        const ty = this.streamSplit ? (isEven ? 0.88 : -0.88) : Math.sin(phase) * 0.85 * (isEven ? 1 : -1);
        const tz = this.streamSplit ? 0 : Math.cos(phase) * 0.85 * (isEven ? 1 : -1);
        cap.position.x += (tx - cap.position.x) * 0.12;
        cap.position.y += (ty - cap.position.y) * 0.12;
        cap.position.z += (tz - cap.position.z) * 0.12;
        cap.rotation.y = this.time * 0.9 + k * 0.2;
      });
      for (let k = 0; k < 9; k++) {
        const a = this.streamCapsules[k * 2].position;
        const b = this.streamCapsules[k * 2 + 1].position;
        const pos = this.streamRungs[k].geometry.attributes.position;
        pos.setXYZ(0, a.x, a.y, a.z);
        pos.setXYZ(1, b.x, b.y, b.z);
        pos.needsUpdate = true;
        this.streamRungs[k].material.opacity = this.streamSplit ? 0.1 : 0.42;
      }
    } else if (this.mode === 'carry') {
      this.carryClockRing.rotation.z = this.time * (this.breached ? 0.15 : 0.45);
      this.carryPrisms.forEach((p, idx) => {
        const s = (p.userData.targetScaleY ?? 1) + (p === this.hoveredMesh ? 0.16 : 0);
        p.scale.y += (s - p.scale.y) * 0.14;
        p.rotation.y = this.time * 0.6 + idx * 0.3;
      });
      this.carrySparkBeads.forEach(bead => {
        if (bead.userData.active) {
          const u = (this.time * 1.15 + bead.userData.phase) % 1;
          bead.position.copy(bead.userData.curve.getPoint(u));
          bead.material.opacity = Math.sin(u * Math.PI);
        } else bead.material.opacity = 0;
      });
      if (this.carryEscapeBead.userData.active) {
        const u = (this.time * 0.95) % 1;
        this.carryEscapeBead.position.copy(this.carryEscapeCurve.getPoint(u));
        this.carryEscapeBead.material.opacity = Math.sin(u * Math.PI);
      } else this.carryEscapeBead.material.opacity = 0;
    } else if (this.mode === 'speck' || this.mode === 'daily') {
      this.speckStages.forEach((st, i) => {
        st.rotation.x = this.time * (i % 2 === 0 ? 0.45 : -0.38);
        const ts = (i === 2 && this.breached) ? 1.3 : 1.0;
        st.scale.x += (ts - st.scale.x) * 0.08;
        st.scale.y += (ts - st.scale.y) * 0.08;
        st.scale.z += (ts - st.scale.z) * 0.08;
      });
      this.speckCrystal.rotation.y = this.time * 0.95;
      this.speckCrystal.rotation.z = this.time * 0.55;
      const pulse = 1 + Math.sin(this.time * 3) * 0.05 + audioEnergy * 0.18;
      this.speckCrystal.scale.setScalar(this.breached ? pulse * 0.72 : pulse);
      this.speckPhotons.forEach(pkt => {
        const u = (this.time * pkt.userData.speed + pkt.userData.phase) % 1;
        pkt.position.copy(pkt.userData.curve.getPoint(u));
      });
      this.speckShards.forEach((sh, idx) => {
        const targetOp = this.breached ? 0.9 : 0;
        sh.material.opacity += (targetOp - sh.material.opacity) * 0.1;
        const dist = this.breached ? 1.05 + Math.sin(this.time * 2.2 + idx) * 0.14 : 0.05;
        const ang = this.time * 0.65 * sh.userData.spin + idx;
        const d = sh.userData.dir;
        sh.position.set(0.75 + (d.x * Math.cos(ang) - d.z * Math.sin(ang)) * dist, d.y * dist, (d.x * Math.sin(ang) + d.z * Math.cos(ang)) * dist);
        sh.rotation.x = this.time * sh.userData.spin;
        sh.rotation.y = this.time * 1.2;
      });
    } else if (this.mode === 'trail') {
      this.trailHalo.rotation.z = this.time * 0.35;
      this.rainPulse *= 0.92;
      this.trailTowers.forEach((tower, idx) => {
        const th = (tower.userData.targetHeight ?? 0.3) + (tower === this.hoveredMesh ? 0.22 : 0);
        tower.scale.y += (th - tower.scale.y) * 0.12;
        this.trailBeams[idx].material.opacity = this.rainPulse * (0.35 + (idx % 4) * 0.15);
      });
      if (this.trailReticle.visible && this.trailReticle.userData.targetPos) {
        this.trailReticle.position.lerp(this.trailReticle.userData.targetPos, 0.14);
        this.trailReticle.rotation.z = this.time * 1.8;
      }
    } else if (this.mode === 'bayes') {
      this.bayesSphereWire.rotation.y = this.time * 0.12;
      this.bayesSatellites.forEach((sat, b) => {
        const ang = sat.userData.angle + this.time * 0.28;
        const tx = Math.cos(ang) * sat.userData.targetR;
        const ty = sat.userData.targetY;
        const tz = Math.sin(ang) * sat.userData.targetR;
        sat.position.x += (tx - sat.position.x) * 0.12;
        sat.position.y += (ty - sat.position.y) * 0.12;
        sat.position.z += (tz - sat.position.z) * 0.12;
        sat.rotation.y = this.time * 1.2;
        const sp = this.bayesSpokes[b].geometry.attributes.position;
        sp.setXYZ(1, sat.position.x, sat.position.y, sat.position.z);
        sp.needsUpdate = true;
      });
    } else if (this.mode === 'walsh') {
      let dirty = false;
      for (let k = 0; k < 256; k++) {
        const cur = this.walshHeights[k];
        const tgt = this.walshTargetHeights[k];
        if (Math.abs(tgt - cur) > 0.002) {
          this.walshHeights[k] = cur + (tgt - cur) * 0.12;
          dirty = true;
        }
        const row = (k >>> 4) & 0xf;
        const col = k & 0xf;
        this._dummy.position.set((col - 7.5) * 0.31, -1.65, (row - 7.5) * 0.31);
        this._dummy.scale.set(1, this.walshHeights[k], 1);
        this._dummy.updateMatrix();
        this.walshInstanced.setMatrixAt(k, this._dummy.matrix);
      }
      if (dirty) this.walshInstanced.instanceMatrix.needsUpdate = true;
      if (this.walshReticle.visible) this.walshReticle.rotation.z = this.time * 1.8;

      if (this.walshSweepT < 1.0) {
        this.walshSweepT += 0.032;
        this.walshSweepPlane.position.y = -1.65 + this.walshSweepT * 3.5;
        this.walshSweepPlane.material.opacity = Math.sin(this.walshSweepT * Math.PI) * 0.42;
      } else {
        this.walshSweepPlane.material.opacity = 0;
      }
    } else if (this.mode === 'linear') {
      let dirty = false;
      for (let i = 0; i < 256; i++) {
        const cur = this.linearHeights[i], tgt = this.linearTargets[i];
        if (Math.abs(tgt - cur) > 0.002) { this.linearHeights[i] = cur + (tgt - cur) * 0.14; dirty = true; }
        const a = (i >>> 4) & 0xf, b = i & 0xf;
        this._dummy.position.set((b - 7.5) * 0.31, -1.65, (a - 7.5) * 0.31);
        this._dummy.scale.set(1, this.linearHeights[i], 1);
        this._dummy.updateMatrix();
        this.linearInstanced.setMatrixAt(i, this._dummy.matrix);
      }
      if (dirty) this.linearInstanced.instanceMatrix.needsUpdate = true;
      this.linearReticle.rotation.z = this.time * 1.8;
    } else if (this.mode === 'cpa') {
      let dirty = false;
      for (let k = 0; k < 64; k++) {
        const cur = this.cpaHeights[k], tgt = this.cpaTargets[k];
        if (Math.abs(tgt - cur) > 0.002) { this.cpaHeights[k] = cur + (tgt - cur) * 0.14; dirty = true; }
        this._dummy.position.set((k - 31.5) * 0.105, -1.65, 1.05);
        this._dummy.scale.set(1, this.cpaHeights[k], 1);
        this._dummy.updateMatrix();
        this.cpaInstanced.setMatrixAt(k, this._dummy.matrix);
      }
      if (dirty) this.cpaInstanced.instanceMatrix.needsUpdate = true;
      if (this.cpaReticle.visible) this.cpaReticle.rotation.z = this.time * 1.8;
      // Gently animate background power trace ribbons
      this.cpaTraces.forEach((line, t) => {
        const pos = line.geometry.attributes.position;
        for (let i = 0; i < 48; i++) {
          const y = -0.3 + Math.sin(i * 0.55 + this.time * 2.2 + t * 1.3) * (0.22 + (i === 24 ? 0.42 : 0));
          pos.setY(i, y);
        }
        pos.needsUpdate = true;
      });
    } else if (this.mode === 'lattice') {
      this.latCore.rotation.y = this.time * (this.breached ? 1.1 : 0.45);
      this.latCore.rotation.x = Math.sin(this.time * 0.6) * 0.3;
    } else if (this.mode === 'bsgs') {
      if (this.bsgsHitRing.visible) this.bsgsHitRing.rotation.z = this.time * 2.2;
    } else if (this.mode === 'bellcore' || this.mode === 'fermat') {
      const txP = this.bcCrystalP.userData.targetX ?? -0.32;
      const txQ = this.bcCrystalQ.userData.targetX ?? 0.32;
      this.bcCrystalP.position.x += (txP - this.bcCrystalP.position.x) * 0.1;
      this.bcCrystalQ.position.x += (txQ - this.bcCrystalQ.position.x) * 0.1;
      this.bcCrystalP.rotation.y = this.time * 0.65;
      this.bcCrystalQ.rotation.y = -this.time * 0.65;
      this.bcRingN.rotation.z = this.time * 0.4;
      if (this.bcGlitchBolt.visible) {
        this.bcGlitchBolt.material.opacity = 0.45 + Math.abs(Math.sin(this.time * 14)) * 0.55;
      }
    } else if (this.mode === 'audit') {
      this.auditRealBars.forEach(bar => {
        const th = bar.userData.targetH ?? 0.1;
        bar.scale.y += (th - bar.scale.y) * 0.12;
      });
    } else if (this.mode === 'ecb') {
      this.ecbTiles.forEach(tile => {
        const tz = tile.userData.targetZ ?? 0;
        tile.position.z += (tz - tile.position.z) * 0.12;
      });
    } else if (this.mode === 'cbc') {
      this.cbcLanes.forEach((lane, idx) => {
        lane.interBox.rotation.y = Math.sin(this.time * 0.8 + idx) * 0.18;
      });
    } else if (this.mode === 'ecdsa') {
      this.ecKeyNode.rotation.y = this.time * 1.1;
      this.ecKeyNode.rotation.x = this.time * 0.55;
    } else if (this.mode === 'integral') {
      this.intChips.forEach((c, idx) => {
        c.mesh.rotation.y = this.time * 0.5 + idx * 0.6;
        c.ring.rotation.z = this.time * 1.2 * (idx % 2 === 0 ? 1 : -1);
      });
    } else if (this.mode === 'pohlig') {
      this.phRings.forEach((r, idx) => {
        if (r.locked || this.breached) {
          r.holder.rotation.y += (r.targetAngle - r.holder.rotation.y) * 0.12;
        } else {
          r.holder.rotation.y = this.time * (0.4 + idx * 0.22) * (idx % 2 === 0 ? 1 : -1);
        }
      });
    } else if (this.mode === 'hastad') {
      this.hsPrisms.forEach((p, i) => { p.rotation.y = this.time * 0.75 + i; });
      this.hsCore.rotation.y = this.time * (this.breached ? 1.2 : 0.45);
      this.hsCore.rotation.x = this.time * 0.35;
    } else if (this.mode === 'timing') {
      let dirty = false;
      for (let i = 0; i < 16; i++) {
        const cur = this.tmHeights[i], tgt = this.tmTargets[i];
        if (Math.abs(tgt - cur) > 0.002) { this.tmHeights[i] = cur + (tgt - cur) * 0.15; dirty = true; }
        this._dummy.position.set((i - 7.5) * 0.34, -1.35, 0);
        this._dummy.scale.set(1, this.tmHeights[i], 1);
        this._dummy.updateMatrix();
        this.tmInstanced.setMatrixAt(i, this._dummy.matrix);
      }
      if (dirty) this.tmInstanced.instanceMatrix.needsUpdate = true;
    } else if (this.mode === 'lwe') {
      this.lweDots.forEach((dot, i) => {
        const ty = dot.userData.targetY ?? 0;
        dot.position.y += (ty - dot.position.y) * 0.12;
        const pos = this.lweStems[i].geometry.attributes.position;
        pos.setY(1, dot.position.y);
        pos.needsUpdate = true;
      });
    } else if (this.mode === 'hnp') {
      this.hnpOuter.rotation.y = this.time * 0.32;
      this.hnpOuter.rotation.x = this.time * 0.18;
      this.hnpStruts.rotation.y = this.time * 0.32;
      this.hnpStruts.rotation.x = this.time * 0.18;
      this.hnpInner.rotation.y = -this.time * 0.62;
      this.hnpInner.rotation.z = this.time * 0.4;
    } else if (this.mode === 'ecc') {
      this.eccMain.rotation.z = this.time * 0.35;
      this.eccOrbits.forEach((o, idx) => {
        o.ring.rotation.y = this.time * (0.65 + idx * 0.25) * (idx % 2 === 0 ? 1 : -1);
      });
    } else if (this.mode === 'sattrail') {
      this.satColumns.forEach(bar => {
        const th = (bar.userData.targetH ?? 0.3) + (bar === this.hoveredMesh ? 0.18 : 0);
        bar.scale.y += (th - bar.scale.y) * 0.14;
      });
      if (this.satReticle.visible) this.satReticle.rotation.z = this.time * 1.9;
    } else if (this.mode === 'lean') {
      this.leanHalo.rotation.z = this.time * 0.35;
      this.leanCrystals.forEach((c, idx) => {
        c.mesh.rotation.y = this.time * (0.55 + idx * 0.15);
        c.mesh.rotation.x = Math.sin(this.time * 0.6 + idx) * 0.3;
      });
    } else if (this.mode === 'mitm') {
      this.mitmLeft.rotation.x = this.time * 0.55;
      this.mitmRight.rotation.x = -this.time * 0.55;
      this.mitmCore.rotation.y = this.time * 0.9;
      this.mitmCore.rotation.x = this.time * 0.45;
      this.mitmRing.rotation.x = this.time * 0.7;
    } else if (this.mode === 'wiener') {
      this.wienerRings.forEach((r, idx) => {
        r.rotation.x = this.time * (0.35 + idx * 0.06) * (idx % 2 === 0 ? 1 : -1);
      });
    } else if (this.mode === 'bleich') {
      const txA = this.bleichJawA.userData.targetX ?? -2.1;
      const txB = this.bleichJawB.userData.targetX ?? 2.1;
      this.bleichJawA.position.x += (txA - this.bleichJawA.position.x) * 0.14;
      this.bleichJawB.position.x += (txB - this.bleichJawB.position.x) * 0.14;
      const spanW = Math.max(0.12, this.bleichJawB.position.x - this.bleichJawA.position.x);
      this.bleichSpan.scale.x = spanW / 4.2;
      this.bleichCore.rotation.y = this.time * 1.1;
      this.bleichCore.rotation.x = this.time * 0.6;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
