export type TeamSize = '1-10' | '11-50' | '51-200' | '200+';

export type OnboardingGoal = 'mrr' | 'churn' | 'cohorts' | 'reporting' | 'pricing';

export type DataSource = 'billing-api' | 'csv' | 'sample';

export interface OnboardingData {
  workspace: string;
  teamSize: TeamSize;
  goals: OnboardingGoal[];
  dataSource: DataSource;
  /** Teammate emails to invite; empty strings are ignored. */
  invites: string[];
}
