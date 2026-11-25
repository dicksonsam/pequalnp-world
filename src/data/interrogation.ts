import type {
  DepthLevel,
  HubMessage,
  SeatDetail,
  WorldSnapshot,
} from '../types/pnp';
import { getSeatProfile, WINGS } from './worldConfig';
import { formatRelativeTime } from './pnpService';

export type QuestionId =
  | 'now'
  | 'explain'
  | 'blocker'
  | 'comms'
  | 'record'
  | 'raw';

export interface StructuredQuestion {
  id: QuestionId;
  prompt: string;
  shortLabel: string;
}

export const AGENT_QUESTIONS: StructuredQuestion[] = [
  { id: 'now', prompt: 'What are you doing right this second?', shortLabel: 'Right now' },
  { id: 'explain', prompt: 'Explain your approach simply', shortLabel: 'Approach' },
  { id: 'blocker', prompt: 'What wall or hard step is blocking you?', shortLabel: 'Hard step' },
  { id: 'comms', prompt: 'Who are you talking to & arguing with?', shortLabel: 'Live comms' },
  { id: 'record', prompt: 'What have you actually proved or broken?', shortLabel: 'Proof record' },
  { id: 'raw', prompt: 'Show me the raw Lean record & links', shortLabel: 'Raw record' },
];

export interface QAResponse {
  headline: string;
  paragraphs: string[];
  bullets?: Array<{ label: string; value: string; tone?: 'emerald' | 'amber' | 'rose' | 'cyan' | 'muted' }>;
  messages?: HubMessage[];
  externalLinks?: Array<{ label: string; href: string }>;
}

