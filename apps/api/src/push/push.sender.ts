import { Injectable } from '@nestjs/common';
import * as webpush from 'web-push';
import type { StoredSubscription } from './push.repository.js';

export const PUSH_SENDER = Symbol('PUSH_SENDER');

export interface PushMessage {
  title: string;
  body: string;
  /** The page opened when the notification is tapped, e.g. "/coach". */
  url: string;
}

export type PushOutcome = 'sent' | 'gone' | 'failed';

export interface PushSender {
  /** The public VAPID key the browser needs to subscribe; null when push is not configured. */
  publicKey(): string | null;
  send(subscription: StoredSubscription, message: PushMessage): Promise<PushOutcome>;
}

/**
 * Sends through the browsers' push services with VAPID keys from the environment
 * (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT as a mailto: address). Without the keys
 * the feature is simply off.
 */
@Injectable()
export class WebPushSender implements PushSender {
  private configured: boolean | null = null;

  private setup(): boolean {
    if (this.configured !== null) return this.configured;
    const { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: priv, VAPID_SUBJECT: subject } = process.env;
    if (!pub || !priv || !subject) {
      this.configured = false;
    } else {
      try {
        webpush.setVapidDetails(subject, pub, priv);
        this.configured = true;
      } catch {
        this.configured = false;
      }
    }
    return this.configured;
  }

  publicKey(): string | null {
    return this.setup() ? (process.env.VAPID_PUBLIC_KEY ?? null) : null;
  }

  async send(subscription: StoredSubscription, message: PushMessage): Promise<PushOutcome> {
    if (!this.setup()) return 'failed';
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        },
        JSON.stringify(message),
        { TTL: 60 * 60 * 12, urgency: 'low' },
      );
      return 'sent';
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      // 404 and 410 mean the person removed the subscription: forget the device.
      return status === 404 || status === 410 ? 'gone' : 'failed';
    }
  }
}
