import { PlanId } from '../../../core/models/plan';

export type OverviewRange = '3m' | '6m' | '12m' | '24m';

export type KpiId = 'mrr' | 'activeUsers' | 'churnRate' | 'arpu';

export interface Kpi {
  id: KpiId;
  label: string;
  value: number;
  /** Change vs previous period: % for most KPIs, percentage points for `churnRate`. */
  delta: number;
  /** Recent history for the sparkline (oldest → newest). */
  spark: number[];
}

export interface MrrPoint {
  /** First day of the month, ISO date. */
  month: string;
  mrr: number;
  customers: number;
}

export interface MrrMovement {
  month: string;
  newBusiness: number;
  expansion: number;
  contraction: number;
  churned: number;
}

export interface PlanBreakdown {
  plan: PlanId;
  customers: number;
  mrr: number;
}

export interface ActiveUsersPoint {
  /** ISO date (day, or week start when the range is aggregated weekly). */
  date: string;
  dau: number;
  wau: number;
}

export interface Cohort {
  /** Signup month, ISO date. */
  month: string;
  customers: number;
  /** Retention % for month 0..n (month 0 = 100). */
  retention: number[];
}

export interface RecentSignup {
  id: string;
  company: string;
  contact: string;
  plan: PlanId;
  mrr: number;
  at: string;
}

export interface OverviewData {
  kpis: Kpi[];
  mrr: MrrPoint[];
  movements: MrrMovement[];
  plans: PlanBreakdown[];
  activeUsers: ActiveUsersPoint[];
  activeUsersGranularity: 'day' | 'week';
  cohorts: Cohort[];
  recentSignups: RecentSignup[];
}
