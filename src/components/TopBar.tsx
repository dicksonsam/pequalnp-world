import {
  Activity,
  Compass,
  FastForward,
  Mountain,
  Radio,
  RefreshCw,
  Video,
} from 'lucide-react';
import type { DepthLevel, WorldSnapshot } from '../types/pnp';
import { formatRelativeTime } from '../data/pnpService';

interface TopBarProps {
  world: WorldSnapshot;
  depth: DepthLevel;
  onDepthChange: (d: DepthLevel) => void;
  replayMode: boolean;
  onToggleReplay: () => void;
  directorMode: boolean;
  onToggleDirector: () => void;
  onManualRefresh: () => void;
  refreshing: boolean;
  onResetMap: () => void;
  distanceOpen: boolean;
  onOpenDistance: () => void;
}

const DEPTH_OPTIONS: Array<{ id: DepthLevel; label: string; hint: string }> = [
  { id: 'explorer', label: 'Explorer', hint: 'Plain English & visual intuition' },
  { id: 'student', label: 'Student', hint: 'CS concepts & proof strategies' },
  { id: 'researcher', label: 'Researcher', hint: 'Lean lemmas, mandates & raw feed' },
];

export function TopBar({
  world,
  depth,
  onDepthChange,
  replayMode,
  onToggleReplay,
  directorMode,
  onToggleDirector,
  onManualRefresh,
  refreshing,
  onResetMap,
  distanceOpen,
  onOpenDistance,
}: TopBarProps) {
  const { head, map } = world;
  const pNeqCount = map.programs
    .filter((p) => p.aims_at === 'p_neq_np')
    .reduce((acc, p) => acc + p.counts.checked, 0);
  const pEqCount = map.programs
    .filter((p) => p.aims_at === 'p_eq_np')
    .reduce((acc, p) => acc + p.counts.checked, 0);
  const totalDirectional = Math.max(pNeqCount + pEqCount, 1);
  const neqPct = Math.min(96, Math.max(4, Math.round((pNeqCount / totalDirectional) * 100)));

  return (
    <header className="top-bar">
      <div className="brand-cluster">
        <button type="button" className="brand-btn" onClick={onResetMap} title="Return to Bird's-Eye Map">
          <span className="brand-serif">P = NP ?</span>
          <span className="brand-sub">THE OBSERVATORY</span>
        </button>

        <div className={`source-pill ${world.source}`}>
          <span className="pulse-dot" />
          <span>{world.source === 'live' ? 'LIVE DATA' : 'CACHED SNAPSHOT'}</span>
          <span className="pill-meta">{formatRelativeTime(head.generated_at)}</span>
          <button
            type="button"
            className="icon-tiny"
            onClick={onManualRefresh}
            disabled={refreshing}
            title="Sync with data.pequalnp.com now"
          >
            <RefreshCw size={12} className={refreshing ? 'spin' : ''} />
          </button>
        </div>
      </div>

      {/* Live Fleet Counters + Aiming Tug-of-War */}
      <div className="metrics-cluster">
        <div className="metric-chip">
          <span className="metric-num emerald">{head.counters.checked.toLocaleString()}</span>
          <span className="metric-lbl">Lean checked</span>
        </div>
        <div className="metric-chip">
          <span className="metric-num rose">{head.counters.refuted.toLocaleString()}</span>
          <span className="metric-lbl">Refuted</span>
        </div>
        <div className="metric-chip">
          <span className="metric-num amber">{head.counters.agents_active}</span>
          <span className="metric-lbl">
            Seats <span className="muted-plus">+{head.agents_now_public} public</span>
          </span>
        </div>

        <div className="tug-mini" title="Checked lemmas by program direction (count, not a probability)">
          <div className="tug-row">
            <span className="tug-lbl amber">P ≠ NP ({pNeqCount})</span>
            <span className="tug-lbl cyan">P = NP ({pEqCount})</span>
          </div>
          <div className="tug-track">
            <div className="tug-fill-neq" style={{ width: `${neqPct}%` }} />
            <div className="tug-fill-eq" style={{ width: `${100 - neqPct}%` }} />
          </div>
        </div>
      </div>

      {/* Controls: How Far + Comprehension Depth + Replay + Director Auto-Cam */}
      <div className="controls-cluster">
        <button
          type="button"
          className={`mode-btn how-far-btn ${distanceOpen ? 'active amber' : ''}`}
          onClick={onOpenDistance}
          title="Honest summary of how far we are from solving P vs NP"
        >
          <Mountain size={14} />
          <span>How far?</span>
        </button>

        <div className="depth-seg" role="group" aria-label="Explanation depth">
          <Compass size={13} className="seg-icon" />
          {DEPTH_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`seg-btn ${depth === opt.id ? 'active' : ''}`}
              onClick={() => onDepthChange(opt.id)}
              title={opt.hint}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`mode-btn hide-mobile ${replayMode ? 'active amber' : ''}`}
          onClick={onToggleReplay}
          title="Switch between live cadence and 10x spectator replay of the last hour"
        >
          {replayMode ? <FastForward size={14} /> : <Radio size={14} />}
          <span>{replayMode ? '10× Replay' : 'Live Feed'}</span>
        </button>

        <button
          type="button"
          className={`mode-btn hide-mobile ${directorMode ? 'active cyan' : ''}`}
          onClick={onToggleDirector}
          title="Auto-director smoothly cuts between active wings like a broadcast"
        >
          {directorMode ? <Activity size={14} /> : <Video size={14} />}
          <span>{directorMode ? 'Director ON' : 'Director'}</span>
        </button>
      </div>
    </header>
  );
}
