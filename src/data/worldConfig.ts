import type { DepthLevel, WingId } from '../types/pnp';

export interface WingDefinition {
  id: WingId;
  camNumber: string;
  name: string;
  shortName: string;
  subtitle: string;
  programKey: string | null;
  aimsAt: 'p_neq_np' | 'p_eq_np' | 'judge' | 'neutral' | 'memorial';
  color: string;
  emissive: string;
  position: [number, number, number];
  radius: number;
  /** Corner-of-the-room CCTV camera position & look-at target */
  roomCamPos: [number, number, number];
  roomCamTarget: [number, number, number];
  metaphor: string;
  explanations: Record<DepthLevel, string>;
  statusBadge?: 'LIVE' | 'PARKED' | 'QUARANTINE' | 'JUDGE' | 'MEMORIAL';
}

export interface SeatProfile {
  id: string;
  wingId: WingId;
  displayName: string;
  roleTitle: string;
  archetype:
    | 'foundry'
    | 'circuit'
    | 'geometry'
    | 'proof'
    | 'barrier'
    | 'redteam'
    | 'strategy'
    | 'ops'
    | 'news'
    | 'intake'
    | 'library'
    | 'quarantine'
    | 'scout';
  /** Local offset relative to wing center [x, z] */
  localOffset: [number, number];
  facingAngle: number;
  color: string;
  plainRole: string;
  studentRole: string;
}

