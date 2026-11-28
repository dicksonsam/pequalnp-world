import { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Globe2,
  HelpCircle,
  ShieldAlert,
  Skull,
  Sparkles,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  AGENT_QUESTIONS,
  buildAgentAnswer,
  type QuestionId,
} from '../data/interrogation';
import { fetchSeatDetail, formatRelativeTime } from '../data/pnpService';
import { getSeatProfile, WINGS } from '../data/worldConfig';
import type {
  CameraMode,
  DepthLevel,
  SeatDetail,
  WingId,
  WorldSnapshot,
} from '../types/pnp';

interface InspectorDrawerProps {
  world: WorldSnapshot;
  depth: DepthLevel;
  cameraMode: CameraMode;
  activeWingId: WingId;
  selectedSeatId: string | null;
  open: boolean;
  onClose: () => void;
  onSelectAgent: (seatId: string, mode?: 'agent' | 'room') => void;
  onSelectWing: (wingId: WingId) => void;
  onSelectGlobal: () => void;
}

export function InspectorDrawer({
  world,
  depth,
  cameraMode,
  activeWingId,
  selectedSeatId,
  open,
  onClose,
  onSelectAgent,
  onSelectWing,
  onSelectGlobal,
}: InspectorDrawerProps) {
  const [questionId, setQuestionId] = useState<QuestionId>('now');
  const [seatDetail, setSeatDetail] = useState<SeatDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (!selectedSeatId) {
      setSeatDetail(null);
      return;
    }
    let cancelled = false;
    setLoadingDetail(true);
    fetchSeatDetail(selectedSeatId, world.seatsIndex).then((detail) => {
      if (!cancelled) {
        setSeatDetail(detail);
        setLoadingDetail(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedSeatId, world.seatsIndex]);

  if (!open) return null;

  // ── AGENT INTERROGATION VIEW ─────────────────────────────────────────────────
  if (selectedSeatId) {
    const liveSeat = world.live.seats.find((s) => s.id === selectedSeatId);
    const profile = getSeatProfile(selectedSeatId, liveSeat?.program);
    const wing = WINGS[profile.wingId];
    const verb = liveSeat?.current_activity?.verb ?? 'standby';
    const answer = buildAgentAnswer(selectedSeatId, questionId, depth, world, seatDetail);

    return (
      <aside
        className="inspector-drawer"
        aria-label="Agent interrogation"
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        <div className="drawer-head">
          <div className="drawer-kicker-row">
            <span className="wing-tag" style={{ borderColor: profile.color, color: profile.color }}>
              {wing.shortName}
            </span>
            <span className={`verb-pill ${verb}`}>{verb.toUpperCase()}</span>
          </div>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close panel">
            <X size={16} />
          </button>
        </div>

        <div className="drawer-title-block">
          <h2>{profile.displayName}</h2>
          <p className="drawer-sub">
            {profile.roleTitle} · <code>{selectedSeatId}</code>
          </p>
        </div>

        {/* Camera Perspective Switcher */}
        <div className="pov-bar">
          <button
            type="button"
            className={`pov-btn ${cameraMode === 'agent' ? 'active' : ''}`}
            onClick={() => onSelectAgent(selectedSeatId, 'agent')}
          >
            <UserCheck size={13} /> Agent POV
          </button>
          <button
            type="button"
            className={`pov-btn ${cameraMode === 'room' ? 'active' : ''}`}
            onClick={() => onSelectAgent(selectedSeatId, 'room')}
          >
            <Camera size={13} /> Room Cam
          </button>
          <button type="button" className="pov-btn" onClick={onSelectGlobal}>
            <Globe2 size={13} /> Map
          </button>
        </div>

        {/* Grounded Structured Q&A Prompt Picker */}
        <div className="qa-section">
          <div className="qa-label">
            <HelpCircle size={13} />
            <span>INTERROGATE AGENT ({depth.toUpperCase()} MODE)</span>
          </div>
          <div className="qa-chips">
            {AGENT_QUESTIONS.map((q) => (
              <button
                key={q.id}
                type="button"
                className={`qa-chip ${questionId === q.id ? 'active' : ''}`}
                onClick={() => setQuestionId(q.id)}
              >
                {q.prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Grounded Answer Card */}
        <div className="drawer-scroll">
          <div className="answer-card">
            <div className="answer-head">
              <h3>{answer.headline}</h3>
              {loadingDetail && <span className="mini-loading">syncing milestones…</span>}
            </div>

            {answer.paragraphs.map((p, idx) => (
              <p key={idx} className="answer-p">
                {p}
              </p>
            ))}

            {answer.bullets && answer.bullets.length > 0 && (
              <div className="bullet-list">
                {answer.bullets.map((b, i) => (
                  <div key={i} className={`bullet-row tone-${b.tone ?? 'muted'}`}>
                    <span className="bullet-lbl">{b.label}</span>
                    <span className="bullet-val">{b.value}</span>
                  </div>
                ))}
              </div>
            )}

            {answer.messages && answer.messages.length > 0 && (
              <div className="inline-msgs">
                <p className="sub-kicker">VERBATIM HUB MESSAGES</p>
                {answer.messages.map((m, i) => {
                  const other = m.from === selectedSeatId ? m.to : m.from;
                  const dir = m.from === selectedSeatId ? '→' : '←';
                  return (
                    <div key={`${m.at}-${i}`} className="inline-msg">
                      <div className="inline-msg-head">
                        <span>
                          {dir}{' '}
                          {other === 'operator' ? (
                            <strong>operator</strong>
                          ) : (
                            <button
                              type="button"
                              className="seat-link"
                              onClick={() => onSelectAgent(other, 'agent')}
                            >
                              {other}
                            </button>
                          )}
                        </span>
                        <span>{formatRelativeTime(m.at)}</span>
                      </div>
                      <p>{m.text}</p>
                    </div>
                  );
                })}
              </div>
            )}

            {answer.externalLinks && answer.externalLinks.length > 0 && (
              <div className="ext-links">
                {answer.externalLinks.map((lnk) => (
                  <a
                    key={lnk.href}
                    href={lnk.href}
                    target="_blank"
                    rel="noreferrer"
                    className="ext-link"
                  >
                    <span>{lnk.label}</span>
                    <ExternalLink size={12} />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // ── WING / COURTHOUSE / GRAVEYARD VIEW ───────────────────────────────────────
  const wing = WINGS[activeWingId];
  const wingSeats = world.live.seats.filter(
    (s) => getSeatProfile(s.id, s.program).wingId === activeWingId
  );
  const planProgram = wing.programKey ? world.plan.programs[wing.programKey] : undefined;
  const mapProgram = wing.programKey
    ? world.map.programs.find((p) => p.id === wing.programKey)
    : undefined;

  const recentRuns = [...world.live.checker_runs].reverse().slice(0, 14);
  const deadAttempts = Object.entries(world.plan.programs).flatMap(([progKey, p]) =>
    (p.hard_link.attempts_died ?? []).map((d) => ({
      program: p.short_name || progKey,
      ...d,
    }))
  );
  const stoppedFronts = world.map.attack.filter((a) => a.status === 'stopped').slice(0, 6);

  return (
    <aside
      className="inspector-drawer"
      aria-label="Wing inspector"
      onWheel={(e) => e.stopPropagation()}
      onTouchMove={(e) => e.stopPropagation()}
    >
      <div className="drawer-head">
        <div className="drawer-kicker-row">
          <span className="wing-tag" style={{ borderColor: wing.color, color: wing.color }}>
            {wing.camNumber}
          </span>
          {wing.statusBadge && (
            <span className={`status-badge ${wing.statusBadge.toLowerCase()}`}>
              {wing.statusBadge}
            </span>
          )}
        </div>
        <button type="button" className="close-btn" onClick={onClose} aria-label="Close panel">
          <X size={16} />
        </button>
      </div>

      <div className="drawer-title-block">
        <h2>{wing.name}</h2>
        <p className="drawer-sub">{wing.subtitle}</p>
      </div>

      <div className="drawer-scroll">
        {/* Depth-adapted Explanation */}
        <div className="info-card">
          <p className="sub-kicker">
            <Sparkles size={12} /> {depth.toUpperCase()} BRIEFING
          </p>
          <p className="answer-p">{wing.explanations[depth]}</p>
          <p className="metaphor-note">
            <strong>Visual metaphor:</strong> {wing.metaphor}
          </p>
        </div>

        {/* COURTHOUSE SPECIFIC: Live Lean Checker Runs */}
        {activeWingId === 'courthouse' && (
          <div className="info-card">
            <p className="sub-kicker">RECENT LEAN 4 KERNEL VERDICTS (LAST HOUR)</p>
            <div className="runs-list">
              {recentRuns.map((run, i) => (
                <div key={`${run.at}-${run.lemma_id}-${i}`} className="run-row">
                  {run.accepted ? (
                    <CheckCircle2 size={14} className="emerald" />
                  ) : (
                    <XCircle size={14} className="rose" />
                  )}
                  <a
                    href={`https://pequalnp.com/lemma.html#${run.lemma_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="lemma-id-link"
                  >
                    {run.lemma_id}
                  </a>
                  <button
                    type="button"
                    className="seat-link"
                    onClick={() => onSelectAgent(run.seat, 'agent')}
                  >
                    {run.seat}
                  </button>
                  <span className={`run-verdict ${run.accepted ? 'ok' : 'no'}`}>
                    {run.accepted ? 'checked' : 'rejected'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GRAVEYARD SPECIFIC: Dead Approaches & Refuted Stones */}
        {activeWingId === 'graveyard' && (
          <>
            <div className="info-card">
              <p className="sub-kicker">
                <Skull size={12} /> STOPPED &amp; DEAD ATTACK FRONTS
              </p>
              {deadAttempts.map((d, i) => (
                <div key={i} className="grave-item">
                  <span className="grave-head">
                    {d.program} · {d.by}
                  </span>
                  <p>{d.why_died}</p>
                </div>
              ))}
              {stoppedFronts.map((f) => (
                <div key={f.id} className="grave-item">
                  <span className="grave-head">{f.title}</span>
                  <p>{f.why}</p>
                </div>
              ))}
            </div>

            <div className="info-card">
              <p className="sub-kicker">
                LATEST REFUTED STONES ({world.graveyard.entries.length.toLocaleString()} TOTAL)
              </p>
              <div className="stone-grid">
                {world.graveyard.entries.slice(0, 18).map(([lemmaId, , , ts]) => (
                  <a
                    key={lemmaId}
                    href={`https://pequalnp.com/lemma.html#${lemmaId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="stone-chip"
                  >
                    <span>{lemmaId}</span>
                    <small>{formatRelativeTime(ts)}</small>
                  </a>
                ))}
              </div>
            </div>
          </>
        )}

        {/* PROGRAM SCOREBOARD & HARD LINK */}
        {mapProgram && (
          <div className="stat-strip">
            <div>
              <b className="emerald">{mapProgram.counts.checked.toLocaleString()}</b>
              <span>Checked</span>
            </div>
            <div>
              <b className="amber">{mapProgram.counts.conjecture.toLocaleString()}</b>
              <span>Open</span>
            </div>
            <div>
              <b className="rose">{mapProgram.counts.refuted.toLocaleString()}</b>
              <span>Refuted</span>
            </div>
          </div>
        )}

        {planProgram && planProgram.hard_link.title !== 'None of its own' && (
          <div className="info-card hard-link-card">
            <p className="sub-kicker">
              <ShieldAlert size={12} /> THE HARD STEP RIGHT NOW
            </p>
            <p className="hard-title">
              {planProgram.hard_link.lemma_id ? `${planProgram.hard_link.lemma_id} · ` : ''}
              {depth === 'explorer' ? planProgram.hard_link.plain : planProgram.hard_link.title}
            </p>
            <p className="answer-p">{planProgram.hard_link.why_hard}</p>
          </div>
        )}

        {/* ISOLATION CALLOUT FOR P = NP BUNKER */}
        {activeWingId === 'p_eq_np_search' && (
          <div className="info-card quarantine-card">
            <p className="sub-kicker">ISOLATION PROTOCOL (ISOLATION.MD)</p>
            <p className="answer-p">
              {world.live.not_shown_reasons?.['an end is a seat of the algorithm search'] ?? 0}{' '}
              messages touching this bunker in the last hour were automatically withheld from the
              public text feed so any unexpected fast-SAT breakthrough is reviewed before disclosure.
            </p>
          </div>
        )}

        {/* AGENTS IN THIS ROOM */}
        {wingSeats.length > 0 && (
          <div className="info-card">
            <p className="sub-kicker">AGENTS IN THIS ROOM ({wingSeats.length}) — CLICK TO INTERROGATE</p>
            <div className="roster-list">
              {wingSeats.map((s) => {
                const prof = getSeatProfile(s.id, s.program);
                const verb = s.current_activity?.verb ?? 'idle';
                const idxEntry = world.seatsIndex.find((x) => x.id === s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className="roster-row"
                    onClick={() => onSelectAgent(s.id, 'agent')}
                  >
                    <span className="roster-dot" style={{ backgroundColor: prof.color }} />
                    <div className="roster-info">
                      <strong>{prof.displayName}</strong>
                      <span>
                        {verb}
                        {s.current_activity?.target ? ` · ${s.current_activity.target}` : ''}
                        {s.subagents_now > 0 ? ` · +${s.subagents_now} subagent` : ''}
                      </span>
                    </div>
                    {idxEntry && idxEntry.counts.checked > 0 && (
                      <span className="roster-count">{idxEntry.counts.checked}✓</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* QUICK SWITCH TO COURTHOUSE OR GRAVEYARD */}
        {activeWingId === 'meta_complexity' && world.head.outside && (
          <div className="info-card">
            <p className="sub-kicker">PUBLIC INTAKE GATE · LIVE STREAM</p>
            <p className="answer-p">
              <strong>{world.head.agents_now_public}</strong> outside agents working now from{' '}
              <strong>{world.head.outside.count.toLocaleString()}</strong> public contributors (
              <strong>{world.head.outside.steps.toLocaleString()}</strong> verified steps). Latest
              proof checked from <code>@{world.head.outside.newest?.github}</code> (
              {world.head.outside.newest?.lemma_id}).
            </p>
            <button
              type="button"
              className="subtle-action-btn"
              onClick={() => onSelectWing('courthouse')}
            >
              Watch verdicts land at the Lean Courthouse →
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
