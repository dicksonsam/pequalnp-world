import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { buildObservatoryWorld, type AnimatedWorldParts } from './buildWings';
import {
  getSeatProfile,
  getSeatWorldPosition,
  WINGS,
  WING_LIST,
} from '../data/worldConfig';
import type {
  CameraMode,
  LiveData,
  ProjectedMarker,
  WingId,
  WorldSnapshot,
} from '../types/pnp';

interface AgentNode {
  id: string;
  wingId: WingId;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  halo: THREE.Mesh;
  screenGlow: THREE.Mesh;
  subagentGroup: THREE.Group;
  worldPos: THREE.Vector3;
  facingAngle: number;
  baseColor: THREE.Color;
  verb: string;
  subagentsNow: number;
  active: boolean;
  phase: number;
}

interface FlyingPacket {
  curve: THREE.QuadraticBezierCurve3;
  mesh: THREE.Mesh;
  trailLine: THREE.Line;
  progress: number;
  speed: number;
  isChecker: boolean;
  accepted?: boolean;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface PublicCourier {
  mesh: THREE.Mesh;
  progress: number;
  speed: number;
  laneOffset: number;
}

export interface EngineCallbacks {
  onSelectWing: (wingId: WingId) => void;
  onSelectAgent: (seatId: string) => void;
  onHoverChange?: (hover: { kind: 'wing' | 'agent'; id: string } | null) => void;
  onMarkersUpdate?: (markers: ProjectedMarker[]) => void;
  onReplayPulse?: (info: { kind: 'message' | 'checker'; text: string; tone: 'emerald' | 'rose' | 'amber' | 'cyan' }) => void;
}

const GLOBAL_CAM_POS = new THREE.Vector3(16, 33, 41);
const GLOBAL_CAM_TARGET = new THREE.Vector3(-4.0, 0.5, -2.5);

export class ObservatoryEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private worldParts: AnimatedWorldParts;

  private agents = new Map<string, AgentNode>();
  private agentTemplate: THREE.Group | null = null;
  private agentPickables: THREE.Object3D[] = [];
  private selectionRing: THREE.Mesh;