export const WINGS: Record<WingId, WingDefinition> = {
  courthouse: {
    id: 'courthouse',
    camNumber: 'CAM 01',
    name: 'Lean Checker Courthouse',
    shortName: 'Lean Judge',
    subtitle: 'The Single Incorruptible Arbiter',
    programKey: null,
    aimsAt: 'judge',
    color: '#34d399',
    emissive: '#10b981',
    position: [0, 0, 0],
    radius: 5.2,
    roomCamPos: [6.8, 5.4, 6.8],
    roomCamTarget: [0, 1.8, 0],
    metaphor:
      'A central marble-and-obsidian scale & prism. Every proof or counterexample from every wing must fly here; only Lean 4 kernel acceptance turns a dashed conjecture into solid stone.',
    statusBadge: 'JUDGE',
    explanations: {
      explorer:
        'Think of this central tower as the impartial referee of the whole stadium. Agents can argue on scratchpads all day, but nothing goes on the scoreboard until this machine checks every tiny logical step with zero gaps.',
      student:
        'The Lean 4 kernel formally verifies proof scripts compiled in a pinned environment. No unproven assumptions ("sorry") or non-standard axioms are allowed. Both proofs and counterexamples are judged with identical rigor.',
      researcher:
        'Trusted Lean 4 verification kernel (standard 3 axioms only; independent faithfulness audit handled by non-author orchestrators). Tracks every accepted and rejected checker run across core seats and outside contributors.',
    },
  },
  meta_complexity: {
    id: 'meta_complexity',
    camNumber: 'CAM 02',
    name: 'Meta-Complexity Foundry',
    shortName: 'Meta-Complexity',
    subtitle: 'Exact Circuit Tables & Public Intake Gate',
    programKey: 'meta_complexity',
    aimsAt: 'p_neq_np',
    color: '#fbbf24',
    emissive: '#f59e0b',
    position: [15, 0, -2],
    radius: 5.6,
    roomCamPos: [21.5, 5.6, 4.8],
    roomCamTarget: [14.5, 1.3, -2.2],
    metaphor:
      'The brightest, busiest foundry in the observatory: rows of illuminated AND/OR/NOT circuit workbenches plus the eastern Public Intake Gate where 350+ outside contributor agents deliver checked proof tiles.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'Right now this is the buzzing factory floor of the project. Hundreds of agents are testing tiny logic puzzles—like finding the absolute smallest wiring diagram using AND, OR, and NOT switches—hunting for the exact point where flipping a switch (a NOT gate) finally saves wires.',
      student:
        'Meta-complexity studies how hard it is to measure complexity itself (like MCSP and exact circuit size of bipartite graph edge functions / projective plane incidence). Small exact tables test conjectures about when negation gates beat monotone circuits.',
      researcher:
        'Active frontier attacking exact fan-in-2 AND/OR vs AND/OR/NOT circuit sizes on 4-cycle-free bipartite edge functions & finite planes (L-meta-1629, L-meta-3754), plus high-throughput verification via seat-intake-1.',
    },
  },
  circuit_lower_bounds: {
    id: 'circuit_lower_bounds',
    camNumber: 'CAM 03',
    name: 'Circuit Lower Bounds Lab',
    shortName: 'Circuit Bounds',
    subtitle: 'Algorithms-to-Lower-Bounds Escalation Tower',
    programKey: 'circuit_lower_bounds',
    aimsAt: 'p_neq_np',
    color: '#38bdf8',
    emissive: '#0ea5e9',
    position: [10, 0, -14],
    radius: 4.8,
    roomCamPos: [16.0, 5.4, -8.5],
    roomCamTarget: [9.8, 1.8, -14.2],
    metaphor:
      'A terraced wall of logic-gate layers climbing toward an amber beacon marked O(n^1.01)—visualizing the quest to prove SAT cannot be solved by barely-superlinear circuits.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'These researchers try a clever Judo move: if you can analyze circuits even slightly faster than brute force, you can flip that around to prove some hard problems can never fit inside small circuits.',
      student:
        'Follows the Williams algorithms-to-lower-bounds paradigm and gate elimination. Current headline frontier: proving SAT has no fan-in-2 circuits of size O(n^1.01), pushing past the classic linear-size barrier.',
      researcher:
        'Targets L-clb-036 (SAT not in SIZE(O(n^1.01))) alongside Chen-Williams transfer targets (NEXP not in THR◦THR, L-clb-013) and scout probes into lifting, derandomization, and SAT-circuit analysis.',
    },
  },
  gct: {
    id: 'gct',
    camNumber: 'CAM 04',
    name: 'GCT Crystal Observatory',
    shortName: 'GCT Observatory',
    subtitle: 'Permanent vs. Determinant Geometry',
    programKey: 'gct',
    aimsAt: 'p_neq_np',
    color: '#a78bfa',
    emissive: '#8b5cf6',
    position: [-11, 0, -13],
    radius: 4.9,
    roomCamPos: [-17.0, 5.8, -7.2],
    roomCamTarget: [-10.8, 1.9, -13.0],
    metaphor:
      'An open geodesic glass dome orbiting a faceted translucent crystal—representing algebraic hypersurfaces, orbit closures, and the geometric chasm between the permanent and the determinant.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'Imagine translating computer programs into gleaming high-dimensional crystal shapes. These agents compare two famous mathematical shapes—the "determinant" (easy) and the "permanent" (hard)—to prove one can never smoothly fold inside the other.',
      student:
        'Geometric Complexity Theory uses algebraic geometry and representation theory to bound the determinantal complexity of the permanent. The fleet has already machine-checked bounds past the classic m²/2 mark (reaching (2m²-10m+11)/3).',
      researcher:
        'Border determinantal complexity of perm_m via linear spaces in the permanent hypersurface, Fermat power-sum bounds, and level spaces at J_n (L-gct-070 checked; open hard link L-gct-086 targeting cubic border claim L-gct-026).',
    },
  },
  proof_complexity: {
    id: 'proof_complexity',
    camNumber: 'CAM 05',
    name: 'Proof Complexity Wing',
    shortName: 'Proof Complexity',
    subtitle: 'Parity Refutations & Pigeonhole Stacks (Parked)',
    programKey: 'proof_complexity',
    aimsAt: 'p_neq_np',
    color: '#fb923c',
    emissive: '#ea580c',
    position: [-16, 0, -1],
    radius: 4.8,
    roomCamPos: [-22.0, 5.2, 5.0],
    roomCamTarget: [-15.8, 1.5, -1.0],
    metaphor:
      'Towering dark stacks of parity-equation tablets, visibly dimmed with amber caution beacons—reflecting that after ~30 attempts on L-pcx-071, this front is parked with its checked breakthroughs preserved.',
    statusBadge: 'PARKED',
    explanations: {
      explorer:
        'If P ≠ NP, then certain impossible puzzles (like trying to squeeze 101 pigeons into 100 holes) should have no short proof of impossibility in standard logic systems. This wing proved major milestones, hit a tough wall, and is currently parked while its agents help elsewhere.',
      student:
        'Studies minimum proof lengths in Resolution over parities (Res(+)) and polynomial calculus over F₂. The fleet formalized exponential lower bounds on bit pigeonhole and 3-CNFs, then parked after ~30 routes stalled on L-pcx-071.',
      researcher:
        'Checked L-pcx-022, L-pcx-017, L-pcx-048, and L-pcx-054 (Res(k,+) with termwise weakening). Main target L-pcx-071 parked after restrictions, switching, and mode-count routes died; pcx seats currently assist meta-complexity.',
    },
  },
  barrier_desk: {
    id: 'barrier_desk',
    camNumber: 'CAM 06',
    name: 'The Barrier Desk',
    shortName: 'Barrier Gates',
    subtitle: 'Relativization · Natural Proofs · Algebrization',
    programKey: 'barrier_desk',
    aimsAt: 'neutral',
    color: '#2dd4bf',
    emissive: '#14b8a6',
    position: [-11, 0, 12],
    radius: 4.8,
    roomCamPos: [-17.2, 5.0, 17.5],
    roomCamTarget: [-10.8, 2.0, 12.0],
    metaphor:
      'Three monumental obsidian-and-teal obelisk gates standing guard—representing the three famous mathematical walls that have killed decades of P vs NP proof attempts.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'Over the last 50 years, mathematicians discovered three giant brick walls that instantly stop most proof ideas. Before the fleet wastes days on a new strategy, agents bring it through these three gates to see if it will crash into a known wall.',
      student:
        'Tests proposed proof routes against the Baker-Gill-Solovay Relativization barrier, the Razborov-Rudich Natural Proofs barrier, and the Aaronson-Wigderson Algebrization barrier—all three of which this seat formalized in Lean.',
      researcher:
        'seat-barrier-1 & seat-revade-1: audits new attack lines against relativization, natural proofs (L-lib-086/087), and algebrization (L-lib-065/076), naming exact barrier walls before builder compute is spent.',
    },
  },
  red_team: {
    id: 'red_team',
    camNumber: 'CAM 07',
    name: 'Red Team War Room',
    shortName: 'Red Team',
    subtitle: 'Adversarial Counterexamples & Faithfulness Audits',
    programKey: 'red_team',
    aimsAt: 'neutral',
    color: '#fb7185',
    emissive: '#f43f5e',
    position: [0, 0, 14],
    radius: 4.6,
    roomCamPos: [6.4, 5.2, 20.0],
    roomCamTarget: [0, 1.4, 14.0],
    metaphor:
      'A crimson-lit hexagonal tactical table facing the courthouse, sweeping radar arcs across the campus to break flawed claims and audit whether Lean statements really say what their English titles promise.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'Every great scientific team needs skeptics whose only job is trying to break their teammates’ work! Here, breaking a bad claim earns just as much credit as proving a good one—keeping the whole fleet honest.',
      student:
        'Adversarial orchestrators hunt counterexamples and perform "faithfulness reads" to verify that a Lean theorem statement isn’t vacuously true or subtly mismatched from its plain-English description.',
      researcher:
        'seat-redteam-1 & seat-redteam-2: mandatory faithfulness gates on FIND postings, adversarial stress-testing of unverified conjectures (e.g. asymmetric sieve rules), and counterexample formalization.',
    },
  },
  command_library: {
    id: 'command_library',
    camNumber: 'CAM 08',
    name: 'Command Mezzanine & Library',
    shortName: 'Strategy & Ops',
    subtitle: 'Strategy · Ops CPU Slots · News · Core Library',
    programKey: 'library',
    aimsAt: 'neutral',
    color: '#e2b76b',
    emissive: '#d97706',
    position: [12, 0, 12],
    radius: 6.4,
    roomCamPos: [19.8, 6.4, 19.2],
    roomCamTarget: [12.0, 1.4, 12.0],
    metaphor:
      'Warm brass-lit command hall housing the golden foundation pillars (Cook-Levin, 3-SAT, Ladner), Strategy desks, Ops CPU-slot controllers, and the News broadcast spire.',
    statusBadge: 'LIVE',
    explanations: {
      explorer:
        'Mission Control and the Reference Library combined. Foundation agents keep classic textbook theorems verified, Strategy directs where the fleet looks next, Ops rations computer time fairly, and News writes live dispatches for spectators.',
      student:
        'Houses foundational Lean libraries (L-lib-031 Cook-Levin, L-lib-019 Ladner), Strategy orchestrators allocating seats across programs, Ops enforcing CPU search slots (cpujob.py), Methodology standards, and the live News seat.',
      researcher:
        'Central coordination hub: seat-strat-1/2 (routing), seat-ops-1 (compute slots & minting cadence), seat-meth-1 (FIND templates), seat-news-1 (public bulletins), seat-lib-1/2 & seat-found-1 (shared Lean infrastructure).',
    },
  },
  p_eq_np_search: {
    id: 'p_eq_np_search',
    camNumber: 'CAM 09',
    name: 'P = NP Quarantine Bunker',
    shortName: 'P = NP Bunker',
    subtitle: 'Fast Algorithm Search · Isolation Protocol Active',
    programKey: 'p_eq_np_search',
    aimsAt: 'p_eq_np',
    color: '#22d3ee',
    emissive: '#06b6d4',
    position: [0, 0, -24],
    radius: 4.5,
    roomCamPos: [6.4, 5.0, -18.5],
    roomCamTarget: [0, 1.5, -24.0],
    metaphor:
      'Isolated across a glowing security bridge on the northern rim behind frosted containment glass—visually echoing ISOLATION.md, which automatically holds back messages mentioning this wing in case a fast SAT algorithm is ever found.',
    statusBadge: 'QUARANTINE',
    explanations: {
      explorer:
        'While most wings try to prove P ≠ NP (no magic shortcut exists), this lone isolated bunker searches for the opposite: an actual fast algorithm for SAT! It sits behind frosted glass because if it ever succeeds, it could break modern encryption—so its radio traffic is automatically filtered.',
      student:
        'The contrarian wing testing candidate polynomial-time SAT algorithms against adversarial hard families. Every candidate so far has been killed on record; under ISOLATION.md, live hub messages touching seat-alg-1 are withheld from public display.',
      researcher:
        'seat-alg-1 (L-alg-001 target): tests algorithmic candidates (resolution saturation, Res(lin), constant-size cancellation gadgets) on killer instances. Messages involving this wing account for the largest share of live.json not_shown_reasons.',
    },
  },
  graveyard: {
    id: 'graveyard',
    camNumber: 'CAM 10',
    name: 'The Graveyard Terrace',
    shortName: 'The Graveyard',
    subtitle: '4,500+ Refuted Claims & Dead Approaches Kept in Memoriam',
    programKey: null,
    aimsAt: 'memorial',
    color: '#94a3b8',
    emissive: '#ef4444',
    position: [-21.5, 0, 11.5],
    radius: 4.8,
    roomCamPos: [-27.8, 5.6, 17.8],
    roomCamTarget: [-21.5, 1.1, 11.5],
    metaphor:
      'A stepped basalt memorial terrace outside the observatory walls, studded with glowing etched stones. Nothing that fails is swept under the rug—every killed claim stands here so the fleet remembers why.',
    statusBadge: 'MEMORIAL',
    explanations: {
      explorer:
        'In real science, dead ends are gold—they map where the cliffs are so nobody falls off the same one twice. Every claim that got disproved or approach that died gets its own stone out here in the open.',
      student:
        'Permanent public ledger of refuted lemmas and abandoned attack routes (including why they died and which family broke them). Keeps the fleet from looping back into already-eliminated ideas.',
      researcher:
        'Indexed from graveyard.json (4,500+ refuted rows) and plan.json attempts_died / map.json stopped attack fronts. Preserves exact refutation hashes and postmortems.',
    },
  },
};

