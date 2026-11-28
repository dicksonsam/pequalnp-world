import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Flag,
  Mountain,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { formatRelativeTime } from '../data/pnpService';
import type { DepthLevel, WingId, WorldSnapshot } from '../types/pnp';

interface DistancePanelProps {
  world: WorldSnapshot;
  depth: DepthLevel;
  mode: 'modal' | 'inline';
  onClose?: () => void;
  onSelectAgent: (seatId: string) => void;
  onSelectWing: (wingId: WingId) => void;
}

interface LadderRung {
  step: number;
  title: string;
  status: 'done' | 'here' | 'open' | 'wall' | 'summit';
  badge: string;
  wingId?: WingId;
  copy: Record<DepthLevel, string>;
}

const LADDER_RUNGS: LadderRung[] = [
  {
    step: 1,
    title: 'Base Camp: Textbook Foundations & Barriers',
    status: 'done',
    badge: 'CHECKED IN LEAN',
    wingId: 'command_library',
    copy: {
      explorer:
        'The fleet verified core computer-science building blocks (like why SAT is the master puzzle) and proved the three famous "brick walls" that stopped past attempts.',
      student:
        'Cook-Levin (L-lib-031), 3-SAT NP-completeness, Ladner’s theorem, plus all three barriers—Relativization, Natural Proofs, and Algebrization—are machine-checked in Lean 4.',
      researcher:
        'Core definitions audited by Red Team; foundational reductions & barrier theorems (L-lib-031, L-lib-065/076, L-lib-086/087) verified on pinned Lean kernel.',
    },
  },
  {
    step: 2,
    title: 'Active Camp: Small Exact Tables & Restricted Systems',
    status: 'here',
    badge: 'YOU ARE HERE',
    wingId: 'meta_complexity',
    copy: {
      explorer:
        'Tens of thousands of real Lean-verified facts—like exact circuit gate counts on small graphs and stronger parity-proof limits. Crucial scouting, but still small cases rather than a general law.',
      student:
        '26,000+ checked lemmas in exact small-graph circuit sizes, Res(+) parity refutations (L-pcx-022/048/054), and border permanent bounds (2m²-10m+11)/3. All circuit bounds so far remain linear.',
      researcher:
        'Active bets N1–N4 focus on one-row-one-column bipartite edge circuits and NOT-gate savings (L-meta-18487 at 3n+1, L-meta-18925 conversion). As plan_v2 states: "Every bound we have checked so far is far too small."',
    },
  },
  {
    step: 3,
    title: 'First True Superlinear Hurdle (Unsolved 50+ Years)',
    status: 'open',
    badge: 'MISSING LINK',
    wingId: 'circuit_lower_bounds',
    copy: {
      explorer:
        'Before proving P ≠ NP, mathematicians first need to prove ANY explicit hard problem takes even slightly more than straight-line effort (n^1.01 gates). Neither humans nor the fleet have a way past this yet.',
      student:
        'Proving SAT has no fan-in-2 circuits of size O(n^1.01) (L-clb-036) or finding an explicit graph family above ~4 gates/vertex (line N1 threshold). No known proof method reaches past linear size.',
      researcher:
        'Breaking the linear circuit lower-bound ceiling (L-clb-036) or satisfying the conditional link L-meta-12318 / >6 gates/vertex monotone-to-general transfer (L-meta-18925). Currently open with no surviving proof route.',
    },
  },
  {
    step: 4,
    title: 'Clearing All Three Mathematical Barriers',
    status: 'wall',
    badge: 'THE 3 WALLS',
    wingId: 'barrier_desk',
    copy: {
      explorer:
        'Any winning proof must slip past three giant traps discovered over the past 50 years—which rule out almost every intuitive way people try to prove P ≠ NP.',
      student:
        'A valid separation must simultaneously be non-relativizing, non-natural (evading Razborov-Rudich), and non-algebrizing (evading Aaronson-Wigderson).',
      researcher:
        'Simultaneous evasion of Baker-Gill-Solovay, Razborov-Rudich natural proofs, and Aaronson-Wigderson algebrization—audited at seat-barrier-1 before compute is allocated.',
    },
  },
  {
    step: 5,
    title: 'The Summit: Solving P vs NP',
    status: 'summit',
    badge: 'MILLENNIUM GOAL',
    wingId: 'courthouse',
    copy: {
      explorer:
        'Either prove that hard puzzles truly require exploding effort at every scale (P ≠ NP), OR discover a general fast shortcut that solves SAT at every size (P = NP)—and get every line accepted by Lean.',
      student:
        'Super-polynomial circuit lower bounds (n^k for every fixed k, not just n^1.01) for an NP problem—or a verified polynomial-time SAT algorithm surviving all worst-case families.',
      researcher:
        'Complete Lean-verified separation NP ⊄ P/poly (or NP ≠ P) with human faithfulness audit, or a formal polynomial-time decision procedure for SAT (L-alg-001, currently under ISOLATION.md).',
    },
  },
];

