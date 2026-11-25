import * as THREE from 'three';
import { WINGS, WING_LIST } from '../data/worldConfig';
import type { WingId } from '../types/pnp';

export interface AnimatedWorldParts {
  courthousePrism: THREE.Group;
  courthouseOuterRing: THREE.Mesh;
  courthouseInnerRing: THREE.Mesh;
  courthouseBeam: THREE.Mesh;
  gctCrystal: THREE.Group;
  gctRings: THREE.Mesh[];
  redTeamSweep: THREE.Mesh;
  barrierScans: THREE.Mesh[];
  quarantineRing: THREE.Mesh;
  newsBeacon: THREE.Mesh;
  parkedBeacons: THREE.Mesh[];
  graveyardFlame: THREE.Mesh;
  clbFrontierBeacon: THREE.Mesh;
  intakeGateRing: THREE.Mesh;
  wingPickMeshes: Map<WingId, THREE.Object3D>;
}

const SLATE_DARK = 0x0e1526;
const SLATE_MID = 0x162038;
const SLATE_LIGHT = 0x22304f;
const BRASS = 0xc9a35e;

function makeGlowRing(radius: number, thickness: number, color: number, opacity = 0.7): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius - thickness, radius, 48);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(geo, mat);
}

function makeWalkway(
  from: [number, number, number],
  to: [number, number, number],
  width: number,
  accentColor: number
): THREE.Group {
  const group = new THREE.Group();
  const a = new THREE.Vector3(from[0], 0.04, from[2]);
  const b = new THREE.Vector3(to[0], 0.04, to[2]);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const angle = Math.atan2(dir.x, dir.z);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.08, len),
    new THREE.MeshStandardMaterial({
      color: SLATE_MID,
      roughness: 0.75,
      metalness: 0.25,
    })
  );
  deck.position.copy(mid);
  deck.rotation.y = angle;
  deck.receiveShadow = true;
  group.add(deck);

  // Glowing inlaid fiber strip down the center of the walkway
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.09, len),
    new THREE.MeshBasicMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0.45,
    })
  );
  strip.position.set(mid.x, 0.055, mid.z);
  strip.rotation.y = angle;
  group.add(strip);

  return group;
}

function addLampPost(parent: THREE.Group, x: number, z: number, color: number, height = 2.6) {
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.065, height, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
  );
  pole.position.set(x, height / 2 + 0.35, z);
  pole.castShadow = true;
  parent.add(pole);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color })
  );
  bulb.position.set(x, height + 0.38, z);
  parent.add(bulb);
}

