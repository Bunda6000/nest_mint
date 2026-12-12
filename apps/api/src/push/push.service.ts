import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  PUSH_LANGUAGES,
  type PushConfigResponse,
  type PushLanguage,
  type PushSubscribeData,
} from '@pennypeak/shared';
import { CoachService } from '../coach/coach.service.js';
import { USERS_REPOSITORY, type UsersRepository } from '../users/users.repository.js';
import { noteMessage, testMessage } from './push-text.js';
import { PUSH_REPOSITORY, type PushRepository } from './push.repository.js';
import { PUSH_SENDER, type PushSender } from './push.sender.js';

export interface PushJobResult {
  /** Devices that got a notification. */
  sent: number;
  /** People who had nothing worth a notification today. */
  skipped: number;
  /** Devices the push service reported as gone (removed), or that failed. */
  removed: number;
  failed: number;
}

const asLanguage = (value: string): PushLanguage =>
  (PUSH_LANGUAGES as readonly string[]).includes(value) ? (value as PushLanguage) : 'en';

@Injectable()
export class PushService {
  private readonly log = new Logger(PushService.name);

  constructor(
    @Inject(PUSH_REPOSITORY) private readonly repository: PushRepository,
    @Inject(PUSH_SENDER) private readonly sender: PushSender,
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    private readonly coach: CoachService,
  ) {}

  async config(userId: string): Promise<PushConfigResponse> {
    const devices = await this.repository.listForUser(userId);
    return { publicKey: this.sender.publicKey(), subscribed: devices.length > 0 };
  }

  async subscribe(userId: string, data: PushSubscribeData): Promise<void> {
    await this.repository.save(userId, {
      endpoint: data.endpoint,
      p256dh: data.keys.p256dh,
      auth: data.keys.auth,
      language: data.language,
    });
  }

  unsubscribe(userId: string, endpoint: string): Promise<void> {
    return this.repository.remove(userId, endpoint);
  }

  /** Sends a test notification to the user's own devices. Returns how many arrived. */
  async test(userId: string): Promise<number> {
    let delivered = 0;
    for (const device of await this.repository.listForUser(userId)) {
      const outcome = await this.sender.send(device, testMessage(asLanguage(device.language)));
      if (outcome === 'sent') delivered += 1;
      if (outcome === 'gone') await this.repository.removeEndpoint(device.endpoint);
    }
    return delivered;
  }

  /**
   * The daily job: for each person with a subscribed device, today's coach note as one
   * notification per device, but only when spending is clearly under or over the plan.
   * One person's failure never stops the others.
   */
  async sendDailyNotes(): Promise<PushJobResult> {
    const result: PushJobResult = { sent: 0, skipped: 0, removed: 0, failed: 0 };
    const byUser = new Map<string, Awaited<ReturnType<PushRepository['listAll']>>>();
    for (const device of await this.repository.listAll()) {
      byUser.set(device.userId, [...(byUser.get(device.userId) ?? []), device]);
    }
    for (const [userId, devices] of byUser) {
      try {
        const [user, { note }] = await Promise.all([
          this.users.findById(userId),
          this.coach.note(userId),
        ]);
        if (!user || !note) {
          result.skipped += 1;
          continue;
        }
        let any = false;
        for (const device of devices) {
          const message = noteMessage(note, user.baseCurrency, asLanguage(device.language));
          if (!message) continue;
          any = true;
          const outcome = await this.sender.send(device, message);
          if (outcome === 'sent') result.sent += 1;
          else if (outcome === 'gone') {
            await this.repository.removeEndpoint(device.endpoint);
            result.removed += 1;
          } else result.failed += 1;
        }
        if (!any) result.skipped += 1;
      } catch (error) {
        result.failed += 1;
        this.log.warn(`Coach notification failed for one user: ${(error as Error).message}`);
      }
    }
    return result;
  }
}
