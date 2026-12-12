// NULLSPACE // Hollywood-Grade Procedural Three.js Cryptographic Vault Engine
// Zero external textures or .glb models — pure core Three.js ESM, direct 3D raycasting,
// floating holographic HUD plaques, animated photon streams, breach shatter FX, and 3D Key Skyline.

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

function createHologramPlaque(text, colorHex = '#00F0FF', scaleW = 1.15) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  drawPlaqueText(ctx, c.width, c.height, text, colorHex);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleW, scaleW * 0.25, 1);
  sprite.userData = { canvas: c, ctx, tex };
  return sprite;
}

function drawPlaqueText(ctx, w, h, text, colorHex) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(5, 12, 22, 0.72)';
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(6, 10, w - 12, h - 20, 6);
  ctx.fill();
  ctx.stroke();
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = colorHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 1);
}

function updateHologramPlaque(sprite, text, colorHex) {
  const { canvas, ctx, tex } = sprite.userData;
  drawPlaqueText(ctx, canvas.width, canvas.height, text, colorHex);
  tex.needsUpdate = true;
}

export class VaultScene3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks; // { onObjectClick, onObjectHover }
    this.mode = 'xor'; // 'xor' | 'carry' | 'speck' | 'trail'
    this.time = 0;
    this.clarity = 0;
    this.breached = false;
    this.breachPulse = 0;
    this.shockwaveT = 1.5; // >1 means inactive
    this.rainPulse = 0;

    this.targetYaw = 0.42;
    this.targetPitch = 0.26;
    this.yaw = 0.42;
    this.pitch = 0.26;
    this.distance = 6.8;
    this.dragging = false;
    this.pointerMoved = false;
    this.downX = 0;
    this.downY = 0;
    this.lastX = 0;
    this.lastY = 0;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2(-9, -9);
    this.hoveredMesh = null;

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
    this.scene.fog = new THREE.FogExp2(COL_BG, 0.048);

    const w = this.container.clientWidth || 640;
    const h = this.container.clientHeight || 400;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 90);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    const isMobile = window.innerWidth < 768;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    this.renderer.setSize(w, h, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.28;
    this.container.appendChild(this.renderer.domElement);
  }

  initEnvironment() {
    this.scene.add(new THREE.AmbientLight(0x1f3454, 1.9));

    const keyLight = new THREE.PointLight(COL_CYAN, 26, 26);
    keyLight.position.set(4, 5.5, 5);
    this.scene.add(keyLight);

    const amberLight = new THREE.PointLight(COL_AMBER, 20, 24);
    amberLight.position.set(-5, -1.5, 3.5);
    this.scene.add(amberLight);

    // Volumetric center halo sprite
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
    this.coreGlow.scale.set(5.0, 5.0, 1);
    this.scene.add(this.coreGlow);

    // Subtle telemetry floor grid + concentric radar rings
    const grid = new THREE.GridHelper(18, 28, 0x0e465c, 0x091926);
    grid.position.y = -2.15;
    grid.material.transparent = true;
    grid.material.opacity = 0.48;
    this.scene.add(grid);

    [1.6, 2.8, 4.1].forEach((rad, i) => {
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

    // Outer telemetry cage
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(6.2, 4.0, 6.2));
    this.frameCage = new THREE.LineSegments(
      boxEdges,
      new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.14 })
    );
    this.scene.add(this.frameCage);

    // Cinematic Breach Shockwave Ring
    this.shockwave = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.035, 10, 72),
      new THREE.MeshBasicMaterial({
        color: COL_EMERALD,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    this.shockwave.rotation.x = Math.PI / 2;
    this.scene.add(this.shockwave);

    // Ambient floating data motes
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
      new THREE.PointsMaterial({ color: COL_CYAN, size: 0.055, transparent: true, opacity: 0.55 })
    );
    this.scene.add(this.motes);
  }

  initAssemblies() {
    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);

    this.xorGroup = this.buildXorAssembly();
    this.carryGroup = this.buildCarryAssembly();
    this.speckGroup = this.buildSpeckAssembly();
    this.trailGroup = this.buildTrailAssembly();

    this.rootGroup.add(this.xorGroup, this.carryGroup, this.speckGroup, this.trailGroup);
  }

  // ===========================================================================
  // OP-01: 8-bit XOR Bit-Prism Vault (Directly Clickable 3D Switches + Photons)
  // ===========================================================================
  buildXorAssembly() {
    const group = new THREE.Group();

    const coreGeo = new THREE.IcosahedronGeometry(0.88, 1);
    this.xorCore = new THREE.Mesh(
      coreGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x071524,
        emissive: 0x004455,
        emissiveIntensity: 0.9,
        roughness: 0.16,
        metalness: 0.7,
        flatShading: true
      })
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
        new THREE.MeshStandardMaterial({
          color: 0x0b1728,
          emissive: COL_CYAN,
          emissiveIntensity: 0.14,
          roughness: 0.22,
          metalness: 0.8
        })
      );
      mesh.position.set(x, 0, z);
      mesh.lookAt(0, 0, 0);
      mesh.userData = {
        pickable: true,
        kind: 'xor-bit',
        bitIndex,
        label: `BIT ${bitIndex} (+${1 << bitIndex}) · CLICK TO FLIP`,
        basePos: new THREE.Vector3(x, 0, z)
      };

      const edge = new THREE.LineSegments(
        cellEdges,
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.55 })
      );
      mesh.add(edge);
      mesh.userData.edge = edge;

      // Floating holographic weight label above each 3D bit prism
      const plaque = createHologramPlaque(`+${1 << bitIndex}`, '#00F0FF', 0.62);
      plaque.position.set(0, 0.54, 0);
      mesh.add(plaque);
      mesh.userData.plaque = plaque;

      group.add(mesh);
      this.xorBitCells.push(mesh);

      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x * 0.88, 0, z * 0.88),
          new THREE.Vector3(0, 0, 0)
        ]),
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
  // OP-02: Modular Clock Torus & Animated Carry-Spark Chamber (Clickable 3D!)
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
        new THREE.MeshStandardMaterial({
          color: 0x0a1526,
          emissive: COL_CYAN,
          emissiveIntensity: 0.18,
          roughness: 0.2,
          metalness: 0.8
        })
      );
      prism.position.set(x, 0, 0);
      prism.userData = {
        pickable: true,
        kind: 'carry-bit',
        bitIndex,
        label: `PROBE b${bitIndex} (0x${(1 << bitIndex).toString(16).toUpperCase().padStart(2, '0')}) · CLICK TO TEST`
      };

      const wire = new THREE.LineSegments(
        new THREE.EdgesGeometry(pGeo),
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.75 })
      );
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

      const bead = new THREE.Mesh(
        beadGeo,
        new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      bead.userData = { curve, active: false, phase: i * 0.18 };
      group.add(bead);
      this.carrySparkBeads.push(bead);
    }

    const escCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-3.5 * 0.58, 0.42, 0),
      new THREE.Vector3(-2.65, 1.42, 0),
      new THREE.Vector3(-3.3, 2.05, 0)
    );
    this.carryEscapeCurve = escCurve;
    this.carryEscapeArc = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(escCurve.getPoints(24)),
      new THREE.LineBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
    );
    group.add(this.carryEscapeArc);

    this.carryEscapeBead = new THREE.Mesh(
      beadGeo,
      new THREE.MeshBasicMaterial({ color: COL_EMERALD, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
    );
    group.add(this.carryEscapeBead);

    this.carryMsbPlaque = createHologramPlaque('MSB ESCAPE · Pr=1.00', '#10B981', 1.45);
    this.carryMsbPlaque.position.set(-2.5, 1.85, 0);
    this.carryMsbPlaque.visible = false;
    group.add(this.carryMsbPlaque);

    return group;
  }

  // ===========================================================================
  // OP-03: Real 3D Speck32/64 4-Stage ARX Core (Hologram Plaques + Shatter FX!)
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

      const plaque = createHologramPlaque(cfg.label, cfg.hex, 1.12);
      plaque.position.set(0, cfg.r + 0.36, 0);
      group.add(plaque);
      plaque.position.x = cfg.x;

      stageGroup.add(torus, edges);
      stageGroup.userData = { torus, edges, plaque };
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

    // Hollywood Breach Shatter Shards (14 orbiting emerald fragments revealed on breach!)
    this.speckShards = [];
    const shardGeo = new THREE.TetrahedronGeometry(0.16, 0);
    for (let i = 0; i < 14; i++) {
      const shard = new THREE.Mesh(
        shardGeo,
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? COL_EMERALD : COL_CYAN,
          wireframe: i % 3 === 0,
          transparent: true,
          opacity: 0
        })
      );
      const theta = (i / 14) * Math.PI * 2;
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
      shard.userData = {
        dir: new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)),
        spin: 0.8 + (i % 4) * 0.45
      };
      shard.position.set(0.75, 0, 0);
      group.add(shard);
      this.speckShards.push(shard);
    }

    // Piercing Catmull-Rom ARX beams + continuously streaming photon packets
    this.speckBeams = [];
    this.speckBeamCurves = [];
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
      this.speckBeamCurves.push(curve);
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)),
        new THREE.LineBasicMaterial({
          color: i === 4 ? COL_AMBER : COL_CYAN,
          transparent: true,
          opacity: i === 4 ? 0.95 : 0.42,
          blending: THREE.AdditiveBlending
        })
      );
      group.add(line);
      this.speckBeams.push(line);

      // 2 traveling photons per beam
      for (let k = 0; k < 2; k++) {
        const pkt = new THREE.Mesh(
          pGeo,
          new THREE.MeshBasicMaterial({
            color: i === 4 ? COL_AMBER : COL_CYAN,
            transparent: true,
            opacity: i === 4 ? 0.95 : 0.65,
            blending: THREE.AdditiveBlending
          })
        );
        pkt.userData = { curve, phase: (i * 0.13 + k * 0.5) % 1, speed: 0.28 + (i % 3) * 0.06, isCore: i === 4 };
        group.add(pkt);
        this.speckPhotons.push(pkt);
      }
    }

    return group;
  }

  // ===========================================================================
  // OP-04: 3D Differential Likelihood Skyline (32 Clickable Holographic Towers!)
  // ===========================================================================
  buildTrailAssembly() {
    const group = new THREE.Group();

    // Overhead Differential Collector Halo
    this.trailHalo = new THREE.Mesh(
      new THREE.TorusGeometry(2.65, 0.03, 10, 72),
      new THREE.MeshBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending })
    );
    this.trailHalo.rotation.x = Math.PI / 2;
    this.trailHalo.position.y = 1.95;
    group.add(this.trailHalo);

    // 32 Curved Amphitheater Candidate Key Towers (g = 0..31 -> bits 9..13 of k1!)
    this.trailTowers = [];
    this.trailBeams = [];
    const towerGeo = new THREE.BoxGeometry(0.19, 1.0, 0.19);
    towerGeo.translate(0, 0.5, 0); // pivot at floor!
    const towerEdgesGeo = new THREE.EdgesGeometry(towerGeo);

    for (let g = 0; g < 32; g++) {
      const t = (g - 15.5) / 15.5; // -1 .. +1
      const angle = t * Math.PI * 0.72;
      const radius = 2.65;
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius + 0.55;

      const mat = new THREE.MeshStandardMaterial({
        color: 0x0a1829,
        emissive: COL_CYAN,
        emissiveIntensity: 0.3,
        roughness: 0.2,
        metalness: 0.8,
        transparent: true,
        opacity: 0.92
      });
      const tower = new THREE.Mesh(towerGeo, mat);
      tower.position.set(x, -1.65, z);
      tower.lookAt(0, -1.65, 0.55);

      const wire = new THREE.LineSegments(
        towerEdgesGeo,
        new THREE.LineBasicMaterial({ color: COL_CYAN, transparent: true, opacity: 0.75 })
      );
      tower.add(wire);

      const kHex = '0x' + (((g << 9) | 0x0118) & 0xffff).toString(16).toUpperCase().padStart(4, '0');
      tower.userData = {
        pickable: true,
        kind: 'trail-tower',
        index: g,
        kHex,
        label: `TOWER #${g} · k₁=${kHex} · CLICK TO INSPECT`,
        wire,
        targetHeight: 0.35
      };

      group.add(tower);
      this.trailTowers.push(tower);

      // Orbital laser rain beam connecting overhead halo down to tower
      const beam = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(x, 1.95, z),
          new THREE.Vector3(x, -1.65, z)
        ]),
        new THREE.LineBasicMaterial({ color: COL_AMBER, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
      );
      group.add(beam);
      this.trailBeams.push(beam);
    }

    // Rotating 3D Holographic Targeting Reticle around the leading / selected spire!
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
  // PUBLIC STATE UPDATES FROM GAMEPLAY
  // ===========================================================================
  setMode(mode) {
    this.mode = mode;
    this.xorGroup.visible = mode === 'xor';
    this.carryGroup.visible = mode === 'carry';
    this.speckGroup.visible = mode === 'speck';
    this.trailGroup.visible = mode === 'trail';
    this.breached = false;
    this.breachPulse = 0;

    if (mode === 'speck') {
      this.targetYaw = 0.52;
      this.targetPitch = 0.2;
      this.distance = 7.4;
    } else if (mode === 'carry') {
      this.targetYaw = 0.1;
      this.targetPitch = 0.18;
      this.distance = 7.1;
    } else if (mode === 'trail') {
      this.targetYaw = 0.0;
      this.targetPitch = 0.34;
      this.distance = 7.6;
    } else {
      this.targetYaw = 0.4;
      this.targetPitch = 0.26;
      this.distance = 6.9;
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
        prism.material.emissiveIntensity = 1.25;
        prism.userData.wire.material.color.setHex(COL_EMERALD);
        prism.userData.targetScaleY = 1.48;
      } else if (isProbed) {
        prism.material.emissive.setHex(COL_AMBER);
        prism.material.emissiveIntensity = 1.12;
        prism.userData.wire.material.color.setHex(COL_AMBER);
        prism.userData.targetScaleY = 1.4;
      } else if (hasCarry) {
        prism.material.emissive.setHex(COL_CRIMSON);
        prism.material.emissiveIntensity = 0.85;
        prism.userData.wire.material.color.setHex(COL_CRIMSON);
        prism.userData.targetScaleY = 1.2;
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
      this.carrySparkBeads[idx].userData.active = active;
    });

    const escActive = probeBit === 7 || overflow;
    this.carryEscapeArc.material.opacity = escActive ? 1.0 : 0.0;
    this.carryEscapeBead.userData.active = escActive;
    this.carryMsbPlaque.visible = probeBit === 7;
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
    updateHologramPlaque(keyStage.userData.plaque, breached ? 'k₀ = 0x1918 ✓' : 'XOR k₀', breached ? '#10B981' : '#F43F5E');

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
      // Nonlinear visual amplification so 100% spike rises dramatically above ~55% noise floor!
      const h = pairCount > 0 ? 0.22 + Math.pow(ratio, 2.2) * 2.95 : 0.25 + (g % 5) * 0.05;
      tower.userData.targetHeight = h;
      tower.userData.label = `TOWER #${g} · k₁=${tower.userData.kHex} · ${pairCount > 0 ? `${s}/${pairCount} (${Math.round(ratio * 100)}%)` : 'NO DATA'}`;

      const isBest = g === bestIdx && pairCount > 0;
      const isSelected = g === selectedIdx;
      const col = isBest && breached
        ? COL_EMERALD
        : isBest
        ? COL_AMBER
        : isSelected
        ? COL_CYAN
        : ratio > 0.78
        ? 0x38bdf8
        : COL_CYAN;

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

      const s = scores[focusIdx];
      updateHologramPlaque(
        this.trailLeaderPlaque,
        `${t.userData.kHex} · ${s}/${pairCount}`,
        breached ? '#10B981' : '#FFB020'
      );
      this.trailLeaderPlaque.position.set(t.position.x, topY + 0.56, t.position.z);
    } else {
      this.trailReticle.visible = false;
      updateHologramPlaque(this.trailLeaderPlaque, 'FIRE CHOSEN PAIRS', '#00F0FF');
      this.trailLeaderPlaque.position.set(0, 1.35, 0);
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
  // DIRECT 3D RAYCASTING & ORBIT EVENTS
  // ===========================================================================
  getActivePickables() {
    if (this.mode === 'xor') return this.xorBitCells;
    if (this.mode === 'carry') return this.carryPrisms;
    if (this.mode === 'trail') return this.trailTowers;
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
        if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 5) {
          this.pointerMoved = true;
        }
        this.targetYaw -= (e.clientX - this.lastX) * 0.007;
        this.targetPitch = Math.max(-0.65, Math.min(0.95, this.targetPitch + (e.clientY - this.lastY) * 0.007));
        this.lastX = e.clientX;
        this.lastY = e.clientY;
        return;
      }

      // Live hover raycast feedback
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
        if (hit && hit.userData.pickable) {
          this.callbacks.onObjectClick?.(hit.userData);
        }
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
  // MAIN 60FPS ANIMATION LOOP
  // ===========================================================================
  render(audioEnergy = 0) {
    this.time += 0.016;
    if (!this.dragging && this.mode !== 'trail') {
      this.targetYaw += 0.0022;
    } else if (!this.dragging && this.mode === 'trail') {
      // Gentle cinematic cinema pan across the 3D skyline amphitheater
      this.targetYaw = Math.sin(this.time * 0.28) * 0.34;
    }

    this.yaw += (this.targetYaw - this.yaw) * 0.08;
    this.pitch += (this.targetPitch - this.pitch) * 0.08;

    const r = this.distance;
    this.camera.position.x = Math.sin(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.position.y = Math.sin(this.pitch) * r;
    this.camera.position.z = Math.cos(this.yaw) * Math.cos(this.pitch) * r;
    this.camera.lookAt(0, this.mode === 'trail' ? -0.15 : 0, 0);

    // Volumetric glow & breach shockwave animation
    this.breachPulse *= 0.93;
    const glowScale = 4.8 + audioEnergy * 1.6 + this.breachPulse * 3.2;
    this.coreGlow.scale.set(glowScale, glowScale, 1);
    this.coreGlow.material.opacity = 0.28 + audioEnergy * 0.18 + this.breachPulse * 0.5;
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
        const hoverBoost = cell === this.hoveredMesh ? 0.14 : 0;
        const ty = (cell.userData.targetY ?? 0) + hoverBoost;
        cell.position.y += (ty - cell.position.y) * 0.14;

        const pkt = this.xorPhotons[idx];
        if (pkt.userData.active) {
          const u = (this.time * 0.75 + pkt.userData.phase) % 1;
          pkt.position.lerpVectors(pkt.userData.start, new THREE.Vector3(0, 0, 0), u);
          pkt.material.opacity = Math.sin(u * Math.PI) * 0.95;
        } else {
          pkt.material.opacity = 0;
        }
      });
    } else if (this.mode === 'carry') {
      this.carryClockRing.rotation.z = this.time * (this.breached ? 0.15 : 0.45);
      this.carryPrisms.forEach((p, idx) => {
        const hoverBoost = p === this.hoveredMesh ? 0.16 : 0;
        const s = (p.userData.targetScaleY ?? 1) + hoverBoost;
        p.scale.y += (s - p.scale.y) * 0.14;
        p.rotation.y = this.time * 0.6 + idx * 0.3;
      });
      this.carrySparkBeads.forEach(bead => {
        if (bead.userData.active) {
          const u = (this.time * 1.15 + bead.userData.phase) % 1;
          bead.position.copy(bead.userData.curve.getPoint(u));
          bead.material.opacity = Math.sin(u * Math.PI);
        } else {
          bead.material.opacity = 0;
        }
      });
      if (this.carryEscapeBead.userData.active) {
        const u = (this.time * 0.95) % 1;
        this.carryEscapeBead.position.copy(this.carryEscapeCurve.getPoint(u));
        this.carryEscapeBead.material.opacity = Math.sin(u * Math.PI);
      } else {
        this.carryEscapeBead.material.opacity = 0;
      }
    } else if (this.mode === 'speck') {
      this.speckStages.forEach((st, i) => {
        st.rotation.x = this.time * (i % 2 === 0 ? 0.45 : -0.38);
        const targetScale = (i === 2 && this.breached) ? 1.3 : 1.0;
        st.scale.x += (targetScale - st.scale.x) * 0.08;
        st.scale.y += (targetScale - st.scale.y) * 0.08;
        st.scale.z += (targetScale - st.scale.z) * 0.08;
      });
      this.speckCrystal.rotation.y = this.time * 0.95;
      this.speckCrystal.rotation.z = this.time * 0.55;
      const pulse = 1 + Math.sin(this.time * 3) * 0.05 + audioEnergy * 0.18;
      this.speckCrystal.scale.setScalar(this.breached ? pulse * 0.72 : pulse);

      // Animate streaming photons through the 4 ARX rings
      this.speckPhotons.forEach(pkt => {
        const u = (this.time * pkt.userData.speed + pkt.userData.phase) % 1;
        pkt.position.copy(pkt.userData.curve.getPoint(u));
      });

      // Hollywood Breach Shatter Shards orbiting the unlocked Speck core
      this.speckShards.forEach((sh, idx) => {
        const targetOp = this.breached ? 0.9 : 0;
        sh.material.opacity += (targetOp - sh.material.opacity) * 0.1;
        const dist = this.breached ? 1.05 + Math.sin(this.time * 2.2 + idx) * 0.14 : 0.05;
        const ang = this.time * 0.65 * sh.userData.spin + idx;
        const d = sh.userData.dir;
        sh.position.set(
          0.75 + (d.x * Math.cos(ang) - d.z * Math.sin(ang)) * dist,
          d.y * dist,
          (d.x * Math.sin(ang) + d.z * Math.cos(ang)) * dist
        );
        sh.rotation.x = this.time * sh.userData.spin;
        sh.rotation.y = this.time * 1.2;
      });
    } else if (this.mode === 'trail') {
      this.trailHalo.rotation.z = this.time * 0.35;
      this.rainPulse *= 0.92;

      this.trailTowers.forEach((tower, idx) => {
        const hoverBoost = tower === this.hoveredMesh ? 0.22 : 0;
        const th = (tower.userData.targetHeight ?? 0.3) + hoverBoost;
        tower.scale.y += (th - tower.scale.y) * 0.12;

        const beam = this.trailBeams[idx];
        beam.material.opacity = this.rainPulse * (0.35 + ((idx % 4) * 0.15));
      });

      if (this.trailReticle.visible && this.trailReticle.userData.targetPos) {
        this.trailReticle.position.lerp(this.trailReticle.userData.targetPos, 0.14);
        this.trailReticle.rotation.z = this.time * 1.8;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
