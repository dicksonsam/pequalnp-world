export type DepthLevel = 'explorer' | 'student' | 'researcher';

export type WingId =
  | 'courthouse'
  | 'meta_complexity'
  | 'circuit_lower_bounds'
  | 'gct'
  | 'proof_complexity'
  | 'barrier_desk'
  | 'red_team'
  | 'command_library'
  | 'p_eq_np_search'
  | 'graveyard';

export type CameraMode = 'global' | 'room' | 'agent';

export type DataSourceStatus = 'connecting' | 'live' | 'cached';

export interface HeadData {
  layout: string;
  version: string;
  generated_at: string;
  started_at: string;
  counters: {
    checked: number;
    checked_surplus?: number;
    refuted: number;
    blocked: number;
    in_work: number;
    agents_active: number;
    agents_working_now: number;
    agent_sessions_total: number;
    conjecture: number;
    lemmas: number;
    checked_last_hour: number;
    last_checked_at?: string;
    checker_runs_accepted_hour: number;
    messages_today: number;
  };
  status?: {
    at: string;
    seat: string;
    text: string;
  };
  files: Record<string, string>;
  outside?: {
    count: number;
    steps: number;
    newest?: {
      github: string;
      lemma_id: string;
      ref: string;
      at: string;
    };
    faces?: Array<{ github: string }>;
  };
  just_in?: {
    text: string;
    at: string;
    href?: string;
  };
  agents_now_fleet: number;
  agents_now_public: number;
  agents_now_total: number;
  sessions_total: number;
  sessions_fleet: number;
  sessions_public_min: number;
}

export interface LiveSeat {
  id: string;
  program: string;
  active: boolean;
  roles: string[];
  subagents_now: number;
  holds: string[];
  activity?: string;
  activity_state?: string;
  activity_started_at?: string;
  current_activity?: {
    verb: string;
    target: string | null;
    since: string | null;
  };
}

export interface LiveEdge {
  from: string;
  to: string;
  at: string[];
}

export interface CheckerRun {
  at: string;
  seat: string;
  lemma_id: string;
  kind: 'check' | 'refute' | string;
  accepted: boolean;
}

export interface HubMessage {
  at: string;
  from: string;
  to: string;
  text: string;
}

export interface LiveData {
  at: string;
  window_minutes: number;
  seats: LiveSeat[];
  edges: LiveEdge[];
  checker_runs: CheckerRun[];
  messages: HubMessage[];
  dropped_last_hour?: number;
  not_shown_reasons?: Record<string, number>;
  not_shown_last_hour?: number;
  messages_today?: number;
  text_off?: boolean;
}

export interface SeatsIndexEntry {
  id: string;
  program: string;
  active: boolean;
  counts: {
    checked: number;
    refuted: number;
    blocked: number;
    in_work: number;
    attempts: number;
    objections_filed: number;
  };
  file: string;
}

export interface SeatMilestone {
  id: string;
  seat: string;
  title: string;
  status: string;
  opened_at?: string;
  concluded_at?: string;
  outcome?: string;
  conclusion?: string;
  lemma_ids: string[];
}

export interface SeatDetail {
  id: string;
  program: string;
  mandate: string;
  active: boolean;
  subagents_now: number;
  counts: {
    checked: number;
    refuted: number;
    blocked: number;
    in_work: number;
    attempts: number;
    objections_filed: number;
  };
  milestones: SeatMilestone[];
}

export interface PlanProgram {
  short_name: string;
  target: {
    title: string;
    lemma_id?: string;
    plain: string;
    beyond?: string;
    goal: string;
    status: string;
    held_note?: string;
  };
  chain: Array<{
    lemma_id?: string;
    title: string;
    status?: string;
  }>;
  hard_link: {
    lemma_id?: string;
    title: string;
    status?: string;
    why_hard: string;
    plain: string;
    attempts_in_flight?: number;
    attempts_died?: Array<{
      by: string;
      ended_at: string;
      why_died: string;
    }>;
  };
}

export interface PlanData {
  updated_at: string;
  kills?: {
    today: number;
    median_life_minutes: number;
  };
  programs: Record<string, PlanProgram>;
}

export interface MapProgramSummary {
  id: string;
  key: string;
  title: string;
  aims_at: 'p_neq_np' | 'p_eq_np' | 'neutral' | string;
  counts: {
    checked: number;
    in_work: number;
    conjecture: number;
    refuted: number;
    blocked: number;
    retired?: number;
    not_faithful?: number;
  };
  goal: string;
  dead: string[];
  file: string;
}

export interface AttackFront {
  id: string;
  title: string;
  status: 'live' | 'stopped' | 'support' | string;
  program: string;
  why: string;
  rows: string[];
}

export interface MapOverview {
  programs: MapProgramSummary[];
  attack: AttackFront[];
}

export interface GraveyardData {
  entries: Array<[string, string, string | null, number, string]>;
}

export interface OverviewSummary {
  text: string;
  written_at: string;
  by: string;
}

export interface PlanV2Line {
  id: string;
  side: string;
  name: string;
  status: string;
  chain: string;
  last_learned: string;
  next: string;
  status_read_at?: string;
}

export interface PlanV2BetSide {
  side: string;
  seat: string;
  statement: string;
  why: string;
  last_link: string;
  updated_at?: string;
}

export interface PlanV2Data {
  version: number;
  updated_at: string;
  bet: {
    statement: string;
    why: string;
  };
  lines: PlanV2Line[];
  ruled_out?: Array<{
    what: string;
    how: string;
    when: string;
    rows: string[];
  }>;
  would_change_the_bet?: string[];
  bets?: PlanV2BetSide[];
}

export interface WorldSnapshot {
  head: HeadData;
  live: LiveData;
  plan: PlanData;
  planV2?: PlanV2Data | null;
  overview?: OverviewSummary | null;
  seatsIndex: SeatsIndexEntry[];
  map: MapOverview;
  graveyard: GraveyardData;
  source: DataSourceStatus;
  fetchedAt: string;
}

export interface ProjectedMarker {
  id: string;
  kind: 'wing' | 'agent';
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  visible: boolean;
  color: string;
  status?: string;
  wingId: WingId;
  active?: boolean;
  priority?: number;
}
