import { createRandom } from '../../../core/mock/random';
import { HISTORY_MONTHS, OPENING_MRR, REVENUE_HISTORY } from '../../../core/mock/revenue-history';
import { PLAN_IDS, PLANS } from '../../../core/models/plan';
import {
  ActiveUsersPoint,
  Cohort,
  MrrMovement,
  MrrPoint,
  OverviewData,
  OverviewRange,
  PlanBreakdown,
  RecentSignup,
} from './overview.models';

const RANGE_MONTHS: Record<OverviewRange, number> = { '3m': 3, '6m': 6, '12m': 12, '24m': 24 };

const COMPANIES = [
  'Lumenworks', 'Brightpath', 'Kestrel Labs', 'Fernhill', 'Quanta Health', 'Tidewater', 'Cobalt Freight',
  'Northbeam', 'Pinecrest', 'Halcyon', 'Vantage Dental', 'Arcadia Studio', 'Mosaic HR', 'Driftwood',
];
const CONTACTS = [
  'Maya Chen', 'Leo Fischer', 'Sofia Rossi', 'Daniel Okafor', 'Emma Larsen', 'Noah Patel', 'Chloe Martin',
  'Lucas Silva', 'Ava Thompson', 'Mateo García', 'Hannah Weber', 'Ethan Brooks',
];

const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthStart = (offset: number) => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
};
const pct = (a: number, b: number) => (b === 0 ? 0 : ((a - b) / b) * 100);

/**
 * Monthly totals derived from the shared per-plan history, so MRR, customers and
 * churn match the Reports page exactly.
 */
function buildHistory() {
  // Only used to split the residual revenue change into expansion and contraction.
  const rnd = createRandom(20240611);
  const mrr: MrrPoint[] = [];
  const movements: MrrMovement[] = [];
  const churnRates: number[] = [];

  let prevMrr = PLAN_IDS.reduce((s, p) => s + OPENING_MRR[p], 0);
  for (let i = 0; i < HISTORY_MONTHS; i++) {
    const months = PLAN_IDS.map((p) => REVENUE_HISTORY[p][i]);
    const sum = (key: 'mrr' | 'customers' | 'start' | 'lost' | 'newMrr' | 'churnedMrr' | 'netNewMrr') =>
      months.reduce((s, m) => s + m[key], 0);

    const total = sum('mrr');
    const newBusiness = sum('newMrr');
    const churned = sum('churnedMrr');
    // What new and churned revenue don't explain comes from existing accounts:
    // show it as expansion net of a small contraction (the four bars still add up to net new MRR).
    const existing = sum('netNewMrr') - newBusiness + churned;
    let contraction = prevMrr * rnd.float(0.004, 0.008);
    let expansion = existing + contraction;
    if (expansion < 0) {
      expansion = 0;
      contraction = -existing;
    }

    const month = months[0].month;
    movements.push({
      month,
      newBusiness: Math.round(newBusiness),
      expansion: Math.round(expansion),
      contraction: -Math.round(contraction),
      churned: -Math.round(churned),
    });
    mrr.push({ month, mrr: Math.round(total), customers: sum('customers') });
    churnRates.push(Number(((sum('lost') / sum('start')) * 100).toFixed(2)));
    prevMrr = total;
  }
  return { mrr, movements, churnRates };
}

function buildActiveUsers(customers: number, days: number): ActiveUsersPoint[] {
  const rnd = createRandom(777);
  const points: ActiveUsersPoint[] = [];
  const today = new Date();
  const total = 730;
  for (let i = total - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
    const trend = 0.55 + 0.45 * (1 - i / total); // product usage grows over time
    const weekday = d.getUTCDay();
    const weekendFactor = weekday === 0 || weekday === 6 ? 0.62 : 1;
    const base = customers * 7.6 * trend;
    const dau = Math.round(base * weekendFactor * (1 + rnd.noise(0.06)));
    const wau = Math.round(base * 2.3 * (1 + rnd.noise(0.025)));
    points.push({ date: iso(d), dau, wau });
  }
  const slice = points.slice(-days);
  if (days <= 120) return slice;

  // Aggregate to weekly averages for long ranges. Walk back from today so
  // every bucket is a full week (a partial week would skew the average).
  const weekly: ActiveUsersPoint[] = [];
  for (let end = slice.length; end - 7 >= 0; end -= 7) {
    const chunk = slice.slice(end - 7, end);
    weekly.unshift({
      date: chunk[0].date,
      dau: Math.round(chunk.reduce((s, p) => s + p.dau, 0) / chunk.length),
      wau: Math.round(chunk.reduce((s, p) => s + p.wau, 0) / chunk.length),
    });
  }
  return weekly;
}

