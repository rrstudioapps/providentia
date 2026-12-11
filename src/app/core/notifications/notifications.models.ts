export type NotificationKind = 'upgrade' | 'payment_failed' | 'signups' | 'churn_risk' | 'report';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  createdAt: string;
  read: boolean;
  /** In-app route to open when the notification is clicked. */
  link?: string;
}