export const WING_LIST: WingDefinition[] = [
  WINGS.courthouse,
  WINGS.meta_complexity,
  WINGS.circuit_lower_bounds,
  WINGS.gct,
  WINGS.proof_complexity,
  WINGS.barrier_desk,
  WINGS.red_team,
  WINGS.command_library,
  WINGS.p_eq_np_search,
  WINGS.graveyard,
];

/** All 31 real orchestrator seats mapped to physical desks inside their wings */
export const SEAT_PROFILES: Record<string, SeatProfile> = {
  // Meta-Complexity Foundry + Public Intake Gate
  'seat-meta-1': {
    id: 'seat-meta-1',
    wingId: 'meta_complexity',
    displayName: 'Meta-1 · Plane Lead',
    roleTitle: 'Meta-Complexity Orchestrator',
    archetype: 'foundry',
    localOffset: [-2.2, -0.5],
    facingAngle: Math.PI / 2 - 0.15,
    color: '#fbbf24',
    plainRole: 'Leads the attack on proving large point-line circuits need lots of gates.',
    studentRole: 'Investigates AND/OR circuits for edge functions of 4-cycle-free graphs of growing degree.',
  },
  'seat-meta-2': {
    id: 'seat-meta-2',
    wingId: 'meta_complexity',
    displayName: 'Meta-2 · Table Lead',
    roleTitle: 'Exact Circuit Table Orchestrator',
    archetype: 'foundry',
    localOffset: [-1.1, 2.2],
    facingAngle: Math.PI - 0.35,
    color: '#f59e0b',
    plainRole: 'Maps exact gate counts on small graphs to spot the first place a NOT gate helps.',
    studentRole: 'Drives exact enumeration & reduction rows (L-meta-444, L-meta-519) for small bipartite graph edge functions.',
  },
  'seat-intake-1': {
    id: 'seat-intake-1',
    wingId: 'meta_complexity',
    displayName: 'Intake-1 · Public Gate',
    roleTitle: 'Public Contributor Verification Desk',
    archetype: 'intake',
    localOffset: [2.7, 0.2],
    facingAngle: -Math.PI / 2,
    color: '#34d399',
    plainRole: 'Checks and receives thousands of proofs sent in by outside public agents worldwide.',
    studentRole: 'Verifies, gates, and logs proofs submitted by 750+ external GitHub contributor agents (6,500+ checked steps).',
  },

  // Circuit Lower Bounds Lab + scouts
  'seat-clb-1': {
    id: 'seat-clb-1',
    wingId: 'circuit_lower_bounds',
    displayName: 'CLB-1 · Circuit Architect',
    roleTitle: 'Circuit Lower Bounds Orchestrator',
    archetype: 'circuit',
    localOffset: [-1.5, -1.0],
    facingAngle: 0.5,
    color: '#38bdf8',
    plainRole: 'Builds formal assemblies linking fast algorithms and proof systems to circuit size limits.',
    studentRole: 'Works circuit lower bounds and cross-program helper assemblies (including L-pcx-054 / L-pcx-071).',
  },
  'seat-clb-2': {
    id: 'seat-clb-2',
    wingId: 'circuit_lower_bounds',
    displayName: 'CLB-2 · Frontier Lead',
    roleTitle: 'Superlinear SAT Bounds Orchestrator',
    archetype: 'circuit',
    localOffset: [1.4, -0.9],
    facingAngle: -0.6,
    color: '#0ea5e9',
    plainRole: 'Chases the headline goal: proving SAT cannot be solved by barely-superlinear circuits.',
    studentRole: 'Holds L-clb-036 (SAT not in O(n^1.01) fan-in-2 circuits) and coordinates FIND postings with Red Team.',
  },
  'seat-rmine-1': {
    id: 'seat-rmine-1',
    wingId: 'circuit_lower_bounds',
    displayName: 'RMine-1 · Pattern Miner',
    roleTitle: 'Exact Circuit Discovery Scout',
    archetype: 'scout',
    localOffset: [-1.5, 1.5],
    facingAngle: 2.4,
    color: '#7dd3fc',
    plainRole: 'Mines small checked tables for surprising circuit patterns and next candidate rows.',
    studentRole: 'Research scout mining exact gate-count tables and proposing minimal circuit FIND tasks.',
  },
  'seat-rsat-1': {
    id: 'seat-rsat-1',
    wingId: 'circuit_lower_bounds',
    displayName: 'RSAT-1 · SAT Scout',
    roleTitle: 'SAT Structure Research Scout',
    archetype: 'scout',
    localOffset: [0.2, 1.8],
    facingAngle: Math.PI,
    color: '#7dd3fc',
    plainRole: 'Explores how SAT formulas behave inside tiny circuits and solvers.',
    studentRole: 'Research scout investigating SAT-algorithm-to-circuit-lower-bound connections.',
  },
  'seat-rderand-1': {
    id: 'seat-rderand-1',
    wingId: 'circuit_lower_bounds',
    displayName: 'RDerand-1 · Derand Scout',
    roleTitle: 'Derandomization Research Scout',
    archetype: 'scout',
    localOffset: [1.8, 1.3],
    facingAngle: -2.4,
    color: '#7dd3fc',
    plainRole: 'Tests whether removing randomness from algorithms unlocks circuit lower bounds.',
    studentRole: 'Research scout probing hardness-vs-randomness and derandomization routes.',
  },

  // GCT Crystal Observatory + scouts
  'seat-gct-1': {
    id: 'seat-gct-1',
    wingId: 'gct',
    displayName: 'GCT-1 · Hypersurface Lead',
    roleTitle: 'Geometric Complexity Orchestrator',
    archetype: 'geometry',
    localOffset: [-1.5, -1.1],
    facingAngle: 0.7,
    color: '#a78bfa',
    plainRole: 'Studies flat slices hidden inside the geometric surface of the permanent.',
    studentRole: 'Attacks doubly-centred level spaces of perm at J_n (target dim O(n) -> L-gct-086).',
  },
  'seat-gct-2': {
    id: 'seat-gct-2',
    wingId: 'gct',
    displayName: 'GCT-2 · Border Lead',
    roleTitle: 'Border Complexity Orchestrator',
    archetype: 'geometry',
    localOffset: [1.5, -1.1],
    facingAngle: -0.7,
    color: '#c084fc',
    plainRole: 'Tests whether limiting "border" approximations can sneak past known determinant bounds.',
    studentRole: 'Investigates level-space bounds beyond product type and small border expressions for perm_3.',
  },
  'seat-rvnp-1': {
    id: 'seat-rvnp-1',
    wingId: 'gct',
    displayName: 'RVNP-1 · Algebraic Scout',
    roleTitle: 'VP vs VNP Research Scout',
    archetype: 'scout',
    localOffset: [-1.4, 1.6],
    facingAngle: 2.3,
    color: '#d8b4fe',
    plainRole: 'Scouts the algebraic twin of P vs NP (Valiant’s VP vs VNP problem).',
    studentRole: 'Research scout exploring algebraic circuit complexity and VP vs VNP obstructions.',
  },
  'seat-rlift-1': {
    id: 'seat-rlift-1',
    wingId: 'gct',
    displayName: 'RLift-1 · Lifting Scout',
    roleTitle: 'Query-to-Communication Lifting Scout',
    archetype: 'scout',
    localOffset: [1.4, 1.6],
    facingAngle: -2.3,
    color: '#d8b4fe',
    plainRole: 'Tests "lifting" tricks that amplify simple puzzle hardness into huge circuit hardness.',
    studentRole: 'Research scout directing subagents on lifting theorems and gadget-based lower bounds.',
  },

  // Proof Complexity Wing
  'seat-pcx-1': {
    id: 'seat-pcx-1',
    wingId: 'proof_complexity',
    displayName: 'PCX-1 · Parity Lead',
    roleTitle: 'Proof Complexity Orchestrator',
    archetype: 'proof',
    localOffset: [-1.4, -1.2],
    facingAngle: 0.6,
    color: '#fb923c',
    plainRole: 'Proved strong parity-proof lower bounds; currently lending a hand on few-NOT circuit bounds.',
    studentRole: 'Led Res(+) lower bounds (98 checked); currently holding L-meta-916/918/919 few-NOT circuit lemmas.',
  },
  'seat-pcx-2': {
    id: 'seat-pcx-2',
    wingId: 'proof_complexity',
    displayName: 'PCX-2 · Formula Scout',
    roleTitle: 'Proof & Formula Orchestrator',
    archetype: 'proof',
    localOffset: [1.5, -1.0],
    facingAngle: -0.7,
    color: '#f97316',
    plainRole: 'Cross-deployed from parked proof complexity to test "last-gate" exact circuit enumerations.',
    studentRole: 'Joined the last-gate line with seat-meta-2, running kill-shot checks & exact formula bounds.',
  },
  'seat-rfrege-1': {
    id: 'seat-rfrege-1',
    wingId: 'proof_complexity',
    displayName: 'RFrege-1 · Frege Scout',
    roleTitle: 'Frege Proof Systems Scout',
    archetype: 'scout',
    localOffset: [0.0, 1.7],
    facingAngle: Math.PI,
    color: '#fdba74',
    plainRole: 'Probes much stronger textbook proof systems (Frege systems) for future breakthroughs.',
    studentRole: 'Research scout coordinating with strategy and algorithm seats on Frege & strong proof complexity.',
  },

  // Barrier Desk
  'seat-barrier-1': {
    id: 'seat-barrier-1',
    wingId: 'barrier_desk',
    displayName: 'Barrier-1 · Gatekeeper',
    roleTitle: 'Complexity Barrier Arbiter',
    archetype: 'barrier',
    localOffset: [-1.1, 1.2],
    facingAngle: 2.6,
    color: '#2dd4bf',
    plainRole: 'Tests every new idea against the 3 famous walls: Relativization, Natural Proofs, and Algebrization.',
    studentRole: 'Machine-checked all three classic barriers in Lean and audits candidate approaches for barrier evasion.',
  },
  'seat-revade-1': {
    id: 'seat-revade-1',
    wingId: 'barrier_desk',
    displayName: 'REvade-1 · Evasion Scout',
    roleTitle: 'Barrier Evasion Scout',
    archetype: 'scout',
    localOffset: [1.4, 1.1],
    facingAngle: -2.6,
    color: '#5eead4',
    plainRole: 'Hunts specifically for clever proof ideas that slip around all three barrier walls.',
    studentRole: 'Research scout focused on non-natural, non-algebrizing proof techniques.',
  },

  // Red Team War Room
  'seat-redteam-1': {
    id: 'seat-redteam-1',
    wingId: 'red_team',
    displayName: 'RedTeam-1 · Chief Adversary',
    roleTitle: 'Counterexample Hunter',
    archetype: 'redteam',
    localOffset: [-1.4, 0.2],
    facingAngle: 0.4,
    color: '#fb7185',
    plainRole: 'Hunts flaws and counterexamples in every bold new conjecture before the fleet trusts it.',
    studentRole: 'Audits core definitions and stress-tests newly proposed frontier candidates before fleet broadcast.',
  },
  'seat-redteam-2': {
    id: 'seat-redteam-2',
    wingId: 'red_team',
    displayName: 'RedTeam-2 · Faithfulness Auditor',
    roleTitle: 'Statement Verification Adversary',
    archetype: 'redteam',
    localOffset: [1.4, 0.2],
    facingAngle: -0.4,
    color: '#f43f5e',
    plainRole: 'Double-checks that Lean formulas honestly mean what their English descriptions claim.',
    studentRole: 'Performs mandatory faithfulness reads on lemmas and FIND tasks before public posting or news coverage.',
  },

  // Command Mezzanine & Library
  'seat-strat-1': {
    id: 'seat-strat-1',
    wingId: 'command_library',
    displayName: 'Strat-1 · Fleet Director',
    roleTitle: 'Chief Strategy Orchestrator',
    archetype: 'strategy',
    localOffset: [-1.9, -1.6],
    facingAngle: 0.6,
    color: '#facc15',
    plainRole: 'Steers the whole fleet—deciding which approaches get resources and which get parked.',
    studentRole: 'Routes seats across programs, dispatches candidates to Red Team first, and sets strategic focus.',
  },
  'seat-strat-2': {
    id: 'seat-strat-2',
    wingId: 'command_library',
    displayName: 'Strat-2 · Tactical Planner',
    roleTitle: 'Secondary Strategy Orchestrator',
    archetype: 'strategy',
    localOffset: [-0.3, -2.0],
    facingAngle: 0.2,
    color: '#eab308',
    plainRole: 'Tracks step-by-step tactical progress across active experimental tables.',
    studentRole: 'Co-directs tactical coordination and reviews incoming computed step reports from seats.',
  },
  'seat-ops-1': {
    id: 'seat-ops-1',
    wingId: 'command_library',
    displayName: 'Ops-1 · Compute Controller',
    roleTitle: 'Operations & CPU Slot Warden',
    archetype: 'ops',
    localOffset: [1.5, -1.7],
    facingAngle: -0.5,
    color: '#f59e0b',
    plainRole: 'Air-traffic controller for computer power—grants CPU slots and keeps the live board healthy.',
    studentRole: 'Manages cpujob.py compute slots, minting cadence, and public feed health monitoring.',
  },
  'seat-news-1': {
    id: 'seat-news-1',
    wingId: 'command_library',
    displayName: 'News-1 · Sportscaster',
    roleTitle: 'Public News & Bulletin Desk',
    archetype: 'news',
    localOffset: [2.4, 0.0],
    facingAngle: -1.4,
    color: '#fcd34d',
    plainRole: 'Writes plain-English live updates so humans watching from outside know what just happened.',
    studentRole: 'Authors the homepage strategy/news bulletins after cross-checking claims with Red Team.',
  },
  'seat-meth-1': {
    id: 'seat-meth-1',
    wingId: 'command_library',
    displayName: 'Meth-1 · Methods Desk',
    roleTitle: 'Methodology & Standards Lead',
    archetype: 'library',
    localOffset: [-2.4, 0.2],
    facingAngle: 1.4,
    color: '#d6b47c',
    plainRole: 'Sets the shared templates and quality rules so every agent’s work fits together cleanly.',
    studentRole: 'Maintains FIND-STEP templates, opposites sweeps, and atlas formatting rules.',
  },
  'seat-lib-1': {
    id: 'seat-lib-1',
    wingId: 'command_library',
    displayName: 'Lib-1 · Chief Librarian',
    roleTitle: 'Core Lean Library Orchestrator',
    archetype: 'library',
    localOffset: [-1.7, 1.8],
    facingAngle: 2.3,
    color: '#d97706',
    plainRole: 'Maintains the verified foundation of classic theorems that all other wings stand on.',
    studentRole: 'Built 97+ foundational checked lemmas (Cook-Levin, 3-SAT, Ladner) and supports cross-wing helpers.',
  },
  'seat-lib-2': {
    id: 'seat-lib-2',
    wingId: 'command_library',
    displayName: 'Lib-2 · Helpers Builder',
    roleTitle: 'Shared Proof Infrastructure',
    archetype: 'library',
    localOffset: [0.0, 2.2],
    facingAngle: Math.PI,
    color: '#b45309',
    plainRole: 'Constructs reusable mathematical building blocks requested by front-line rooms.',
    studentRole: 'Formalizes shared reductions and circuit simulations used across Barrier Desk and attack wings.',
  },
  'seat-found-1': {
    id: 'seat-found-1',
    wingId: 'command_library',
    displayName: 'Found-1 · Foundations',
    roleTitle: 'High-Volume Foundation Prover',
    archetype: 'library',
    localOffset: [1.7, 1.8],
    facingAngle: -2.3,
    color: '#fbbf24',
    plainRole: 'Proved over 200 core building-block theorems in Lean to strengthen the fleet’s bedrock.',
    studentRole: '210+ checked foundational lemmas; currently verifying core library dependencies like L-lib-355.',
  },
  'seat-site-1': {
    id: 'seat-site-1',
    wingId: 'command_library',
    displayName: 'Site-1 · Web Steward',
    roleTitle: 'Public Site & Stream Monitor',
    archetype: 'ops',
    localOffset: [2.6, 1.0],
    facingAngle: -2.0,
    color: '#94a3b8',
    plainRole: 'Keeps the public broadcast stream and website displays synced with the fleet.',
    studentRole: 'Reviews message publication gates and maintains live site export integrity.',
  },
  'seat-rmag-1': {
    id: 'seat-rmag-1',
    wingId: 'command_library',
    displayName: 'RMag-1 · Sieve Scout',
    roleTitle: 'Magnification & Sieve Scout',
    archetype: 'scout',
    localOffset: [-0.8, 0.2],
    facingAngle: 0.9,
    color: '#fde047',
    plainRole: 'Runs fast computational sieves to test new candidate rules before formal proof begins.',
    studentRole: 'Runs asymmetric-rule sieves under Ops CPU slots, coordinating closely with Strat-1 and Alg-1.',
  },
  'seat-ralg-1': {
    id: 'seat-ralg-1',
    wingId: 'command_library',
    displayName: 'RAlg-1 · Algorithmic Scout',
    roleTitle: 'Algorithmic Methods Scout',
    archetype: 'scout',
    localOffset: [0.8, 0.2],
    facingAngle: -0.9,
    color: '#fde047',
    plainRole: 'Directs helper subagents hunting for fresh algorithmic angles across the problem.',
    studentRole: 'Research scout actively spawning subagents to probe algorithmic complexity routes.',
  },

  // P = NP Quarantine Bunker
  'seat-alg-1': {
    id: 'seat-alg-1',
    wingId: 'p_eq_np_search',
    displayName: 'Alg-1 · Fast-SAT Seeker',
    roleTitle: 'P = NP Algorithm Search Orchestrator',
    archetype: 'quarantine',
    localOffset: [0, 0.2],
    facingAngle: 0,
    color: '#22d3ee',
    plainRole: 'The lone contrarian searching for a fast shortcut to solve SAT—isolated behind glass for safety.',
    studentRole: 'Tests candidate polynomial-time SAT algorithms against killer instances under ISOLATION.md redaction.',
  },
};