  private packets: FlyingPacket[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private couriers: PublicCourier[] = [];
  private courierGroup = new THREE.Group();

  private cameraMode: CameraMode = 'global';
  private activeWingId: WingId = 'courthouse';
  private selectedSeatId: string | null = null;

  private isTransitioning = false;
  private transitionTime = 0;
  private transitionDuration = 1.05;
  private camStartPos = new THREE.Vector3();
  private camEndPos = new THREE.Vector3();
  private targetStart = new THREE.Vector3();
  private targetEnd = new THREE.Vector3();

  private world: WorldSnapshot | null = null;
  private replayMode = false;
  private replayIndex = 0;
  private lastPacketSpawn = 0;
  private lastCheckerSpawn = 0;
  private lastMarkerEmit = 0;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private hoveredKey: string | null = null;

  private rafId = 0;
  private clock = new THREE.Clock();
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060b16);
    this.scene.fog = new THREE.FogExp2(0x060b16, 0.0115);

    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 240);
    this.camera.position.copy(GLOBAL_CAM_POS);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI / 2.12;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 78;
    this.controls.target.copy(GLOBAL_CAM_TARGET);
    this.controls.addEventListener('start', () => {
      // Let user smoothly take over if they drag during a glide
      this.isTransitioning = false;
    });

    this.setupLighting();
    this.worldParts = buildObservatoryWorld(this.scene);
    this.scene.add(this.courierGroup);
    this.initPublicCouriers(24);

    // Selection beacon ring under currently selected agent
    const selGeo = new THREE.RingGeometry(0.62, 0.82, 32);
    selGeo.rotateX(-Math.PI / 2);
    this.selectionRing = new THREE.Mesh(
      selGeo,
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      })
    );
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.loadBlenderAssets();

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.animate();
  }

  private setupLighting() {
    // Cool moonlit ambient sky + warm observatory bounce
    const hemi = new THREE.HemisphereLight(0x7aa2f7, 0x1e1b2e, 0.9);
    this.scene.add(hemi);

    // Crisp architectural key light
    const dir = new THREE.DirectionalLight(0xe0ecff, 1.55);
    dir.position.set(26, 42, 22);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    dir.shadow.camera.near = 5;
    dir.shadow.camera.far = 115;
    const d = 38;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    dir.shadow.bias = -0.0005;
    this.scene.add(dir);

    // Warm golden rim fill from south-east
    const rim = new THREE.DirectionalLight(0xf59e0b, 0.65);
    rim.position.set(-28, 18, -22);
    this.scene.add(rim);
  }

  private loadBlenderAssets() {
    const loader = new GLTFLoader();
    const modelsBase = `${import.meta.env.BASE_URL}models/`;

    // Load Blender-sculpted hero agent figurine
    loader.load(
      `${modelsBase}agent_figurine.glb`,
      (gltf) => {
        if (this.disposed) return;
        this.agentTemplate = gltf.scene;
        this.agentTemplate.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        // Upgrade any already-spawned agents with the Blender silhouette
        if (this.world) {
          this.syncAgents(this.world.live);
        }
      },
      undefined,
      () => {
        // Fallback procedural figurine already active
      }
    );

    // Load Blender-sculpted Lean Courthouse architectural astrolabe accent
    loader.load(
      `${modelsBase}lean_monument.glb`,
      (gltf) => {
        if (this.disposed) return;
        const model = gltf.scene;
        model.position.set(0, 0.98, 0);
        model.scale.setScalar(1.0);
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        this.scene.add(model);
      },
      undefined,
      () => {}
    );

    // Load Blender-sculpted GCT algebraic surface monument
    loader.load(
      `${modelsBase}gct_sculpture.glb`,
      (gltf) => {
        if (this.disposed) return;
        const model = gltf.scene;
        model.scale.setScalar(0.95);
        model.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.castShadow = true;
          }
        });
        this.worldParts.gctCrystal.add(model);
      },
      undefined,
      () => {}
    );
  }

  private initPublicCouriers(count: number) {
    const geo = new THREE.SphereGeometry(0.14, 10, 10);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xfbbf24 : 0x34d399,
      });
      const mesh = new THREE.Mesh(geo, mat);
      this.courierGroup.add(mesh);
      this.couriers.push({
        mesh,
        progress: Math.random(),
        speed: 0.14 + Math.random() * 0.12,
        laneOffset: (Math.random() - 0.5) * 1.1,
      });
    }
  }

  public setWorldData(world: WorldSnapshot) {
    const prevRunCount = this.world?.live.checker_runs.length ?? 0;
    const prevMsgAt = this.world?.live.messages[0]?.at ?? null;
    this.world = world;
    this.syncAgents(world.live);

    // If genuinely new live data arrived on a poll, fire immediate visual bursts!
    if (prevRunCount > 0 && world.live.checker_runs.length > prevRunCount) {
      const newest = world.live.checker_runs[world.live.checker_runs.length - 1];
      this.spawnCheckerBeam(newest.seat, newest.accepted);
    }
    if (prevMsgAt && world.live.messages[0]?.at && world.live.messages[0].at !== prevMsgAt) {
      const m = world.live.messages[0];
      this.spawnMessageArc(m.from, m.to);
    }
  }

  public setReplayMode(enabled: boolean) {
    this.replayMode = enabled;
    this.replayIndex = 0;
  }

  /**
   * On mobile touch screens, locking orbit controls lets vertical finger swipes
   * scroll the page naturally (`touch-action: pan-y`) while taps still pick wings/agents.
   */
  public setInteractionLocked(locked: boolean) {
    this.controls.enabled = !locked;
    this.renderer.domElement.style.touchAction = locked ? 'pan-y' : 'none';
    this.renderer.domElement.style.cursor = locked ? 'default' : 'grab';
  }

  private createAgentMesh(seatId: string, colorHex: string): {
    root: THREE.Group;
    bodyGroup: THREE.Group;
    halo: THREE.Mesh;
    screenGlow: THREE.Mesh;
    subagentGroup: THREE.Group;
  } {
    const root = new THREE.Group();
    const color = new THREE.Color(colorHex);

    // Workstation desk pedestal
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.58, 0.52),
      new THREE.MeshStandardMaterial({
        color: 0x172033,
        roughness: 0.55,
        metalness: 0.45,
      })
    );
    desk.position.set(0, 0.74, 0.52);
    desk.castShadow = true;
    desk.receiveShadow = true;
    desk.userData = { pickKind: 'agent', seatId };
    root.add(desk);

    // Tilted glowing holographic theorem screen on desk
    const screenGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.42, 0.05),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: color,
        emissiveIntensity: 0.9,
        roughness: 0.25,
      })
    );
    screenGlow.position.set(0, 1.18, 0.62);
    screenGlow.rotation.x = -0.32;
    screenGlow.userData = { pickKind: 'agent', seatId };
    root.add(screenGlow);

    // Agent figurine body group
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(0, 0.46, -0.05);

    if (this.agentTemplate) {
      const cloned = this.agentTemplate.clone(true);
      cloned.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.userData = { pickKind: 'agent', seatId };
          const tag = `${mesh.name} ${mesh.parent?.name ?? ''}`.toLowerCase();
          if (tag.includes('accent') || tag.includes('visor') || tag.includes('core')) {
            mesh.material = new THREE.MeshStandardMaterial({
              color,
              emissive: color,
              emissiveIntensity: 0.95,
              roughness: 0.2,
              metalness: 0.3,
            });
          } else {
            mesh.material = new THREE.MeshStandardMaterial({
              color: 0x24324d,
              emissive: color,
              emissiveIntensity: 0.14,
              roughness: 0.38,
              metalness: 0.5,
            });
          }
        }
      });
      bodyGroup.userData.isBlender = true;
      bodyGroup.add(cloned);
    } else {
      // Crisp stylized procedural fallback figurine
      const cloak = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.85, 8),
        new THREE.MeshStandardMaterial({
          color: 0x24324d,
          emissive: color,
          emissiveIntensity: 0.18,
          roughness: 0.42,
          metalness: 0.48,
        })
      );
      cloak.position.y = 0.45;
      cloak.castShadow = true;
      cloak.userData = { pickKind: 'agent', seatId };
      bodyGroup.add(cloak);

      const coreBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.21, 0.038, 8, 24),
        new THREE.MeshBasicMaterial({ color })
      );
      coreBand.rotation.x = Math.PI / 2;
      coreBand.position.y = 0.68;
      bodyGroup.add(coreBand);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 14, 14),
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          roughness: 0.3,
          metalness: 0.55,
        })
      );
      head.position.y = 1.02;
      head.castShadow = true;
      head.userData = { pickKind: 'agent', seatId };
      bodyGroup.add(head);

      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.09, 0.14),
        new THREE.MeshBasicMaterial({ color })
      );
      visor.position.set(0, 1.03, 0.15);
      visor.userData = { pickKind: 'agent', seatId };
      bodyGroup.add(visor);
    }

    root.add(bodyGroup);

    // Overhead status halo
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.025, 8, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.82, -0.05);
    root.add(halo);

    // Invisible generous hit-sphere so clicking agents is effortless even from bird's-eye view
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 8, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitSphere.position.set(0, 1.0, 0.15);
    hitSphere.userData = { pickKind: 'agent', seatId };
    root.add(hitSphere);

    const subagentGroup = new THREE.Group();
    subagentGroup.position.set(0, 1.95, 0);
    root.add(subagentGroup);

    return { root, bodyGroup, halo, screenGlow, subagentGroup };
  }

  private syncAgents(live: LiveData) {
    // Clear existing if upgrading to Blender template
    if (this.agentTemplate && this.agents.size > 0) {
      const sample = this.agents.values().next().value;
      if (sample && !sample.bodyGroup.userData.isBlender) {
        for (const a of this.agents.values()) {
          this.scene.remove(a.root);
        }
        this.agents.clear();
        this.agentPickables = [];
      }
    }

    for (const seat of live.seats) {
      const profile = getSeatProfile(seat.id, seat.program);
      const posArr = getSeatWorldPosition(seat.id, seat.program);
      const verb = seat.current_activity?.verb ?? 'idle';

      let node = this.agents.get(seat.id);
      if (!node) {
        const built = this.createAgentMesh(seat.id, profile.color);
        built.root.position.set(posArr[0], posArr[1], posArr[2]);
        built.root.rotation.y = profile.facingAngle;
        this.scene.add(built.root);
        this.agentPickables.push(built.root);

        node = {
          id: seat.id,
          wingId: profile.wingId,
          ...built,
          worldPos: new THREE.Vector3(posArr[0], posArr[1], posArr[2]),
          facingAngle: profile.facingAngle,
          baseColor: new THREE.Color(profile.color),
          verb,
          subagentsNow: seat.subagents_now,
          active: seat.active,
          phase: Math.random() * Math.PI * 2,
        };
        this.agents.set(seat.id, node);
      } else {
        node.verb = verb;
        node.subagentsNow = seat.subagents_now;
        node.active = seat.active;
      }

      // Sync orbiting subagent drones if subagents_now > 0
      const desiredDrones = Math.min(seat.subagents_now, 5);
      while (node.subagentGroup.children.length < desiredDrones) {
        const idx = node.subagentGroup.children.length;
        const drone = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.13, 0),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        const angle = (idx / Math.max(desiredDrones, 1)) * Math.PI * 2;
        drone.position.set(Math.cos(angle) * 0.72, 0.12, Math.sin(angle) * 0.72);
        node.subagentGroup.add(drone);
      }
      while (node.subagentGroup.children.length > desiredDrones) {
        node.subagentGroup.remove(node.subagentGroup.children[node.subagentGroup.children.length - 1]);
      }

      // Color halo based on live verb
      const haloMat = node.halo.material as THREE.MeshBasicMaterial;
      if (verb === 'checking') haloMat.color.setHex(0x34d399);
      else if (verb === 'reviewing') haloMat.color.setHex(0xf43f5e);
      else if (verb === 'directing') haloMat.color.setHex(0x38bdf8);
      else if (verb === 'idle') haloMat.color.setHex(0x475569);
      else haloMat.color.copy(node.baseColor);
    }
  }

  public focusGlobal() {
    this.cameraMode = 'global';
    this.selectedSeatId = null;
    this.selectionRing.visible = false;
    this.startCameraGlide(GLOBAL_CAM_POS, GLOBAL_CAM_TARGET, 1.05);
  }

  public focusWing(wingId: WingId) {
    const wing = WINGS[wingId];
    this.cameraMode = 'room';
    this.activeWingId = wingId;
    this.selectedSeatId = null;
    this.selectionRing.visible = false;
    this.startCameraGlide(
      new THREE.Vector3(...wing.roomCamPos),
      new THREE.Vector3(...wing.roomCamTarget),
      0.95
    );
  }

  public focusAgent(seatId: string, mode: 'agent' | 'room' = 'agent') {
    const agent = this.agents.get(seatId);
    const profile = getSeatProfile(seatId);
    const wing = WINGS[profile.wingId];
    this.activeWingId = profile.wingId;
    this.selectedSeatId = seatId;

    const pos = agent ? agent.worldPos : new THREE.Vector3(...getSeatWorldPosition(seatId));
    this.selectionRing.position.set(pos.x, 0.49, pos.z);
    this.selectionRing.visible = true;

    if (mode === 'room') {
      this.cameraMode = 'room';
      this.startCameraGlide(
        new THREE.Vector3(...wing.roomCamPos),
        new THREE.Vector3(pos.x, 1.25, pos.z),
        0.9
      );
      return;
    }

    // Over-the-shoulder / Agent Desk POV — elevated clear angle looking past desk into room
    this.cameraMode = 'agent';
    const angle = agent ? agent.facingAngle : profile.facingAngle;
    const forward = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const right = new THREE.Vector3(Math.cos(angle), 0, -Math.sin(angle));

    const camPos = pos
      .clone()
      .addScaledVector(forward, -2.35)
      .addScaledVector(right, 0.9)
      .add(new THREE.Vector3(0, 2.55, 0));

    const camTarget = pos
      .clone()
      .addScaledVector(forward, 2.2)
      .add(new THREE.Vector3(0, 1.05, 0));

    this.startCameraGlide(camPos, camTarget, 0.9);
  }

  public getCameraState(): { mode: CameraMode; wingId: WingId; seatId: string | null } {
    return {
      mode: this.cameraMode,
      wingId: this.activeWingId,
      seatId: this.selectedSeatId,
    };
  }

  private startCameraGlide(endPos: THREE.Vector3, endTarget: THREE.Vector3, duration = 0.95) {
    this.camStartPos.copy(this.camera.position);
    this.camEndPos.copy(endPos);
    this.targetStart.copy(this.controls.target);
    this.targetEnd.copy(endTarget);
    this.transitionTime = 0;
    this.transitionDuration = duration;
    this.isTransitioning = true;
  }

  public spawnMessageArc(fromId: string, toId: string) {
    if (this.packets.length > 26) return;
    const start =
      fromId === 'operator'
        ? new THREE.Vector3(11, 5.2, 11)
        : new THREE.Vector3(...getSeatWorldPosition(fromId)).add(new THREE.Vector3(0, 1.65, 0));
    const end =
      toId === 'operator'
        ? new THREE.Vector3(11, 5.2, 11)
        : new THREE.Vector3(...getSeatWorldPosition(toId)).add(new THREE.Vector3(0, 1.65, 0));

    if (start.distanceTo(end) < 0.6) return;

    const mid = start.clone().add(end).multiplyScalar(0.5);
    mid.y += Math.min(8.5, 2.4 + start.distanceTo(end) * 0.22);

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const isRed = fromId.includes('redteam') || toId.includes('redteam');
    const isAlg = fromId.includes('alg') || toId.includes('alg');
    const color = isRed ? 0xfb7185 : isAlg ? 0x22d3ee : 0xfbbf24;

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshBasicMaterial({ color })
    );
    this.scene.add(mesh);

    const pts = curve.getPoints(28);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const trailLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.36 })
    );
    this.scene.add(trailLine);

    this.packets.push({
      curve,
      mesh,
      trailLine,
      progress: 0,
      speed: this.replayMode ? 0.95 : 0.52,
      isChecker: false,
    });
  }

  public spawnCheckerBeam(seatId: string, accepted: boolean) {
    if (this.packets.length > 26) return;
    const start = new THREE.Vector3(...getSeatWorldPosition(seatId)).add(new THREE.Vector3(0, 1.6, 0));
    const end = new THREE.Vector3(0, 2.9, 0);
    const mid = start.clone().add(end).multiplyScalar(0.5);
    mid.y += 3.2;

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const color = accepted ? 0x34d399 : 0xf43f5e;

    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      new THREE.MeshBasicMaterial({ color })
    );
    this.scene.add(mesh);

    const pts = curve.getPoints(24);
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const trailLine = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.48 })
    );
    this.scene.add(trailLine);

    this.packets.push({
      curve,
      mesh,
      trailLine,
      progress: 0,
      speed: this.replayMode ? 1.25 : 0.72,
      isChecker: true,
      accepted,
    });
  }

  private spawnCourthouseShockwave(accepted: boolean) {
    const color = accepted ? 0x34d399 : 0xf43f5e;
    const geo = new THREE.RingGeometry(0.85, 1.05, 36);
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      })
    );
    mesh.position.set(0, 1.15, 0);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 1.15, maxScale: 5.8 });

    // Briefly pulse vertical beam color
    const beamMat = this.worldParts.courthouseBeam.material as THREE.MeshBasicMaterial;
    beamMat.color.setHex(color);
    beamMat.opacity = 0.24;
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) return; // User was orbiting, not clicking

    const hit = this.pick(e.clientX, e.clientY);
    if (!hit) return;
    if (hit.kind === 'agent') {
      this.callbacks.onSelectAgent(hit.id);
    } else {
      this.callbacks.onSelectWing(hit.id as WingId);
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const hit = this.pick(e.clientX, e.clientY);
    const key = hit ? `${hit.kind}:${hit.id}` : null;
    if (key !== this.hoveredKey) {
      this.hoveredKey = key;
      this.renderer.domElement.style.cursor = hit
        ? 'pointer'
        : this.controls.enabled
          ? 'grab'
          : 'default';
      this.callbacks.onHoverChange?.(hit);
    }
  };

  private pick(clientX: number, clientY: number): { kind: 'wing' | 'agent'; id: string } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Prioritize agents over wing floors
    const agentHits = this.raycaster.intersectObjects(this.agentPickables, true);
    for (const h of agentHits) {
      const ud = h.object.userData;
      if (ud?.pickKind === 'agent' && ud.seatId) {
        return { kind: 'agent', id: ud.seatId as string };
      }
    }

    const wingMeshes = [...this.worldParts.wingPickMeshes.values()];
    const wingHits = this.raycaster.intersectObjects(wingMeshes, false);
    for (const h of wingHits) {
      const ud = h.object.userData;
      if (ud?.pickKind === 'wing' && ud.wingId) {
        return { kind: 'wing', id: ud.wingId as string };
      }
    }

    return null;
  }

  private handleResize() {
    const w = Math.max(this.container.clientWidth, 1);
    const h = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private emitProjectedMarkers() {
    if (!this.callbacks.onMarkersUpdate) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    const markers: ProjectedMarker[] = [];
    const v = new THREE.Vector3();

    // Always project wing labels in global mode; in room/agent mode show active wing + nearby agents
    for (const wing of WING_LIST) {
      if (this.cameraMode !== 'global' && wing.id !== this.activeWingId) continue;
      v.set(wing.position[0], wing.id === 'courthouse' ? 5.6 : 4.2, wing.position[2]);
      v.project(this.camera);
      const visible = v.z < 1 && v.x >= -1.05 && v.x <= 1.05 && v.y >= -1.05 && v.y <= 1.05;
      markers.push({
        id: wing.id,
        kind: 'wing',
        label: wing.shortName,
        sublabel: wing.statusBadge,
        x: (v.x * 0.5 + 0.5) * width,
        y: (-v.y * 0.5 + 0.5) * height,
        visible,
        color: wing.color,
        wingId: wing.id,
        priority: 2,
      });
    }

    // Project agent badges when inside a room or agent POV (or selected agent)
    if (this.cameraMode !== 'global') {
      for (const agent of this.agents.values()) {
        if (agent.wingId !== this.activeWingId && agent.id !== this.selectedSeatId) continue;
        v.set(agent.worldPos.x, 2.25, agent.worldPos.z);
        v.project(this.camera);
        const visible = v.z < 1 && v.x >= -1.02 && v.x <= 1.02 && v.y >= -1.02 && v.y <= 1.02;
        const profile = getSeatProfile(agent.id);
        markers.push({
          id: agent.id,
          kind: 'agent',
          label: profile.displayName.split(' · ')[0],
          sublabel: agent.verb !== 'idle' ? agent.verb : 'standby',
          x: (v.x * 0.5 + 0.5) * width,
          y: (-v.y * 0.5 + 0.5) * height,
          visible,
          color: profile.color,
          wingId: agent.wingId,
          active: agent.id === this.selectedSeatId,
          priority: 1,
        });
      }
    }

    this.callbacks.onMarkersUpdate(markers);
  }

  private animate = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // 1. Smooth camera glide
    if (this.isTransitioning) {
      this.transitionTime += dt;
      const raw = Math.min(this.transitionTime / this.transitionDuration, 1);
      // Cubic ease-in-out
      const t = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2;
      this.camera.position.lerpVectors(this.camStartPos, this.camEndPos, t);
      this.controls.target.lerpVectors(this.targetStart, this.targetEnd, t);
      if (raw >= 1) this.isTransitioning = false;
    }
    this.controls.update();

    // 2. Ambient world animations
    this.worldParts.courthousePrism.rotation.y = elapsed * 0.55;
    this.worldParts.courthousePrism.position.y = 2.95 + Math.sin(elapsed * 1.6) * 0.16;
    this.worldParts.courthouseOuterRing.rotation.x = Math.PI / 3 + elapsed * 0.4;
    this.worldParts.courthouseOuterRing.rotation.y = elapsed * 0.3;
    this.worldParts.courthouseInnerRing.rotation.x = -Math.PI / 4 - elapsed * 0.65;
    this.worldParts.courthouseInnerRing.rotation.z = elapsed * 0.45;

    const beamMat = this.worldParts.courthouseBeam.material as THREE.MeshBasicMaterial;
    beamMat.opacity += (0.085 - beamMat.opacity) * dt * 2.5;

    this.worldParts.gctCrystal.rotation.y = elapsed * 0.42;
    this.worldParts.gctCrystal.rotation.x = Math.sin(elapsed * 0.6) * 0.18;
    this.worldParts.gctCrystal.position.y = 2.45 + Math.sin(elapsed * 1.2) * 0.14;
    this.worldParts.gctRings[0].rotation.z = elapsed * 0.35;
    this.worldParts.gctRings[1].rotation.y = -elapsed * 0.48;

    this.worldParts.redTeamSweep.rotation.z = -elapsed * 1.45;
    this.worldParts.quarantineRing.rotation.z = elapsed * 0.35;
    this.worldParts.clbFrontierBeacon.rotation.y = elapsed * 1.1;
    this.worldParts.clbFrontierBeacon.position.y = 3.7 + Math.sin(elapsed * 2.2) * 0.12;
    this.worldParts.intakeGateRing.rotation.x = elapsed * 0.7;
    this.worldParts.graveyardFlame.rotation.y = elapsed * 1.2;
    this.worldParts.graveyardFlame.scale.setScalar(0.92 + Math.sin(elapsed * 3.5) * 0.1);

    const pulseNews = 0.85 + Math.sin(elapsed * 3.2) * 0.25;
    this.worldParts.newsBeacon.scale.setScalar(pulseNews);

    this.worldParts.barrierScans.forEach((scan, i) => {
      const m = scan.material as THREE.MeshBasicMaterial;
      m.opacity = 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(elapsed * 2.1 + i * 1.4));
    });

    this.worldParts.parkedBeacons.forEach((b, i) => {
      const s = 0.7 + 0.45 * (0.5 + 0.5 * Math.sin(elapsed * 2.4 + i * 0.8));
      b.scale.setScalar(s);
    });

    if (this.selectionRing.visible) {
      const s = 1 + Math.sin(elapsed * 4.2) * 0.12;
      this.selectionRing.scale.set(s, s, 1);
    }

    // 3. Animate agents & orbiting subagents
    for (const agent of this.agents.values()) {
      const busy = agent.verb !== 'idle';
      const bobSpeed = busy ? 3.2 : 1.1;
      const bobAmp = busy ? 0.045 : 0.015;
      agent.bodyGroup.position.y = 0.46 + Math.sin(elapsed * bobSpeed + agent.phase) * bobAmp;
      agent.halo.position.y = 1.82 + Math.sin(elapsed * 2.0 + agent.phase) * 0.04;
      if (agent.subagentGroup.children.length > 0) {
        agent.subagentGroup.rotation.y = elapsed * 1.8 + agent.phase;
      }
    }

    // 4. Public contributor couriers gliding into Meta-Complexity Public Intake Gate
    const speedFactor = this.replayMode ? 2.2 : 1.0;
    for (const c of this.couriers) {
      c.progress += dt * c.speed * speedFactor;
      if (c.progress >= 1) {
        c.progress = 0;
      }
      // East highway from x=31 to Public Intake Gate at x=19.5, z=-2
      const x = 31.2 - c.progress * 11.7;
      const z = -2 + c.laneOffset * (1 - c.progress * 0.7);
      const y = 0.75 + Math.sin(c.progress * Math.PI * 3 + c.laneOffset * 4) * 0.16;
      c.mesh.position.set(x, y, z);
    }

    // 5. Periodic real-data-driven message arcs & Lean checker beams
    if (this.world) {
      const msgInterval = this.replayMode ? 0.55 : 1.9;
      if (elapsed - this.lastPacketSpawn > msgInterval && this.world.live.edges.length > 0) {
        this.lastPacketSpawn = elapsed;
        if (this.replayMode && this.world.live.messages.length > 0) {
          const msgs = this.world.live.messages;
          const msg = msgs[this.replayIndex % msgs.length];
          this.replayIndex++;
          this.spawnMessageArc(msg.from, msg.to);
          this.callbacks.onReplayPulse?.({
            kind: 'message',
            text: `${msg.from} → ${msg.to}: ${msg.text.slice(0, 96)}${msg.text.length > 96 ? '…' : ''}`,
            tone: msg.from.includes('redteam') ? 'rose' : 'amber',
          });
        } else {
          const edges = this.world.live.edges;
          const edge = edges[Math.floor(Math.random() * edges.length)];
          this.spawnMessageArc(edge.from, edge.to);
        }
      }

      const checkerInterval = this.replayMode ? 0.9 : 3.1;
      if (elapsed - this.lastCheckerSpawn > checkerInterval && this.world.live.checker_runs.length > 0) {
        this.lastCheckerSpawn = elapsed;
        const runs = this.world.live.checker_runs;
        const run = runs[Math.floor(Math.random() * runs.length)];
        this.spawnCheckerBeam(run.seat, run.accepted);
        if (this.replayMode) {
          this.callbacks.onReplayPulse?.({
            kind: 'checker',
            text: `Lean Kernel ${run.accepted ? 'ACCEPTED' : 'REJECTED'} ${run.lemma_id} (${run.kind}) from ${run.seat}`,
            tone: run.accepted ? 'emerald' : 'rose',
          });
        }
      }
    }

    // 6. Advance flying packets & shockwaves
    for (let i = this.packets.length - 1; i >= 0; i--) {
      const p = this.packets[i];
      p.progress += dt * p.speed;
      if (p.progress >= 1) {
        if (p.isChecker) {
          this.spawnCourthouseShockwave(Boolean(p.accepted));
        }
        this.scene.remove(p.mesh);
        this.scene.remove(p.trailLine);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        p.trailLine.geometry.dispose();
        (p.trailLine.material as THREE.Material).dispose();
        this.packets.splice(i, 1);
      } else {
        p.curve.getPoint(p.progress, p.mesh.position);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const frac = sw.age / sw.maxAge;
      if (frac >= 1) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const s = 1 + frac * sw.maxScale;
        sw.mesh.scale.set(s, s, 1);
        (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - frac) * 0.78;
      }
    }

    this.renderer.render(this.scene, this.camera);

    // Emit crisp 2D projected HUD markers ~30fps
    if (elapsed - this.lastMarkerEmit > 0.032) {
      this.lastMarkerEmit = elapsed;
      this.emitProjectedMarkers();
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