export function buildObservatoryWorld(scene: THREE.Scene): AnimatedWorldParts {
  const root = new THREE.Group();
  root.name = 'observatory-world';
  scene.add(root);

  const wingPickMeshes = new Map<WingId, THREE.Object3D>();

  // ── 1. Ground plane & architectural survey rings ──────────────────────────────
  const ground = new THREE.Mesh(
    new THREE.CylinderGeometry(64, 68, 1.4, 72),
    new THREE.MeshStandardMaterial({
      color: 0x070d19,
      roughness: 0.92,
      metalness: 0.15,
    })
  );
  ground.position.y = -0.72;
  ground.receiveShadow = true;
  root.add(ground);

  // Subtle architectural survey rings around central courthouse
  for (const r of [7.2, 14.5, 20.5, 28.5]) {
    const ring = makeGlowRing(r, 0.06, 0x334155, 0.38);
    ring.position.y = 0.015;
    root.add(ring);
  }

  // Subtle geometric compass grid lines
  const gridHelper = new THREE.PolarGridHelper(32, 12, 6, 64, 0x1e293b, 0x111a2e);
  gridHelper.position.y = 0.01;
  root.add(gridHelper);

  // Ambient starfield / cosmic horizon specks
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const radius = 52 + Math.random() * 60;
    const y = 6 + Math.random() * 48;
    starPos[i * 3] = Math.cos(theta) * radius;
    starPos[i * 3 + 1] = y;
    starPos[i * 3 + 2] = Math.sin(theta) * radius;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.28, transparent: true, opacity: 0.55 })
  );
  root.add(stars);

  // ── 2. Illuminated walkways connecting wings to Courthouse ────────────────────
  const mainWingIds: WingId[] = [
    'meta_complexity',
    'circuit_lower_bounds',
    'gct',
    'proof_complexity',
    'barrier_desk',
    'red_team',
    'command_library',
  ];
  for (const id of mainWingIds) {
    const w = WINGS[id];
    root.add(makeWalkway([0, 0, 0], w.position, 1.45, new THREE.Color(w.color).getHex()));
  }
  // Security bridge north to P = NP Quarantine Bunker
  const bridge = makeWalkway([0, 0, -5], WINGS.p_eq_np_search.position, 1.3, 0x22d3ee);
  root.add(bridge);

  // Flanking chasm trenches on the north rim emphasizing isolation
  const moat = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 3.2),
    new THREE.MeshStandardMaterial({
      color: 0x030712,
      roughness: 0.3,
      metalness: 0.8,
      emissive: 0x083344,
      emissiveIntensity: 0.5,
    })
  );
  moat.position.set(0, -0.02, -18.2);
  root.add(moat);

  // Somber stone trail from Proof Complexity / Barrier Desk to The Graveyard
  root.add(makeWalkway(WINGS.proof_complexity.position, WINGS.graveyard.position, 1.15, 0xef4444));
  root.add(makeWalkway(WINGS.barrier_desk.position, WINGS.graveyard.position, 1.0, 0x64748b));

  // Public contributor highway arriving from the East into Meta-Complexity Public Intake
  root.add(makeWalkway([31, 0, -2], [18.5, 0, -2], 1.75, 0x34d399));

  // ── 3. Base architectural plinth for every wing ───────────────────────────────
  const wingGroups = new Map<WingId, THREE.Group>();
  for (const wing of WING_LIST) {
    const g = new THREE.Group();
    g.position.set(wing.position[0], wing.position[1], wing.position[2]);
    g.userData = { wingId: wing.id };
    root.add(g);
    wingGroups.set(wing.id, g);

    const accent = new THREE.Color(wing.color).getHex();
    const sides = wing.id === 'red_team' ? 6 : wing.id === 'courthouse' ? 8 : wing.id === 'gct' ? 32 : 8;

    // Lower foundation step
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(wing.radius, wing.radius + 0.45, 0.36, sides),
      new THREE.MeshStandardMaterial({
        color: SLATE_DARK,
        roughness: 0.72,
        metalness: 0.32,
      })
    );
    base.position.y = 0.18;
    base.receiveShadow = true;
    base.castShadow = true;
    base.userData = { pickKind: 'wing', wingId: wing.id };
    g.add(base);
    wingPickMeshes.set(wing.id, base);

    // Upper floor slab
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(wing.radius - 0.35, wing.radius - 0.25, 0.14, sides),
      new THREE.MeshStandardMaterial({
        color: SLATE_MID,
        roughness: 0.65,
        metalness: 0.28,
      })
    );
    floor.position.y = 0.39;
    floor.receiveShadow = true;
    floor.userData = { pickKind: 'wing', wingId: wing.id };
    g.add(floor);

    // Glowing perimeter ring
    const trim = makeGlowRing(wing.radius - 0.22, 0.09, accent, wing.id === 'proof_complexity' ? 0.35 : 0.75);
    trim.position.y = 0.47;
    g.add(trim);

    // Subtle local wing point light (kept balanced so WebGL shader stays fast)
    if (wing.id !== 'graveyard') {
      const pt = new THREE.PointLight(
        accent,
        wing.id === 'meta_complexity' ? 14 : wing.id === 'courthouse' ? 18 : wing.id === 'proof_complexity' ? 4 : 9,
        15,
        1.8
      );
      pt.position.set(0, 3.6, 0);
      g.add(pt);
    }
  }

  // ── 4. Bespoke Architecture per Wing ──────────────────────────────────────────

  // [A] CENTRAL LEAN CHECKER COURTHOUSE
  const court = wingGroups.get('courthouse')!;
  const courtDais = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.7, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x1b2942, roughness: 0.4, metalness: 0.5 })
  );
  courtDais.position.y = 0.7;
  courtDais.castShadow = true;
  courtDais.receiveShadow = true;
  court.add(courtDais);

  // 6 Architectural Rotunda Columns
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 4.3, 12),
      new THREE.MeshStandardMaterial({ color: 0x263450, roughness: 0.5, metalness: 0.45 })
    );
    col.position.set(Math.cos(a) * 3.9, 2.55, Math.sin(a) * 3.9);
    col.castShadow = true;
    court.add(col);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.35, metalness: 0.8 })
    );
    cap.position.set(Math.cos(a) * 3.9, 4.7, Math.sin(a) * 3.9);
    court.add(cap);
  }
  // Open Crown Ring atop columns
  const crown = new THREE.Mesh(
    new THREE.TorusGeometry(3.9, 0.14, 12, 48),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x10b981,
      emissiveIntensity: 0.35,
      metalness: 0.6,
      roughness: 0.3,
    })
  );
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 4.78;
  court.add(crown);

  // Floating Verification Prism
  const courthousePrism = new THREE.Group();
  courthousePrism.position.y = 2.9;
  const coreOct = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.15,
      metalness: 0.3,
      transparent: true,
      opacity: 0.92,
    })
  );
  courthousePrism.add(coreOct);
  const wireOct = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xa7f3d0, wireframe: true, transparent: true, opacity: 0.5 })
  );
  courthousePrism.add(wireOct);
  court.add(courthousePrism);

  const courthouseOuterRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.65, 0.055, 10, 48),
    new THREE.MeshStandardMaterial({
      color: BRASS,
      emissive: 0x34d399,
      emissiveIntensity: 0.3,
      metalness: 0.85,
      roughness: 0.2,
    })
  );
  courthouseOuterRing.position.y = 2.9;
  court.add(courthouseOuterRing);

  const courthouseInnerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.32, 0.04, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.75 })
  );
  courthouseInnerRing.position.y = 2.9;
  court.add(courthouseInnerRing);

  const courthouseBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.85, 9.5, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  courthouseBeam.position.y = 5.4;
  court.add(courthouseBeam);

  // [B] META-COMPLEXITY FOUNDRY + PUBLIC INTAKE GATE
  const meta = wingGroups.get('meta_complexity')!;
  // Illuminated Boolean Logic-Gate Table in center
  const benchBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.75, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 })
  );
  benchBase.position.set(0.2, 0.82, 0);
  benchBase.castShadow = true;
  meta.add(benchBase);

  const circuitBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 0.08, 1.25),
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    })
  );
  circuitBoard.position.set(0.2, 1.24, 0);
  meta.add(circuitBoard);

  // Miniature glowing logic gate blocks (AND / OR / NOT) on the circuit table
  const gateColors = [0x34d399, 0xfbbf24, 0xf43f5e, 0x38bdf8, 0x34d399, 0xfbbf24];
  for (let i = 0; i < 6; i++) {
    const gx = -0.6 + (i % 3) * 0.8;
    const gz = i < 3 ? -0.28 : 0.28;
    const gate = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.18, 0.22),
      new THREE.MeshBasicMaterial({ color: gateColors[i] })
    );
    gate.position.set(gx, 1.38, gz);
    meta.add(gate);
  }

  // Tall glowing exact-table ledger wall cleanly tucked at the north rim of Foundry
  const ledgerFrame = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.0, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x131d33,
      emissive: 0xb45309,
      emissiveIntensity: 0.22,
      roughness: 0.4,
    })
  );
  ledgerFrame.position.set(0.0, 1.5, -4.35);
  ledgerFrame.castShadow = true;
  meta.add(ledgerFrame);
  // Rows of tiny glowing checked-table bars on the ledger
  for (let row = 0; row < 5; row++) {
    const barW = 1.3 + ((row * 37) % 18) * 0.1;
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(barW, 0.11, 0.05),
      new THREE.MeshBasicMaterial({ color: row === 0 ? 0x34d399 : 0xfbbf24 })
    );
    bar.position.set(-1.45 + barW / 2, 2.12 - row * 0.29, -4.25);
    meta.add(bar);
  }

  // Eastern Public Intake Gate Archway (350+ external public agents arrive here!)
  const archGroup = new THREE.Group();
  archGroup.position.set(4.5, 0.45, 0);
  const pillarL = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 3.2, 0.45),
    new THREE.MeshStandardMaterial({ color: SLATE_LIGHT, metalness: 0.5, roughness: 0.4 })
  );
  pillarL.position.set(0, 1.6, -1.35);
  pillarL.castShadow = true;
  archGroup.add(pillarL);
  const pillarR = pillarL.clone();
  pillarR.position.z = 1.35;
  archGroup.add(pillarR);
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.36, 3.3),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x10b981,
      emissiveIntensity: 0.4,
    })
  );
  lintel.position.set(0, 3.25, 0);
  archGroup.add(lintel);

  const intakeGateRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.055, 10, 36),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.82 })
  );
  intakeGateRing.rotation.y = Math.PI / 2;
  intakeGateRing.position.set(0, 1.65, 0);
  archGroup.add(intakeGateRing);
  meta.add(archGroup);

  addLampPost(meta, -3.4, -2.5, 0xfbbf24);
  addLampPost(meta, -3.4, 2.6, 0xfbbf24);

  // [C] CIRCUIT LOWER BOUNDS LAB
  const clb = wingGroups.get('circuit_lower_bounds')!;
  // Terraced circuit-depth wall rising toward the O(n^1.01) beacon
  for (let tier = 0; tier < 4; tier++) {
    const w = 3.8 - tier * 0.65;
    const h = 0.55 + tier * 0.55;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, 0.72),
      new THREE.MeshStandardMaterial({
        color: tier === 3 ? 0x1e3a5f : SLATE_LIGHT,
        emissive: tier === 3 ? 0x0ea5e9 : 0x0284c7,
        emissiveIntensity: 0.14 + tier * 0.09,
        roughness: 0.45,
        metalness: 0.45,
      })
    );
    step.position.set(0, 0.45 + h / 2, -2.3 - tier * 0.32);
    step.castShadow = true;
    clb.add(step);
  }
  const clbFrontierBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
  );
  clbFrontierBeacon.position.set(0, 3.7, -3.25);
  clb.add(clbFrontierBeacon);
  addLampPost(clb, -3.2, -1.8, 0x38bdf8);
  addLampPost(clb, 3.2, -1.8, 0x38bdf8);

  // [D] GCT CRYSTAL OBSERVATORY
  const gct = wingGroups.get('gct')!;
  // Delicate open geodesic dome frame
  const domeWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.2, 1),
    new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    })
  );
  domeWire.position.y = 1.9;
  domeWire.scale.set(1, 0.78, 1);
  gct.add(domeWire);

  // Floating Algebraic Geometry Crystal (perm vs det)
  const gctCrystal = new THREE.Group();
  gctCrystal.position.set(0, 2.45, 0);
  const poly = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 0),
    new THREE.MeshStandardMaterial({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.8,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.82,
    })
  );
  gctCrystal.add(poly);
  const innerFacet = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.55, 0),
    new THREE.MeshBasicMaterial({ color: 0xe9d5ff, wireframe: true })
  );
  gctCrystal.add(innerFacet);
  gct.add(gctCrystal);

  const gctRings: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(1.42 + i * 0.34, 0.035, 8, 48),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0xc084fc : 0x818cf8,
        transparent: true,
        opacity: 0.65,
      })
    );
    r.position.set(0, 2.45, 0);
    r.rotation.x = i === 0 ? Math.PI / 3 : -Math.PI / 4;
    gct.add(r);
    gctRings.push(r);
  }

  // [E] PROOF COMPLEXITY WING (Visibly parked / dimmed with amber hazard beacons)
  const pcx = wingGroups.get('proof_complexity')!;
  for (let i = 0; i < 5; i++) {
    const stackH = 1.6 + (i % 3) * 0.75;
    const stack = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, stackH, 1.25),
      new THREE.MeshStandardMaterial({
        color: 0x1c2233,
        emissive: 0x9a3412,
        emissiveIntensity: 0.16,
        roughness: 0.7,
        metalness: 0.35,
      })
    );
    stack.position.set(-2.3 + i * 1.15, 0.45 + stackH / 2, -2.5);
    stack.castShadow = true;
    pcx.add(stack);
  }
  // Amber "PARKED" perimeter caution beacons
  const parkedBeacons: THREE.Mesh[] = [];
  for (const [bx, bz] of [
    [-3.1, 2.3],
    [3.1, 2.3],
    [-3.1, -2.6],
    [3.1, -2.6],
  ]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.11, 0.9, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155 })
    );
    post.position.set(bx, 0.9, bz);
    pcx.add(post);
    const top = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfb923c })
    );
    top.position.set(bx, 1.42, bz);
    pcx.add(top);
    parkedBeacons.push(top);
  }

  // [F] THE BARRIER DESK — Three Literal Monumental Obelisk Gates
  const barrier = wingGroups.get('barrier_desk')!;
  const barrierScans: THREE.Mesh[] = [];
  const gateOffsets = [-2.2, 0, 2.2];
  for (let i = 0; i < 3; i++) {
    const gx = gateOffsets[i];
    const gateGroup = new THREE.Group();
    gateGroup.position.set(gx, 0.45, -1.65);

    const leftMonolith = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 3.6 + (i === 1 ? 0.55 : 0), 0.52),
      new THREE.MeshStandardMaterial({
        color: 0x111c2d,
        emissive: 0x0f766e,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.65,
      })
    );
    leftMonolith.position.set(-0.62, (3.6 + (i === 1 ? 0.55 : 0)) / 2, 0);
    leftMonolith.castShadow = true;
    gateGroup.add(leftMonolith);

    const rightMonolith = leftMonolith.clone();
    rightMonolith.position.x = 0.62;
    gateGroup.add(rightMonolith);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.26, 0.6),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.5,
      })
    );
    cap.position.y = 3.7 + (i === 1 ? 0.55 : 0);
    gateGroup.add(cap);

    // Translucent teal barrier energy plane scanning approaches
    const scanPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 3.2),
      new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    scanPlane.position.y = 1.75;
    gateGroup.add(scanPlane);
    barrierScans.push(scanPlane);

    barrier.add(gateGroup);
  }

  // [G] RED TEAM WAR ROOM
  const red = wingGroups.get('red_team')!;
  const warTable = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.35, 0.85, 6),
    new THREE.MeshStandardMaterial({
      color: 0x1e1424,
      emissive: 0x881337,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.5,
    })
  );
  warTable.position.set(0, 0.88, -1.2);
  warTable.castShadow = true;
  red.add(warTable);

  const radarRing = makeGlowRing(1.45, 0.06, 0xfb7185, 0.85);
  radarRing.position.set(0, 1.32, -1.2);
  red.add(radarRing);

  const redTeamSweep = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 24, 0, Math.PI / 3.2),
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  redTeamSweep.rotation.x = -Math.PI / 2;
  redTeamSweep.position.set(0, 1.33, -1.2);
  red.add(redTeamSweep);
  addLampPost(red, -2.9, -2.0, 0xf43f5e);
  addLampPost(red, 2.9, -2.0, 0xf43f5e);

  // [H] COMMAND MEZZANINE & LIBRARY
  const cmd = wingGroups.get('command_library')!;
  // Three golden Foundation Pillars (Cook-Levin, 3-SAT, Ladner)
  for (let i = 0; i < 3; i++) {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 2.8 + i * 0.25, 12),
      new THREE.MeshStandardMaterial({
        color: BRASS,
        emissive: 0xb45309,
        emissiveIntensity: 0.25,
        metalness: 0.78,
        roughness: 0.28,
      })
    );
    pillar.position.set(-2.6 + i * 1.0, 1.85, 3.3);
    pillar.castShadow = true;
    cmd.add(pillar);
  }
  // Ops CPU Slot Racks cleanly positioned at the outer rim with glowing LED strips
  for (let i = 0; i < 3; i++) {
    const rx = 2.9 + i * 0.72;
    const rz = -3.3;
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 1.85, 0.65),
      new THREE.MeshStandardMaterial({
        color: 0x111a2e,
        emissive: 0x92400e,
        emissiveIntensity: 0.2,
        roughness: 0.42,
        metalness: 0.65,
      })
    );
    rack.position.set(rx, 1.38, rz);
    rack.castShadow = true;
    cmd.add(rack);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.08, 0.04),
      new THREE.MeshBasicMaterial({ color: i === 0 ? 0x34d399 : 0xfbbf24 })
    );
    led.position.set(rx, 2.02, rz + 0.34);
    cmd.add(led);
  }
  // News Broadcast Antenna Spire (seat-news-1)
  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 4.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 })
  );
  spire.position.set(4.3, 2.65, 0.4);
  spire.castShadow = true;
  cmd.add(spire);
  const newsBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xfcd34d })
  );
  newsBeacon.position.set(4.3, 4.95, 0.4);
  cmd.add(newsBeacon);
  addLampPost(cmd, -4.1, -2.6, 0xfbbf24);

  // [I] P = NP QUARANTINE BUNKER (Frosted Containment Glass Enclosure)
  const bunker = wingGroups.get('p_eq_np_search')!;
  const glassWall = new THREE.Mesh(
    new THREE.CylinderGeometry(3.45, 3.45, 3.0, 8, 1, true),
    new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.22,
      transparent: true,
      opacity: 0.22,
      roughness: 0.25,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glassWall.position.y = 1.95;
  bunker.add(glassWall);

  // Structural corner mullions around the frosted glass
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 3.25, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    rib.position.set(Math.cos(a) * 3.45, 2.0, Math.sin(a) * 3.45);
    bunker.add(rib);
  }
  const quarantineRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.52, 0.075, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.75 })
  );
  quarantineRing.rotation.x = Math.PI / 2;
  quarantineRing.position.y = 3.55;
  bunker.add(quarantineRing);

  // [J] THE GRAVEYARD TERRACE — Instanced Memorial Monoliths
  const grave = wingGroups.get('graveyard')!;
  const stoneCount = 135;
  const stoneGeo = new THREE.BoxGeometry(0.24, 1.0, 0.14);
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.32,
    roughness: 0.6,
    metalness: 0.35,
  });
  const instancedStones = new THREE.InstancedMesh(stoneGeo, stoneMat, stoneCount);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let ring = 0; ring < 4; ring++) {
    const r = 1.65 + ring * 0.85;
    const countInRing = 18 + ring * 10;
    for (let j = 0; j < countInRing && idx < stoneCount; j++) {
      const a = (j / countInRing) * Math.PI * 2 + ring * 0.2;
      const h = 0.45 + ((idx * 17) % 10) * 0.11;
      dummy.position.set(Math.cos(a) * r, 0.45 + h / 2, Math.sin(a) * r);
      dummy.rotation.set(0, -a + Math.PI / 2, 0);
      dummy.scale.set(1, h, 1);
      dummy.updateMatrix();
      instancedStones.setMatrixAt(idx, dummy.matrix);
      idx++;
    }
  }
  instancedStones.castShadow = true;
  instancedStones.receiveShadow = true;
  grave.add(instancedStones);

  // Central Memorial Brazier
  const brazier = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.72, 0.85, 8),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 })
  );
  brazier.position.y = 0.85;
  grave.add(brazier);

  const graveyardFlame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.36, 0),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  graveyardFlame.position.y = 1.65;
  grave.add(graveyardFlame);

  const gravePt = new THREE.PointLight(0xf43f5e, 6, 12, 1.9);
  gravePt.position.set(0, 2.4, 0);
  grave.add(gravePt);

  return {
    courthousePrism,
    courthouseOuterRing,
    courthouseInnerRing,
    courthouseBeam,
    gctCrystal,
    gctRings,
    redTeamSweep,
    barrierScans,
    quarantineRing,
    newsBeacon,
    parkedBeacons,
    graveyardFlame,
    clbFrontierBeacon,
    intakeGateRing,
    wingPickMeshes,
  };
}