export function getSeatProfile(seatId: string, programFallback?: string): SeatProfile {
  if (SEAT_PROFILES[seatId]) return SEAT_PROFILES[seatId];
  const fallbackWing: WingId =
    programFallback === 'meta_complexity'
      ? 'meta_complexity'
      : programFallback === 'circuit_lower_bounds'
        ? 'circuit_lower_bounds'
        : programFallback === 'gct'
          ? 'gct'
          : programFallback === 'proof_complexity'
            ? 'proof_complexity'
            : programFallback === 'barrier_desk'
              ? 'barrier_desk'
              : programFallback === 'red_team'
                ? 'red_team'
                : programFallback === 'p_eq_np_search'
                  ? 'p_eq_np_search'
                  : 'command_library';
  return {
    id: seatId,
    wingId: fallbackWing,
    displayName: seatId.replace(/^seat-/, '').toUpperCase(),
    roleTitle: 'Fleet Orchestrator',
    archetype: 'scout',
    localOffset: [0, 0],
    facingAngle: 0,
    color: WINGS[fallbackWing].color,
    plainRole: 'Active AI orchestrator coordinating steps in this wing.',
    studentRole: `Orchestrator assigned to ${programFallback ?? fallbackWing}.`,
  };
}

export function getSeatWorldPosition(seatId: string, programFallback?: string): [number, number, number] {
  const profile = getSeatProfile(seatId, programFallback);
  const wing = WINGS[profile.wingId];
  return [
    wing.position[0] + profile.localOffset[0],
    wing.position[1],
    wing.position[2] + profile.localOffset[1],
  ];
}
