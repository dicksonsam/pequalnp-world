import { useState } from 'react';
import { ChevronDown, ChevronUp, MessageSquare, Newspaper, Radio } from 'lucide-react';
import { getSeatProfile, WING_LIST, WINGS } from '../data/worldConfig';
import { formatRelativeTime } from '../data/pnpService';
import type { CameraMode, WingId, WorldSnapshot } from '../types/pnp';

interface BroadcastFooterProps {
  world: WorldSnapshot;
  cameraMode: CameraMode;
  activeWingId: WingId;
  replayPulse: { kind: 'message' | 'checker'; text: string; tone: 'emerald' | 'rose' | 'amber' | 'cyan' } | null;
  onJumpToWing: (wingId: WingId) => void;
  onJumpToAgent: (seatId: string) => void;
  onSelectGlobal: () => void;
}

export function BroadcastFooter({
  world,
  cameraMode,
  activeWingId,
  replayPulse,
  onJumpToWing,
  onJumpToAgent,
  onSelectGlobal,
}: BroadcastFooterProps) {
  const [feedOpen, setFeedOpen] = useState(false);

  const newsText = world.head.status?.text ?? 'Watching the live P vs NP agent fleet.';
  const justIn = world.head.just_in?.text;

  // Map 3D coordinates (-32..24, -29..20) to SVG 180x148
  const projectMap = (x: number, z: number): [number, number] => {
    const sx = ((x + 32) / 56) * 168 + 10;
    const sy = ((z + 30) / 50) * 134 + 8;
    return [sx, sy];
  };

  // Pick top 12 busiest inter-wing edges for radar lines
  const wingEdgePairs = new Set<string>();
  const radarLines: Array<{ from: [number, number]; to: [number, number]; color: string }> = [];
  for (const edge of world.live.edges.slice(0, 35)) {
    if (edge.from === 'operator' || edge.to === 'operator') continue;
    const a = getSeatProfile(edge.from).wingId;
    const b = getSeatProfile(edge.to).wingId;
    if (a === b) continue;
    const key = [a, b].sort().join('--');
    if (wingEdgePairs.has(key)) continue;
    wingEdgePairs.add(key);
    const wa = WINGS[a];
    const wb = WINGS[b];
    radarLines.push({
      from: projectMap(wa.position[0], wa.position[2]),
      to: projectMap(wb.position[0], wb.position[2]),
      color: a === 'red_team' || b === 'red_team' ? '#fb7185' : a === 'p_eq_np_search' || b === 'p_eq_np_search' ? '#22d3ee' : '#fbbf24',
    });
  }

  return (
    <div className="broadcast-footer">
      {/* Left: Newsroom Ticker + Collapsible Live Comms Drawer */}
      <div className="ticker-stack">
        {feedOpen && (
          <div
            className="comms-drawer"
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
          >
            <div className="comms-head">
              <span>
                <MessageSquare size={13} /> Live Fleet Radio ({world.live.messages.length} msgs in last hour)
              </span>
              <span className="comms-hint">Click any agent to jump to POV</span>
            </div>
            <div className="comms-list">
              {world.live.messages.slice(0, 24).map((m, i) => (
                <div key={`${m.at}-${m.from}-${i}`} className="comms-row">
                  <div className="comms-meta">
                    <button
                      type="button"
                      className="seat-link"
                      onClick={() => onJumpToAgent(m.from)}
                    >
                      {m.from}
                    </button>
                    <span className="arrow">→</span>
                    <button
                      type="button"
                      className="seat-link"
                      onClick={() => {
                        if (m.to !== 'operator') onJumpToAgent(m.to);
                      }}
                    >
                      {m.to}
                    </button>
                    <span className="comms-time">{formatRelativeTime(m.at)}</span>
                  </div>
                  <p className="comms-text">{m.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="news-bar">
          <div className="news-badge">
            {replayPulse ? <Radio size={13} /> : <Newspaper size={13} />}
            <span>{replayPulse ? 'REPLAY' : 'NEWS-1'}</span>
          </div>

          <div className="news-content">
            {replayPulse ? (
              <p className={`news-line tone-${replayPulse.tone}`}>{replayPulse.text}</p>
            ) : (
              <p className="news-line" title={newsText}>
                {justIn ? (
                  <>
                    <strong className="just-in-tag">JUST IN:</strong> {justIn}{' '}
                    <span className="news-sep">·</span> {newsText}
                  </>
                ) : (
                  newsText
                )}
              </p>
            )}
          </div>

          <button
            type="button"
            className="feed-toggle-btn"
            onClick={() => setFeedOpen((v) => !v)}
          >
            <span>Live Radio</span>
            {feedOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Right: Interactive 2D Global Radar Minimap */}
      <div className="minimap-card">
        <div className="minimap-head">
          <span>CAMPUS RADAR</span>
          <button type="button" className="mini-reset" onClick={onSelectGlobal}>
            {cameraMode === 'global' ? 'ALL' : 'RESET'}
          </button>
        </div>
        <svg viewBox="0 0 188 150" className="minimap-svg" role="img" aria-label="Observatory global map">
          {/* Concentric survey rings */}
          <circle cx={projectMap(0, 0)[0]} cy={projectMap(0, 0)[1]} r={24} className="radar-ring" />
          <circle cx={projectMap(0, 0)[0]} cy={projectMap(0, 0)[1]} r={48} className="radar-ring" />

          {/* Live message corridors */}
          {radarLines.map((line, i) => (
            <line
              key={i}
              x1={line.from[0]}
              y1={line.from[1]}
              x2={line.to[0]}
              y2={line.to[1]}
              stroke={line.color}
              strokeOpacity={0.34}
              strokeWidth={1.1}
            />
          ))}

          {/* Wing clickable nodes */}
          {WING_LIST.map((wing) => {
            const [cx, cy] = projectMap(wing.position[0], wing.position[2]);
            const isSelected = cameraMode !== 'global' && activeWingId === wing.id;
            return (
              <g
                key={wing.id}
                className="radar-node"
                onClick={() => onJumpToWing(wing.id)}
              >
                {isSelected && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={9}
                    fill="none"
                    stroke={wing.color}
                    strokeWidth={1.4}
                    strokeOpacity={0.85}
                  />
                )}
                <circle
                  cx={cx}
                  cy={cy}
                  r={wing.id === 'courthouse' ? 5.2 : 4.2}
                  fill={wing.color}
                  fillOpacity={wing.statusBadge === 'PARKED' ? 0.55 : 0.95}
                />
                <title>{`${wing.name} (${wing.subtitle})`}</title>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