function buildCohorts(): Cohort[] {
  const rnd = createRandom(4242);
  const cohorts: Cohort[] = [];
  const count = 8;
  for (let c = count - 1; c >= 0; c--) {
    const months = c + 1; // older cohorts have more data points
    const retention = [100];
    let r = 100;
    for (let m = 1; m < Math.min(months, count); m++) {
      // Steep first-month drop, then flattening curve; newer cohorts retain a bit better.
      const drop = m === 1 ? rnd.float(9, 14) : rnd.float(1.2, 4.2) / Math.sqrt(m);
      r = Math.max(r - drop + (count - c) * 0.15, 40);
      retention.push(Number(r.toFixed(1)));
    }
    cohorts.push({ month: iso(monthStart(-c)), customers: rnd.int(38, 71), retention });
  }
  return cohorts;
}

function buildPlans(): PlanBreakdown[] {
  return PLAN_IDS.map((plan) => {
    const last = REVENUE_HISTORY[plan].at(-1)!;
    return { plan, customers: last.customers, mrr: Math.round(last.mrr) };
  });
}

function buildRecentSignups(): RecentSignup[] {
  const rnd = createRandom(99);
  const minutesAgo = [7, 26, 58, 140, 260, 410];
  return minutesAgo.map((m, i) => {
    const plan = rnd.weighted(PLAN_IDS, [5, 4, 2, 1]);
    const seats = plan === 'enterprise' ? 1 : rnd.int(1, 4);
    return {
      id: `sig_${i}`,
      company: COMPANIES[(i * 3) % COMPANIES.length],
      contact: rnd.pick(CONTACTS),
      plan,
      mrr: PLANS[plan].price * seats,
      at: new Date(Date.now() - m * 60_000).toISOString(),
    };
  });
}

export function buildOverview(range: OverviewRange): OverviewData {
  const months = RANGE_MONTHS[range];
  const history = buildHistory();
  const last = history.mrr.at(-1)!;
  const prev = history.mrr.at(-2)!;

  const activeDaily = buildActiveUsers(last.customers, 60);
  const mau = Math.round(activeDaily.at(-1)!.wau * 1.9);
  const mauPrev = Math.round(activeDaily.at(-31)!.wau * 1.9);
  const arpu = last.mrr / last.customers;
  const arpuPrev = prev.mrr / prev.customers;
  const churnNow = history.churnRates.at(-1)!;
  const churnPrev = history.churnRates.at(-2)!;
  const spark = <T>(arr: T[], map: (v: T) => number) => arr.slice(-12).map(map);

  return {
    kpis: [
      { id: 'mrr', label: 'Monthly recurring revenue', value: last.mrr, delta: pct(last.mrr, prev.mrr), spark: spark(history.mrr, (p) => p.mrr) },
      { id: 'activeUsers', label: 'Monthly active users', value: mau, delta: pct(mau, mauPrev), spark: spark(activeDaily, (p) => p.wau) },
      { id: 'churnRate', label: 'Customer churn rate', value: churnNow, delta: churnNow - churnPrev, spark: spark(history.churnRates, (v) => v) },
      { id: 'arpu', label: 'Avg. revenue per account', value: arpu, delta: pct(arpu, arpuPrev), spark: spark(history.mrr, (p) => p.mrr / p.customers) },
    ],
    mrr: history.mrr.slice(-months),
    movements: history.movements.slice(-months),
    plans: buildPlans(),
    activeUsers: buildActiveUsers(last.customers, months * 30),
    activeUsersGranularity: months * 30 > 120 ? 'week' : 'day',
    cohorts: buildCohorts(),
    recentSignups: buildRecentSignups(),
  };
}
