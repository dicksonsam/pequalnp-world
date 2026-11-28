import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  FastForward,
  Lock,
  Mountain,
  Move3d,
  Radio,
  Video,
} from 'lucide-react';
import { ObservatoryEngine } from './scene/ObservatoryEngine';
import { fetchLiveWorld, loadCachedSnapshot } from './data/pnpService';
import { getSeatProfile, WING_LIST, WINGS } from './data/worldConfig';
import { TopBar } from './components/TopBar';
import { CameraDock } from './components/CameraDock';
import { InspectorDrawer } from './components/InspectorDrawer';
import { BroadcastFooter } from './components/BroadcastFooter';
import { DistancePanel } from './components/DistancePanel';
import type {
  CameraMode,
  DepthLevel,
  ProjectedMarker,
  WingId,
  WorldSnapshot,
} from './types/pnp';

const DIRECTOR_ORDER: WingId[] = [
  'meta_complexity',
  'courthouse',
  'red_team',
  'circuit_lower_bounds',
  'gct',
  'barrier_desk',
  'p_eq_np_search',
  'command_library',
  'proof_complexity',
  'graveyard',
];

function useIsMobile(breakpoint = 900): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(`(max-width: ${breakpoint}px)`).matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, [breakpoint]);

  return isMobile;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ObservatoryEngine | null>(null);
  const isMobile = useIsMobile(900);

  const [world, setWorld] = useState<WorldSnapshot | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [depth, setDepth] = useState<DepthLevel>('explorer');
  const [cameraMode, setCameraMode] = useState<CameraMode>('global');
  const [activeWingId, setActiveWingId] = useState<WingId>('courthouse');
  const [selectedSeatId, setSelectedSeatId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [distanceOpen, setDistanceOpen] = useState(false);
  const [mobileOrbitUnlocked, setMobileOrbitUnlocked] = useState(false);
  const [replayMode, setReplayMode] = useState(false);
  const [directorMode, setDirectorMode] = useState(false);
  const [markers, setMarkers] = useState<ProjectedMarker[]>([]);
  const [replayPulse, setReplayPulse] = useState<{
    kind: 'message' | 'checker';
    text: string;
    tone: 'emerald' | 'rose' | 'amber' | 'cyan';
  } | null>(null);

  const worldRef = useRef<WorldSnapshot | null>(null);
  worldRef.current = world;

  // 1. Instant cached snapshot load + immediate live sync + 30s live poll
  const syncLive = useCallback(async () => {
    setRefreshing(true);
    try {
      const liveSnapshot = await fetchLiveWorld(worldRef.current);
      setWorld(liveSnapshot);
    } catch {
      // Keep cached snapshot gracefully if network/CORS unavailable
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadCachedSnapshot()
      .then((snap) => {
        if (active) setWorld(snap);
      })
      .finally(() => {
        if (active) syncLive();
      });

    const interval = window.setInterval(syncLive, 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [syncLive]);

  const handleSelectGlobal = useCallback(() => {
    setDirectorMode(false);
    setCameraMode('global');
    setSelectedSeatId(null);
    setDrawerOpen(false);
    engineRef.current?.focusGlobal();
  }, []);

  const handleSelectWing = useCallback((wingId: WingId, fromDirector = false) => {
    if (!fromDirector) setDirectorMode(false);
    setCameraMode('room');
    setActiveWingId(wingId);
    setSelectedSeatId(null);
    setDrawerOpen(true);
    engineRef.current?.focusWing(wingId);
  }, []);

  const handleSelectAgent = useCallback((seatId: string, mode: 'agent' | 'room' = 'agent') => {
    setDirectorMode(false);
    const prof = getSeatProfile(seatId);
    setActiveWingId(prof.wingId);
    setSelectedSeatId(seatId);
    setCameraMode(mode);
    setDrawerOpen(true);
    engineRef.current?.focusAgent(seatId, mode);
  }, []);

  const handleCycleWing = useCallback(
    (delta: number) => {
      const idx = WING_LIST.findIndex((w) => w.id === activeWingId);
      const nextIdx = (idx + delta + WING_LIST.length) % WING_LIST.length;
      handleSelectWing(WING_LIST[nextIdx].id);
    },
    [activeWingId, handleSelectWing]
  );

  const handleOpenDistance = useCallback(() => {
    if (isMobile) {
      const el = document.getElementById('distance-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    setDistanceOpen((v) => !v);
  }, [isMobile]);

  // 2. Mount Three.js Observatory Engine once
  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new ObservatoryEngine(mountRef.current, {
      onSelectWing: (wingId) => handleSelectWing(wingId),
      onSelectAgent: (seatId) => handleSelectAgent(seatId, 'agent'),
      onMarkersUpdate: (next) => setMarkers(next),
      onReplayPulse: (pulse) => setReplayPulse(pulse),
    });
    engineRef.current = engine;
    if (worldRef.current) {
      engine.setWorldData(worldRef.current);
    }

    // Optional deep-link camera selection via URL hash (#wing=meta_complexity or #agent=seat-clb-2)
    const hash = window.location.hash.replace(/^#/, '');
    if (hash.startsWith('agent=')) {
      const seatId = decodeURIComponent(hash.slice(6));
      if (seatId) window.setTimeout(() => handleSelectAgent(seatId, 'agent'), 250);
    } else if (hash.startsWith('wing=')) {
      const wid = decodeURIComponent(hash.slice(5)) as WingId;
      if (wid in WINGS) window.setTimeout(() => handleSelectWing(wid), 250);
    } else if (hash === 'distance') {
      window.setTimeout(() => setDistanceOpen(true), 250);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleSelectAgent, handleSelectWing]);

  // Keep mobile touch-scrolling safe unless user explicitly unlocks 3D Orbit
  useEffect(() => {
    engineRef.current?.setInteractionLocked(isMobile && !mobileOrbitUnlocked);
  }, [isMobile, mobileOrbitUnlocked]);

  // Push world updates into the 3D scene
  useEffect(() => {
    if (world && engineRef.current) {
      engineRef.current.setWorldData(world);
    }
  }, [world]);

  // Sync replay toggle
  useEffect(() => {
    engineRef.current?.setReplayMode(replayMode);
    if (!replayMode) setReplayPulse(null);
  }, [replayMode]);

  // Director Auto-Cam broadcast loop
  useEffect(() => {
    if (!directorMode) return;
    let step = 0;
    handleSelectWing(DIRECTOR_ORDER[0], true);
    const timer = window.setInterval(() => {
      step = (step + 1) % DIRECTOR_ORDER.length;
      handleSelectWing(DIRECTOR_ORDER[step], true);
    }, 9500);
    return () => window.clearInterval(timer);
  }, [directorMode, handleSelectWing]);

  // Keyboard camera hotkeys (M / Esc = Global Map, 1-9 & 0 = Rooms 1-10)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (distanceOpen) {
          setDistanceOpen(false);
          return;
        }
        handleSelectGlobal();
      } else if (e.key.toLowerCase() === 'm') {
        setDistanceOpen(false);
        handleSelectGlobal();
      } else if (e.key >= '1' && e.key <= '9') {
        setDistanceOpen(false);
        const wing = WING_LIST[Number(e.key) - 1];
        if (wing) handleSelectWing(wing.id);
      } else if (e.key === '0') {
        setDistanceOpen(false);
        const wing = WING_LIST[9];
        if (wing) handleSelectWing(wing.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [distanceOpen, handleSelectGlobal, handleSelectWing]);

  const activeWing = WINGS[activeWingId];
  const activeSeatProfile = selectedSeatId ? getSeatProfile(selectedSeatId) : null;

  return (
    <div className="observatory-shell">
      {world && (
        <TopBar
          world={world}
          depth={depth}
          onDepthChange={setDepth}
          replayMode={replayMode}
          onToggleReplay={() => setReplayMode((v) => !v)}
          directorMode={directorMode}
          onToggleDirector={() => setDirectorMode((v) => !v)}
          onManualRefresh={syncLive}
          refreshing={refreshing}
          onResetMap={handleSelectGlobal}
          distanceOpen={distanceOpen}
          onOpenDistance={handleOpenDistance}
        />
      )}

      {/* 3D Observatory Stage (Full-screen on Desktop, Framed Scroll-Safe Stage on Mobile) */}
      <div className="stage-wrap">
        <div className="viewport-canvas" ref={mountRef} />

        {/* Projected Crisp HTML World Pins */}
        <div className="world-markers" aria-hidden="true">
          {markers.map((m) =>
            m.visible ? (
              <button
                key={`${m.kind}-${m.id}`}
                type="button"
                className={`pin pin-${m.kind} ${m.active ? 'selected' : ''}`}
                style={{
                  transform: `translate3d(${m.x}px, ${m.y}px, 0) translate(-50%, -100%)`,
                  borderColor: m.color,
                }}
                onClick={() => {
                  if (m.kind === 'agent') handleSelectAgent(m.id, 'agent');
                  else handleSelectWing(m.wingId);
                }}
              >
                <span className="pin-dot" style={{ backgroundColor: m.color }} />
                <span className="pin-label">{m.label}</span>
                {m.sublabel && <span className="pin-sub">{m.sublabel}</span>}
              </button>
            ) : null
          )}
        </div>

        {/* Subtle Corner-of-the-Room CCTV Viewfinder Framing */}
        {cameraMode !== 'global' && (
          <div className={`cctv-frame ${drawerOpen ? 'with-drawer' : ''}`} aria-hidden="true">
            <div className="cctv-corner tl" />
            <div className="cctv-corner tr" />
            <div className="cctv-corner bl" />
            <div className="cctv-corner br" />
            <div className="cctv-badge">
              <span className="rec-dot" />
              {cameraMode === 'agent' && activeSeatProfile ? (
                <span>
                  AGENT POV · {activeSeatProfile.displayName.toUpperCase()} ·{' '}
                  {activeWing.shortName.toUpperCase()}
                </span>
              ) : (
                <span>
                  {activeWing.camNumber} · {activeWing.name.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Desktop Global Map Onboarding + Distance Callout Pill */}
        {!isMobile && cameraMode === 'global' && !drawerOpen && !distanceOpen && world && (
          <button
            type="button"
            className="map-hint map-hint-btn"
            onClick={() => setDistanceOpen(true)}
          >
            <Mountain size={13} className="amber" />
            <span>
              <strong>Verdict: Open (Base Camp)</strong> · Click to see how far we are from solving
              P vs NP — or click any building to enter
            </span>
          </button>
        )}

        {/* Mobile Touch-Safe 3D Orbit Lock Toggle */}
        {isMobile && (
          <button
            type="button"
            className={`orbit-lock-btn ${mobileOrbitUnlocked ? 'unlocked' : ''}`}
            onClick={() => setMobileOrbitUnlocked((v) => !v)}
          >
            {mobileOrbitUnlocked ? (
              <>
                <Move3d size={13} />
                <span>3D Orbit ON · Tap to Lock &amp; Scroll</span>
              </>
            ) : (
              <>
                <Lock size={13} />
                <span>Scroll Safe · Tap to Orbit 3D</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Mobile Compact Metrics + Playback Strip */}
      {world && isMobile && (
        <div className="mobile-stats-bar">
          <div className="mobile-stat">
            <b className="emerald">{world.head.counters.checked.toLocaleString()}</b>
            <span>Checked</span>
          </div>
          <div className="mobile-stat">
            <b className="rose">{world.head.counters.refuted.toLocaleString()}</b>
            <span>Refuted</span>
          </div>
          <div className="mobile-stat">
            <b className="amber">{world.head.counters.agents_active}</b>
            <span>+{world.head.agents_now_public} pub</span>
          </div>
          <div className="mobile-mode-actions">
            <button
              type="button"
              className={`mode-btn ${replayMode ? 'active amber' : ''}`}
              onClick={() => setReplayMode((v) => !v)}
            >
              {replayMode ? <FastForward size={13} /> : <Radio size={13} />}
              <span>{replayMode ? '10×' : 'Live'}</span>
            </button>
            <button
              type="button"
              className={`mode-btn ${directorMode ? 'active cyan' : ''}`}
              onClick={() => setDirectorMode((v) => !v)}
            >
              {directorMode ? <Activity size={13} /> : <Video size={13} />}
              <span>{directorMode ? 'Auto' : 'Tour'}</span>
            </button>
          </div>
        </div>
      )}

      {world ? (
        <>
          <CameraDock
            world={world}
            cameraMode={cameraMode}
            activeWingId={activeWingId}
            selectedSeatId={selectedSeatId}
            onSelectGlobal={handleSelectGlobal}
            onSelectWing={(id) => handleSelectWing(id)}
            onCycleWing={handleCycleWing}
          />

          <InspectorDrawer
            world={world}
            depth={depth}
            cameraMode={cameraMode}
            activeWingId={activeWingId}
            selectedSeatId={selectedSeatId}
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            onSelectAgent={handleSelectAgent}
            onSelectWing={(id) => handleSelectWing(id)}
            onSelectGlobal={handleSelectGlobal}
          />

          {/* How Far Are We From Solving P vs NP? (Inline flow on Mobile, Modal on Desktop) */}
          {isMobile ? (
            <DistancePanel
              world={world}
              depth={depth}
              mode="inline"
              onSelectAgent={(seatId) => {
                handleSelectAgent(seatId, 'agent');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectWing={(wingId) => {
                handleSelectWing(wingId);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            distanceOpen && (
              <DistancePanel
                world={world}
                depth={depth}
                mode="modal"
                onClose={() => setDistanceOpen(false)}
                onSelectAgent={(seatId) => handleSelectAgent(seatId, 'agent')}
                onSelectWing={(wingId) => handleSelectWing(wingId)}
              />
            )
          )}

          <BroadcastFooter
            world={world}
            cameraMode={cameraMode}
            activeWingId={activeWingId}
            replayPulse={replayPulse}
            onJumpToWing={(id) => {
              handleSelectWing(id);
              if (isMobile) window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onJumpToAgent={(id) => {
              handleSelectAgent(id, 'agent');
              if (isMobile) window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectGlobal={handleSelectGlobal}
          />
        </>
      ) : (
        <div className="boot-overlay">
          <span className="brand-serif">P = NP ?</span>
          <p>Opening The Observatory &amp; syncing live fleet…</p>
        </div>
      )}
    </div>
  );
}