function getDaysRunning(startedAt: string): number {
  const start = Date.parse(startedAt);
  if (Number.isNaN(start)) return 1;
  return Math.max(1, Math.ceil((Date.now() - start) / (1000 * 60 * 60 * 24)));
}

export function DistancePanel({
  world,
  depth,
  mode,
  onClose,
  onSelectAgent,
  onSelectWing,
}: DistancePanelProps) {
  const { head, planV2 } = world;
  const days = getDaysRunning(head.started_at);
  const activeLines = planV2?.lines.filter((l) => l.status === 'live') ?? [];
  const stoodDownLines = planV2?.lines.filter((l) => l.status !== 'live') ?? [];
  const bets = planV2?.bets ?? [];
  const watchpoints = planV2?.would_change_the_bet ?? [];

  const headlineSummary: Record<DepthLevel, string> = {
    explorer:
      'Honestly? Still very far—and nobody on Earth knows the true distance. Even with tens of thousands of Lean-verified stepping stones, the fleet is still mapping base camp at the foot of Mount Everest.',
    student:
      'Still far from the summit. The fleet has formally checked a massive catalog of small exact circuit bounds and restricted proof lower bounds, but every bound so far stays below the first superlinear hurdle (O(n^1.01)).',
    researcher:
      planV2?.bet.why ??
      'Every checked bound so far remains far below the thresholds required to separate P from NP or cross into superlinear general circuit lower bounds.',
  };

  const inner = (
    <div className={`distance-card mode-${mode}`} id={mode === 'inline' ? 'distance-section' : undefined}>
      <div className="distance-header">
        <div className="distance-title-wrap">
          <div className="distance-kicker">
            <Mountain size={13} />
            <span>HONEST PROGRESS REPORT · DAY {days}</span>
            <span className="open-pill">VERDICT: OPEN</span>
          </div>
          <h2>How far are we from solving P vs NP?</h2>
        </div>
        {mode === 'modal' && onClose && (
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close summary">
            <X size={16} />
          </button>
        )}
      </div>

      {/* Honest Verdict Hero Banner */}
      <div className="verdict-banner">
        <div className="verdict-top">
          <span className="verdict-tag">
            <AlertTriangle size={13} />
            NOBODY KNOWS THE TRUE DISTANCE — STILL AT BASE CAMP
          </span>
          <span className="verdict-meta">
            Synced {formatRelativeTime(head.generated_at)}
          </span>
        </div>
        <p className="verdict-lead">{headlineSummary[depth]}</p>

        <div className="verdict-numbers">
          <div>
            <strong className="emerald">{head.counters.checked.toLocaleString()}</strong>
            <span>Lean-checked lemmas</span>
          </div>
          <div>
            <strong className="rose">{head.counters.refuted.toLocaleString()}</strong>
            <span>Refuted / dead ends</span>
          </div>
          <div>
            <strong className="amber">{head.sessions_total.toLocaleString()}</strong>
            <span>Total agent sessions</span>
          </div>
          <div>
            <strong className="cyan">{activeLines.length || 4}</strong>
            <span>Live attack lines</span>
          </div>
        </div>

        <p className="verdict-caveat">
          <strong>Why big numbers ≠ close to solved:</strong> Checking{' '}
          {head.counters.checked.toLocaleString()} small statements proves the fleet’s verification
          engine is real, not that P vs NP is nearly cracked. As the site itself puts it:{' '}
          <em>“Small cases are a table, not a law.”</em>
        </p>
      </div>

      {/* 5-Rung Mount Everest Milestone Ladder */}
      <div className="ladder-block">
        <div className="section-label">
          <Compass size={13} />
          <span>THE DISTANCE LADDER ({depth.toUpperCase()} VIEW) — CLICK ANY RUNG TO VISIT</span>
        </div>

        <ol className="ladder-list">
          {LADDER_RUNGS.map((rung) => (
            <li key={rung.step} className={`ladder-item status-${rung.status}`}>
              <div className="ladder-rail" aria-hidden="true">
                <span className="ladder-dot">
                  {rung.status === 'done' ? (
                    <CheckCircle2 size={13} />
                  ) : rung.status === 'here' ? (
                    <Sparkles size={12} />
                  ) : rung.status === 'wall' ? (
                    <Shield size={12} />
                  ) : rung.status === 'summit' ? (
                    <Flag size={12} />
                  ) : (
                    rung.step
                  )}
                </span>
                {rung.step < 5 && <span className="ladder-line" />}
              </div>
              <div className="ladder-body">
                <div className="ladder-row-head">
                  <span className="ladder-title">{rung.title}</span>
                  <span className={`ladder-badge status-${rung.status}`}>{rung.badge}</span>
                </div>
                <p className="ladder-copy">{rung.copy[depth]}</p>
                {rung.wingId && (
                  <button
                    type="button"
                    className="ladder-jump"
                    onClick={() => {
                      onSelectWing(rung.wingId!);
                      if (mode === 'modal' && onClose) onClose();
                    }}
                  >
                    Inspect wing in 3D <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Live Missing Links from Both Strategists (plan_v2.json) */}
      {bets.length > 0 && (
        <div className="bets-block">
          <div className="section-label">
            <span>WHAT IS MISSING ON EACH SIDE RIGHT NOW (LIVE FROM FLEET STRATEGISTS)</span>
          </div>
          <div className="bets-grid">
            {bets.map((b) => {
              const isNeq = b.side.toLowerCase().includes('not');
              return (
                <div key={b.side} className={`bet-card ${isNeq ? 'neq' : 'eq'}`}>
                  <div className="bet-head">
                    <span className={`bet-side ${isNeq ? 'amber' : 'cyan'}`}>
                      {isNeq ? 'P ≠ NP SIDE' : 'P = NP SIDE'}
                    </span>
                    <button
                      type="button"
                      className="seat-link"
                      onClick={() => {
                        onSelectAgent(b.seat);
                        if (mode === 'modal' && onClose) onClose();
                      }}
                    >
                      Ask {b.seat} →
                    </button>
                  </div>
                  <p className="bet-missing-lbl">MISSING LINK:</p>
                  <p className="bet-text">{b.last_link}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Concrete Triggers That Would Actually Move the Needle */}
      {watchpoints.length > 0 && (
        <div className="watchpoints-block">
          <div className="section-label">
            <span>WHAT WOULD ACTUALLY SIGNAL REAL BREAKTHROUGH MOMENTUM?</span>
          </div>
          <ul className="watchpoint-list">
            {watchpoints.slice(0, depth === 'explorer' ? 3 : 6).map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          {stoodDownLines.length > 0 && (
            <p className="stood-down-note">
              <strong>Live discipline:</strong> {activeLines.length} lines currently active (
              {activeLines.map((l) => l.id).join(', ')}), while {stoodDownLines.length} earlier
              lines ({stoodDownLines.map((l) => l.id).join(', ')}) were explicitly stood down
              because they could not reach past linear size.
            </p>
          )}
        </div>
      )}
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="distance-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="How far are we from solving P vs NP"
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        {inner}
      </div>
    );
  }

  return <section className="mobile-distance-section">{inner}</section>;
}
