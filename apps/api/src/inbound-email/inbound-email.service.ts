import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import {
  ErrorCode,
  type InboxItemResponse,
  type InboxResponse,
  type PasteEmailData,
} from '@pennypeak/shared';
import {
  BILLS_REPOSITORY,
  type BillRecord,
  type BillsRepository,
} from '../bills/bills.repository.js';
import { BillsService } from '../bills/bills.service.js';
import { ApiException } from '../common/api.exception.js';
import { Clock } from '../common/clock.js';
import { readEmail } from './email-reader.js';
import { htmlToText } from './html-text.js';
import {
  INBOX_REPOSITORY,
  type InboxEmailRecord,
  type InboxRepository,
  type NewInboxEmail,
} from './inbox.repository.js';

/** "bills-<token>@domain", also inside "Name <bills-<token>@domain>". */
const ADDRESS = /bills-([a-z0-9]{8,64})@/i;

export function tokenFromAddress(to: string): string | null {
  return ADDRESS.exec(to)?.[1]?.toLowerCase() ?? null;
}

/** The address a user forwards bills to, or null while no email domain is set up. */
export function addressFor(token: string, domain: string | undefined): string | null {
  const clean = domain?.trim().toLowerCase();
  return clean ? `bills-${token}@${clean}` : null;
}

const notFound = () => new ApiException(HttpStatus.NOT_FOUND, ErrorCode.NotFound, 'No such email.');
const conflict = (message: string) =>
  new ApiException(HttpStatus.CONFLICT, ErrorCode.Conflict, message);
const invalid = (message: string) =>
  new ApiException(HttpStatus.BAD_REQUEST, ErrorCode.ValidationFailed, message, {
    billIds: message,
  });

@Injectable()
export class InboundEmailService {
  private readonly log = new Logger(InboundEmailService.name);

  constructor(
    @Inject(INBOX_REPOSITORY) private readonly inbox: InboxRepository,
    @Inject(BILLS_REPOSITORY) private readonly billRecords: BillsRepository,
    private readonly bills: BillsService,
    private readonly clock: Clock,
  ) {}

  /** The forwarding address of a user; null until the email domain is configured. */
  async address(userId: string): Promise<string | null> {
    return addressFor(await this.inbox.tokenFor(userId), process.env.INBOX_EMAIL_DOMAIN);
  }

  /**
   * An email arrived from the email service. Whose it is comes from the secret in the address it was
   * sent to; mail for an unknown address is dropped without an error, so nobody can probe addresses.
   */
  async receive(input: {
    to: string;
    from: string;
    subject: string;
    text?: string;
    html?: string;
  }) {
    const token = tokenFromAddress(input.to);
    const userId = token ? await this.inbox.findUserIdByToken(token) : null;
    if (!userId) {
      this.log.warn('Email for an unknown address dropped');
      return { accepted: false };
    }
    return { accepted: await this.store(userId, input) };
  }

  /** An email pasted in by hand, for the signed-in user. */
  async paste(userId: string, input: PasteEmailData): Promise<{ accepted: boolean }> {
    return { accepted: await this.store(userId, input) };
  }

  private async store(
    userId: string,
    input: { from: string; subject: string; text?: string; html?: string },
  ): Promise<boolean> {
    const text = input.text?.trim() ? input.text : input.html ? htmlToText(input.html) : '';
    const read = readEmail({ from: input.from, subject: input.subject, text });
    // Mail that is not about a bill is not worth the person's attention.
    if (read.kind === 'unknown' && read.amountMinor === null) return false;
    const email: NewInboxEmail = {
      fromAddress: input.from.slice(0, 300),
      subject: input.subject.slice(0, 300),
      kind: read.kind,
      sender: read.sender,
      amountMinor: read.amountMinor,
      dueDate: read.dueDate,
      paidOn: read.paidOn,
      reference: read.reference,
      customerRef: read.customerRef,
      hasInterest: read.hasInterest,
      paidItems: read.paid,
    };
    if (await this.inbox.existsSame(userId, email)) return false;
    await this.inbox.create(userId, email);
    return true;
  }

  async list(userId: string): Promise<InboxResponse> {
    const [records, unpaid, address] = await Promise.all([
      this.inbox.listPending(userId),
      this.billRecords.listUnpaid(userId),
      this.address(userId),
    ]);
    const items: InboxItemResponse[] = [];
    for (const record of records) {
      items.push(toItem(record, await this.suggest(userId, record, unpaid)));
    }
    return { items, address };
  }

  /** Unpaid bills an email probably belongs to: by invoice number first, then by a sender seen before. */
  private async suggest(
    userId: string,
    email: InboxEmailRecord,
    unpaid: BillRecord[],
  ): Promise<string[]> {
    if (email.kind === 'payment') {
      const refs = new Set(email.paidItems.map((p) => p.reference));
      return unpaid.filter((b) => b.invoiceRef && refs.has(b.invoiceRef)).map((b) => b.id);
    }
    if (email.kind !== 'invoice') return [];
    if (email.reference) {
      const same = unpaid.find((b) => b.invoiceRef === email.reference);
      if (same) return [same.id];
    }
    if (!email.customerRef) return [];
    const obligationId = await this.inbox.knownObligation(userId, email.sender, email.customerRef);
    if (!obligationId) return [];
    const mine = unpaid.filter((b) => b.obligationId === obligationId);
    const month = email.dueDate?.slice(0, 7);
    const best = mine.find((b) => b.period === month) ?? mine[0];
    return best ? [best.id] : [];
  }

  /**
   * The person confirmed the email belongs to these bills. An invoice fills in the bill's real amount
   * and invoice number; a payment confirmation marks the bills paid on the day the email says.
   */
  async confirm(userId: string, id: string, billIds: string[]): Promise<InboxResponse> {
    const email = await this.inbox.find(userId, id);
    if (!email) throw notFound();
    if (email.status !== 'pending') throw conflict('This email was already handled.');

    let obligationId: string | null = null;
    if (email.kind === 'invoice') {
      if (billIds.length !== 1) throw invalid('An invoice belongs to exactly one bill.');
      if (email.amountMinor === null) throw invalid('No amount was found in this email.');
      const bill = await this.bills.update(userId, billIds[0]!, {
        actualAmountMinor: email.amountMinor,
        ...(email.reference && { invoiceRef: email.reference }),
      });
      obligationId = bill.obligationId;
    } else if (email.kind === 'payment') {
      const paidOn = email.paidOn ?? this.clock.now().toISOString().slice(0, 10);
      await this.bills.payMany(userId, { billIds, paidOn });
    } else {
      throw invalid('This email is not an invoice or a payment.');
    }

    if (!(await this.inbox.finish(userId, id, 'applied', obligationId))) {
      throw conflict('This email was already handled.');
    }
    return this.list(userId);
  }

  async ignore(userId: string, id: string): Promise<InboxResponse> {
    const email = await this.inbox.find(userId, id);
    if (!email) throw notFound();
    await this.inbox.finish(userId, id, 'ignored', null);
    return this.list(userId);
  }
}

function toItem(record: InboxEmailRecord, suggestedBillIds: string[]): InboxItemResponse {
  return {
    id: record.id,
    receivedAt: record.receivedAt,
    from: record.fromAddress,
    subject: record.subject,
    kind: record.kind,
    sender: record.sender,
    amountMinor: record.amountMinor,
    dueDate: record.dueDate,
    paidOn: record.paidOn,
    reference: record.reference,
    hasInterest: record.hasInterest,
    paidItems: record.paidItems,
    suggestedBillIds,
  };
}