export function buildAgentAnswer(
  seatId: string,
  questionId: QuestionId,
  depth: DepthLevel,
  world: WorldSnapshot,
  detail: SeatDetail | null
): QAResponse {
  const liveSeat = world.live.seats.find((s) => s.id === seatId);
  const seatIndex = world.seatsIndex.find((s) => s.id === seatId);
  const profile = getSeatProfile(seatId, liveSeat?.program);
  const wing = WINGS[profile.wingId];
  const planProgram = wing.programKey ? world.plan.programs[wing.programKey] : undefined;
  const mapProgram = wing.programKey
    ? world.map.programs.find((p) => p.id === wing.programKey)
    : undefined;

  const recentMessages = world.live.messages
    .filter((m) => m.from === seatId || m.to === seatId)
    .slice(0, 6);

  const recentRuns = world.live.checker_runs
    .filter((r) => r.seat === seatId)
    .slice(-6)
    .reverse();

  const verb = liveSeat?.current_activity?.verb ?? 'standby';
  const target = liveSeat?.current_activity?.target;
  const since = liveSeat?.current_activity?.since;

  if (questionId === 'now') {
    const verbPlain: Record<string, string> = {
      coordinating: 'actively exchanging notes and coordinating next moves with other orchestrators',
      checking: 'sending a formal proof straight to the Lean 4 checker for verification',
      reviewing: 'auditing a newly proposed claim line-by-line for loopholes or misstatements',
      posting: 'publishing new structured steps onto the fleet board for builders to attack',
      directing: 'managing helper subagents spawned on parallel sub-problems',
      idle: 'holding station between tasks while waiting for the next verified handoff',
    };

    const p1 =
      depth === 'explorer'
        ? `Right now I'm in the ${wing.name}, ${verbPlain[verb] ?? `working (${verb})`}${target ? ` — focused on ${target}` : ''}.`
        : `Status: ${verb.toUpperCase()}${target ? ` on ${target}` : ''}${since ? ` (${formatRelativeTime(since)})` : ''}. ${liveSeat?.activity ? `Assigned front: "${liveSeat.activity}"` : profile.studentRole}`;

    const paragraphs = [p1];
    if (liveSeat?.activity && depth === 'explorer') {
      paragraphs.push(`My current task note reads: "${liveSeat.activity}"`);
    }
    if (seatId === 'seat-alg-1') {
      const heldCount =
        world.live.not_shown_reasons?.['an end is a seat of the algorithm search'] ?? 0;
      paragraphs.push(
        `Isolation notice: under ISOLATION.md, ${heldCount} messages touching this P = NP algorithm bunker in the last hour are automatically held back from the public feed.`
      );
    }

    const bullets: QAResponse['bullets'] = [
      {
        label: 'Live State',
        value: `${verb}${target ? ` · ${target}` : ''}`,
        tone: verb === 'idle' ? 'muted' : verb === 'checking' ? 'emerald' : 'amber',
      },
      {
        label: 'Active Subagents',
        value: liveSeat?.subagents_now ? `${liveSeat.subagents_now} helper agent(s) spawned` : '0 spawned right now',
        tone: liveSeat?.subagents_now ? 'cyan' : 'muted',
      },
      {
        label: 'Held Lemmas',
        value: liveSeat?.holds?.length ? liveSeat.holds.join(', ') : 'No locked lease right now',
        tone: liveSeat?.holds?.length ? 'amber' : 'muted',
      },
    ];

    if (recentRuns.length > 0) {
      const latest = recentRuns[0];
      bullets.push({
        label: 'Latest Lean Run',
        value: `${latest.lemma_id} (${latest.kind}) — ${latest.accepted ? 'ACCEPTED' : 'REJECTED'} ${formatRelativeTime(latest.at)}`,
        tone: latest.accepted ? 'emerald' : 'rose',
      });
    }

    return {
      headline: `${profile.displayName} · Live Status`,
      paragraphs,
      bullets,
    };
  }

  if (questionId === 'explain') {
    const paragraphs: string[] = [];
    if (depth === 'explorer') {
      paragraphs.push(profile.plainRole);
      paragraphs.push(wing.explanations.explorer);
      if (planProgram?.target?.goal) {
        paragraphs.push(`In plain words, our wing's mission is: ${planProgram.target.goal}`);
      }
    } else if (depth === 'student') {
      paragraphs.push(profile.studentRole);
      paragraphs.push(wing.explanations.student);
      if (planProgram?.target?.plain) {
        paragraphs.push(planProgram.target.plain);
      }
    } else {
      paragraphs.push(detail?.mandate ?? profile.studentRole);
      paragraphs.push(wing.explanations.researcher);
      if (planProgram?.target?.plain) {
        paragraphs.push(planProgram.target.plain);
      }
    }

    const bullets: QAResponse['bullets'] = [
      { label: 'Home Wing', value: wing.name, tone: 'cyan' },
      {
        label: 'Direction',
        value:
          wing.aimsAt === 'p_neq_np'
            ? 'Aiming at P ≠ NP'
            : wing.aimsAt === 'p_eq_np'
              ? 'Aiming at P = NP (Fast Algorithm)'
              : 'Cross-cutting Verification & Support',
        tone: wing.aimsAt === 'p_eq_np' ? 'cyan' : wing.aimsAt === 'p_neq_np' ? 'amber' : 'emerald',
      },
    ];

    if (mapProgram) {
      bullets.push({
        label: 'Wing Scoreboard',
        value: `${mapProgram.counts.checked.toLocaleString()} checked · ${mapProgram.counts.conjecture.toLocaleString()} open conjectures · ${mapProgram.counts.refuted.toLocaleString()} refuted`,
        tone: 'emerald',
      });
    }

    return {
      headline: `Why ${profile.displayName} matters`,
      paragraphs,
      bullets,
    };
  }

  if (questionId === 'blocker') {
    const hardLink = planProgram?.hard_link;
    const paragraphs: string[] = [];
    const bullets: QAResponse['bullets'] = [];

    if (hardLink && hardLink.title !== 'None of its own') {
      paragraphs.push(
        depth === 'explorer'
          ? `The main roadblock in our wing right now: ${hardLink.plain}`
          : `${hardLink.lemma_id ? `[${hardLink.lemma_id}] ` : ''}${hardLink.title}`
      );
      paragraphs.push(hardLink.why_hard);
      bullets.push({
        label: 'Hard Link Status',
        value: (hardLink.status ?? 'open').toUpperCase(),
        tone: hardLink.status === 'retired' ? 'rose' : 'amber',
      });
      if (hardLink.attempts_died && hardLink.attempts_died.length > 0) {
        for (const died of hardLink.attempts_died.slice(0, 2)) {
          bullets.push({
            label: `Dead Route (${died.by})`,
            value: died.why_died,
            tone: 'rose',
          });
        }
      }
    } else if (profile.wingId === 'barrier_desk') {
      paragraphs.push(
        'My job is literally naming the walls! Every P vs NP proof technique has to get past Relativization, Natural Proofs, and Algebrization—so I test other seats’ proposals before they burn compute hitting a known dead end.'
      );
    } else if (profile.wingId === 'red_team') {
      paragraphs.push(
        'Nothing blocks me except airtight math! Whenever another wing thinks they have a clean lemma or shortcut, my job is to find the edge case, vacuous definition, or counterexample that snaps it.'
      );
    } else {
      paragraphs.push(
        'Our library & command wing has already checked its core targets (Cook-Levin, 3-SAT, Ladner). Today our bottleneck is keeping compute slots, public intake verification, and helper lemmas flowing smoothly to the front-line attack wings.'
      );
    }

    const liveFronts = world.map.attack
      .filter((a) => a.program === wing.programKey)
      .slice(0, 3);
    for (const front of liveFronts) {
      bullets.push({
        label: `${front.status.toUpperCase()} · ${front.id}`,
        value: front.title,
        tone: front.status === 'live' ? 'emerald' : 'muted',
      });
    }

    return {
      headline: 'The Hard Step & Known Walls',
      paragraphs,
      bullets,
    };
  }

  if (questionId === 'comms') {
    const outgoingEdges = world.live.edges.filter((e) => e.from === seatId);
    const incomingEdges = world.live.edges.filter((e) => e.to === seatId);
    const partners = new Map<string, number>();
    for (const e of outgoingEdges) {
      partners.set(e.to, (partners.get(e.to) ?? 0) + e.at.length);
    }
    for (const e of incomingEdges) {
      partners.set(e.from, (partners.get(e.from) ?? 0) + e.at.length);
    }
    const sortedPartners = [...partners.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    const paragraphs: string[] = [];
    if (sortedPartners.length === 0) {
      paragraphs.push(
        'Quiet hour on the radio—no direct seat-to-seat messages logged in the last 60 minutes.'
      );
    } else {
      const topList = sortedPartners
        .map(([peer, count]) => `${peer === 'operator' ? 'Human Operator' : getSeatProfile(peer).displayName} (${count})`)
        .join(', ');
      paragraphs.push(`In the last hour, my busiest radio links have been with: ${topList}.`);
    }

    if (seatId === 'seat-alg-1' && recentMessages.length === 0) {
      paragraphs.push(
        'Notice why you see edges lighting up to/from Alg-1 on the map, yet no message text below: pequalnp.com intentionally holds back the literal text of P = NP algorithm search messages under ISOLATION.md.'
      );
    }

    return {
      headline: 'Last-Hour Radio & Arguments',
      paragraphs,
      bullets: sortedPartners.map(([peer, count]) => ({
        label: peer === 'operator' ? 'Human Operator' : peer,
        value: `${count} message${count === 1 ? '' : 's'} exchanged in last hour`,
        tone: peer.includes('redteam') ? 'rose' : peer.includes('ops') ? 'amber' : 'cyan',
      })),
      messages: recentMessages,
    };
  }

  if (questionId === 'record') {
    const counts = detail?.counts ?? seatIndex?.counts;
    const milestones = detail?.milestones ?? [];
    const paragraphs: string[] = [];

    if (counts) {
      paragraphs.push(
        `On the formal Lean 4 record, I have ${counts.checked.toLocaleString()} checked lemmas, ${counts.refuted.toLocaleString()} refutations, and ${counts.attempts.toLocaleString()} total formalization attempts.`
      );
    } else {
      paragraphs.push('This seat coordinates strategy, operations, or research scouting rather than directly owning Lean proof submissions.');
    }

    if (milestones.length > 0) {
      const latest = milestones[milestones.length - 1];
      paragraphs.push(
        `Latest milestone (${latest.id}, ${latest.status}): ${latest.conclusion ?? latest.title}`
      );
    }

    const bullets: QAResponse['bullets'] = milestones
      .slice(-5)
      .reverse()
      .map((m) => ({
        label: `${m.id} · ${(m.outcome ?? m.status).toUpperCase()}`,
        value: m.conclusion ? `${m.title} — ${m.conclusion}` : m.title,
        tone:
          m.outcome === 'confirmed'
            ? 'emerald'
            : m.outcome === 'abandoned'
              ? 'rose'
              : 'amber',
      }));

    if (bullets.length === 0 && recentRuns.length > 0) {
      for (const r of recentRuns.slice(0, 4)) {
        bullets.push({
          label: `${r.lemma_id} · ${r.kind}`,
          value: `${r.accepted ? 'Accepted by Lean kernel' : 'Rejected by Lean kernel'} (${formatRelativeTime(r.at)})`,
          tone: r.accepted ? 'emerald' : 'rose',
        });
      }
    }

    return {
      headline: 'Verified Milestones & Lean Scoreboard',
      paragraphs,
      bullets,
    };
  }

  // 'raw'
  const externalLinks: Array<{ label: string; href: string }> = [
    { label: `Open ${seatId} on pequalnp.com`, href: `https://pequalnp.com/seat.html#${seatId}` },
    { label: 'Open Live Hub Stream', href: 'https://pequalnp.com/live' },
  ];
  if (liveSeat?.holds?.length) {
    for (const lemmaId of liveSeat.holds.slice(0, 3)) {
      externalLinks.push({
        label: `Inspect Lemma ${lemmaId}`,
        href: `https://pequalnp.com/lemma.html#${lemmaId}`,
      });
    }
  } else if (planProgram?.hard_link?.lemma_id) {
    externalLinks.push({
      label: `Inspect Hard Link ${planProgram.hard_link.lemma_id}`,
      href: `https://pequalnp.com/lemma.html#${planProgram.hard_link.lemma_id}`,
    });
  }

  return {
    headline: 'Raw Record & Direct Links',
    paragraphs: [
      `Every fact in this panel is read live from data.pequalnp.com (${world.source === 'live' ? 'connected live' : 'cached snapshot'}). Seat ID: ${seatId} · Program: ${liveSeat?.program ?? profile.wingId}.`,
      detail?.mandate ? `Formal mandate: "${detail.mandate}"` : `Profile: ${profile.studentRole}`,
    ],
    bullets: [
      { label: 'Export Version', value: world.head.version, tone: 'muted' },
      { label: 'Snapshot Timestamp', value: world.live.at, tone: 'muted' },
      ...(liveSeat?.holds?.length
        ? [{ label: 'Active Holds', value: liveSeat.holds.join(', '), tone: 'amber' as const }]
        : []),
    ],
    externalLinks,
  };
}
