import { ChevronLeft, ChevronRight, Eye, Globe2 } from 'lucide-react';
import { getSeatProfile, WING_LIST } from '../data/worldConfig';
import type { CameraMode, WingId, WorldSnapshot } from '../types/pnp';

interface CameraDockProps {
  world: WorldSnapshot;
  cameraMode: CameraMode;
  activeWingId: WingId;
  selectedSeatId: string | null;
  onSelectGlobal: () => void;
  onSelectWing: (wingId: WingId) => void;
  onCycleWing: (delta: number) => void;
}

export function CameraDock({
  world,
  cameraMode,
  activeWingId,
  selectedSeatId,
  onSelectGlobal,
  onSelectWing,
  onCycleWing,
}: CameraDockProps) {
  // Count live seats per wing
  const seatCounts = new Map<WingId, { total: number; busy: number }>();
  for (const seat of world.live.seats) {
    const profile = getSeatProfile(seat.id, seat.program);
    const cur = seatCounts.get(profile.wingId) ?? { total: 0, busy: 0 };
    cur.total += 1;
    if (seat.current_activity?.verb && seat.current_activity.verb !== 'idle') {
      cur.busy += 1;
    }
    seatCounts.set(profile.wingId, cur);
  }

  return (
    <aside className="camera-dock" aria-label="Camera views">
      <div className="dock-header">
        <span className="dock-title">
          <Eye size={13} />
          CAMERAS
        </span>
        <div className="dock-steppers">
          <button
            type="button"
            className="step-btn"
            onClick={() => onCycleWing(-1)}
            title="Previous wing camera"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="step-btn"
            onClick={() => onCycleWing(1)}
            title="Next wing camera"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <button
        type="button"
        className={`cam-item global ${cameraMode === 'global' ? 'active' : ''}`}
        onClick={onSelectGlobal}
      >
        <Globe2 size={15} />
        <div className="cam-text">
          <span className="cam-name">Bird&apos;s-Eye Map</span>
          <span className="cam-meta">Global overview · M / Esc</span>
        </div>
      </button>

      <div className="dock-divider" />

      <div className="cam-list">
        {WING_LIST.map((wing, idx) => {
          const stats = seatCounts.get(wing.id);
          const isCurrent = cameraMode !== 'global' && activeWingId === wing.id;
          return (
            <button
              key={wing.id}
              type="button"
              className={`cam-item ${isCurrent ? 'active' : ''}`}
              onClick={() => onSelectWing(wing.id)}
              title={`${wing.name} — ${wing.subtitle}`}
            >
              <span
                className="cam-dot"
                style={{
                  backgroundColor: wing.color,
                  boxShadow: isCurrent ? `0 0 10px ${wing.color}` : 'none',
                }}
              />
              <div className="cam-text">
                <span className="cam-name">
                  <span className="cam-num">{idx === 9 ? '0' : idx + 1}</span>
                  {wing.shortName}
                </span>
                <span className="cam-meta">
                  {wing.id === 'courthouse'
                    ? `${world.head.counters.checked_last_hour}/hr checked`
                    : wing.id === 'graveyard'
                      ? `${world.head.counters.refuted.toLocaleString()} stones`
                      : stats
                        ? `${stats.busy}/${stats.total} active${wing.statusBadge === 'PARKED' ? ' · PARKED' : wing.statusBadge === 'QUARANTINE' ? ' · ISOLATED' : ''}`
                        : wing.statusBadge}
                </span>
              </div>
              {isCurrent && selectedSeatId && <span className="pov-pip">POV</span>}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
