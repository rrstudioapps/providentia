import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { mockResponse } from '../mock/mock-response';
import { storage } from '../storage/local-storage';
import { NotificationsApi } from './notifications.api';
import { AppNotification } from './notifications.models';

const READ_KEY = 'mock.readNotifications';
const MINUTE = 60_000;

/** A fixed feed with timestamps relative to now; read state is kept in localStorage. */
const FEED: (Omit<AppNotification, 'createdAt' | 'read'> & { minutesAgo: number; initiallyRead?: boolean })[] = [
  { id: 'ntf_6', kind: 'upgrade', title: 'Atlas Robotics upgraded to Enterprise', minutesAgo: 12, link: '/users?q=atlas%20robotics' },
  { id: 'ntf_5', kind: 'payment_failed', title: 'Invoice payment failed for Bluefin Logistics', minutesAgo: 64, link: '/users?status=past_due' },
  { id: 'ntf_4', kind: 'churn_risk', title: '3 Scale accounts inactive for 14 days', minutesAgo: 5 * 60, link: '/users?plan=scale&sort=lastActiveAt' },
  { id: 'ntf_3', kind: 'signups', title: '38 new trial sign-ups this week', minutesAgo: 26 * 60, link: '/users?status=trialing', initiallyRead: true },
  { id: 'ntf_2', kind: 'report', title: 'Your weekly revenue report is ready', minutesAgo: 3 * 24 * 60, link: '/reports', initiallyRead: true },
];

@Injectable()
export class MockNotificationsApi extends NotificationsApi {
  list(): Observable<AppNotification[]> {
    return mockResponse(() => {
      const read = new Set(storage.get<string[]>(READ_KEY, []));
      return FEED.map(({ minutesAgo, initiallyRead, ...n }) => ({
        ...n,
        createdAt: new Date(Date.now() - minutesAgo * MINUTE).toISOString(),
        read: !!initiallyRead || read.has(n.id),
      }));
    });
  }

  markRead(ids: string[]): Observable<void> {
    return mockResponse(() => {
      storage.set(READ_KEY, [...new Set([...storage.get<string[]>(READ_KEY, []), ...ids])]);
    });
  }
}
