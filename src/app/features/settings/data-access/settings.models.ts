export interface Profile {
  name: string;
  email: string;
  company: string;
  jobTitle: string;
  timezone: string;
  language: string;
}

export interface NotificationPrefs {
  weeklyReport: boolean;
  churnAlerts: boolean;
  paymentFailures: boolean;
  newSignups: boolean;
  productUpdates: boolean;
  /** Threshold (MRR, USD) above which churn alerts fire. */
  churnAlertThreshold: number;
  channel: 'email' | 'slack' | 'both';
}

export interface ActiveSession {
  id: string;
  device: string;
  location: string;
  lastSeen: string;
  current: boolean;
}

export interface SecuritySettings {
  twoFactorEnabled: boolean;
  sessions: ActiveSession[];
}

export interface PasswordChange {
  current: string;
  next: string;
}
