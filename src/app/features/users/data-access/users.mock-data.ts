import { createRandom } from '../../../core/mock/random';
import { HISTORY_MONTHS, REVENUE_HISTORY } from '../../../core/mock/revenue-history';
import { PLAN_IDS, PLANS, PlanId } from '../../../core/models/plan';
import { AppUser, UserStatus } from './users.models';

const FIRST = [
  'Olivia', 'Liam', 'Emma', 'Noah', 'Ava', 'Elijah', 'Sophia', 'Lucas', 'Mia', 'Mateo', 'Isabella', 'Leo',
  'Amelia', 'Kai', 'Harper', 'Ethan', 'Chloe', 'Daniel', 'Aria', 'Samuel', 'Nora', 'Hugo', 'Yuki', 'Priya',
  'Omar', 'Lena', 'Marco', 'Giulia', 'Sven', 'Ines', 'Rafael', 'Zara', 'Felix', 'Hana', 'Jonas', 'Maya',
  'Aiden', 'Clara', 'Diego', 'Elena', 'Finn', 'Grace', 'Ivan', 'Julia', 'Kenji', 'Lucia', 'Mika', 'Nadia',
  'Oscar', 'Paula', 'Ravi', 'Sara', 'Tomas', 'Uma', 'Victor', 'Wen', 'Yara', 'Zoe', 'Aisha', 'Bruno',
];
const LAST = [
  'Johnson', 'Rossi', 'Müller', 'Garcia', 'Nguyen', 'Kim', 'Patel', 'Silva', 'Novak', 'Dubois', 'Smith',
  'Tanaka', 'Larsen', 'Okafor', 'Kowalski', 'Moreau', 'Bianchi', 'Fischer', 'Haddad', 'Lindqvist', 'Costa',
  'Brooks', 'Chen', 'Weber', 'Romero', 'Andersen', 'Sato', 'Murphy', 'Ferrari', 'Jansen',
  'Alvarez', 'Becker', 'Conti', 'Dimitrov', 'Eriksson', 'Fontaine', 'Gallo', 'Horvat', 'Ito', 'Jovanovic',
  'Keller', 'Lopez', 'Mendes', 'Nakamura', 'Olsen', 'Petrov', 'Quinn', 'Reyes', 'Schmidt', 'Torres',
];
const COMPANIES = [
  'Lumenworks', 'Brightpath', 'Kestrel Labs', 'Fernhill', 'Quanta Health', 'Tidewater', 'Cobalt Freight',
  'Northbeam', 'Pinecrest', 'Halcyon', 'Vantage Dental', 'Arcadia Studio', 'Mosaic HR', 'Driftwood',
  'Bluefin Logistics', 'Solace Care', 'Granite Legal', 'Juniper Foods', 'Helix Bio', 'Orchard Retail',
  'Summit Realty', 'Polaris Media', 'Evergreen Edu', 'Atlas Robotics', 'Nimbus Cloud', 'Copperleaf',
  'Redwood Capital', 'Silverline', 'Waypoint Travel', 'Beacon Security',
];
const COUNTRIES = [
  'United States', 'United Kingdom', 'Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Canada',
  'Australia', 'Brazil', 'Japan', 'Sweden', 'India',
];

const ascii = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/gi, '').toLowerCase();

/**
 * Deterministic customer list, consistent with the shared revenue history: per plan, the paying
 * accounts (active + past due) are the customers of the latest month and their MRR adds up to the
 * plan's MRR, as on the Overview. Trials and accounts lost in the last three months come on top.
 */
export function buildUsers(): AppUser[] {
  const rnd = createRandom(1337);
  const now = Date.now();
  const day = 86_400_000;

  const listPrice = (plan: PlanId, seats: number) =>
    plan === 'starter'
      ? PLANS.starter.price * seats
      : plan === 'growth'
        ? PLANS.growth.price + 15 * (seats - 2)
        : plan === 'scale'
          ? PLANS.scale.price + 20 * (seats - 5)
          : rnd.int(24, 96) * 50; // enterprise: negotiated contract

  const lastMonth = HISTORY_MONTHS - 1;
  const accounts: { plan: PlanId; status: UserStatus; list: number }[] = [];
  for (const plan of PLAN_IDS) {
    const history = REVENUE_HISTORY[plan];
    const paying = history[lastMonth].customers;
    const lost = history.slice(-3).reduce((s, m) => s + m.lost, 0);
    const trials = Math.round(paying * 0.12);
    for (let i = 0; i < paying; i++) accounts.push({ plan, status: rnd.next() < 0.06 ? 'past_due' : 'active', list: 0 });
    for (let i = 0; i < trials; i++) accounts.push({ plan, status: 'trialing', list: 0 });
    for (let i = 0; i < lost; i++) accounts.push({ plan, status: 'churned', list: 0 });
  }

  const seatsOf = (plan: PlanId) => (plan === 'starter' ? rnd.int(1, 3) : plan === 'growth' ? rnd.int(2, 10) : rnd.int(5, 40));
  const seats = accounts.map((a) => seatsOf(a.plan));
  accounts.forEach((a, i) => (a.list = listPrice(a.plan, seats[i])));

  // Scale list prices so each plan's paying accounts add up to the plan's MRR.
  const factor = Object.fromEntries(
    PLAN_IDS.map((plan) => {
      const paying = accounts.filter((a) => a.plan === plan && (a.status === 'active' || a.status === 'past_due'));
      const sum = paying.reduce((s, a) => s + a.list, 0);
      return [plan, sum ? REVENUE_HISTORY[plan][lastMonth].mrr / sum : 0];
    }),
  ) as Record<PlanId, number>;

  // Mix plans and statuses (Fisher–Yates with the same seed), so ids don't follow the plan order.
  const list = accounts.map((a, i) => ({ ...a, seats: seats[i] }));
  for (let i = list.length - 1; i > 0; i--) {
    const j = rnd.int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }

  const usedNames = new Set<string>();
  return list.map(({ plan, status, list, seats }, i) => {
    // Unique full names: sorting by name should not show the same person three times.
    let first: string, last: string;
    do {
      first = rnd.pick(FIRST);
      last = rnd.pick(LAST);
    } while (usedNames.has(`${first} ${last}`) && usedNames.size < FIRST.length * LAST.length);
    usedNames.add(`${first} ${last}`);
    const company = rnd.pick(COMPANIES);
    const mrr = status === 'active' || status === 'past_due' ? Math.round(list * factor[plan]) : 0;

    const signedUpDaysAgo = status === 'trialing' ? rnd.int(1, 14) : rnd.int(15, 900);
    const lastActiveDaysAgo =
      status === 'churned' ? rnd.int(30, Math.max(31, signedUpDaysAgo)) : rnd.float(0, status === 'past_due' ? 20 : 6);

    return {
      id: `usr_${(i + 1).toString().padStart(4, '0')}`,
      name: `${first} ${last}`,
      email: `${ascii(first)}.${ascii(last)}@${ascii(company)}.test`,
      company,
      plan,
      status,
      seats,
      mrr,
      country: rnd.weighted(COUNTRIES, [30, 12, 10, 8, 7, 5, 5, 6, 4, 4, 3, 3, 3]),
      signedUpAt: new Date(now - signedUpDaysAgo * day).toISOString(),
      lastActiveAt: new Date(now - lastActiveDaysAgo * day).toISOString(),
    };
  });
}
