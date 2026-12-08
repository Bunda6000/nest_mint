import type { PaidItem } from './email-reader.js';

export const INBOX_REPOSITORY = Symbol('INBOX_REPOSITORY');

export type InboxStatus = 'pending' | 'applied' | 'ignored';

/** What was read from one email. The text of the email is not kept. */
export interface NewInboxEmail {
  fromAddress: string;
  subject: string;
  kind: 'invoice' | 'payment' | 'unknown';
  sender: string;
  amountMinor: number | null;
  /** "YYYY-MM-DD". */
  dueDate: string | null;
  paidOn: string | null;
  reference: string | null;
  customerRef: string | null;
  hasInterest: boolean;
  paidItems: PaidItem[];
}

export interface InboxEmailRecord extends NewInboxEmail {
  id: string;
  /** ISO timestamp. */
  receivedAt: string;
  status: InboxStatus;
  obligationId: string | null;
}

/**
 * Every method takes the owner's id and only touches that user's rows, except `findUserIdByToken`:
 * the one lookup that starts from the secret in an address, to find whose email arrived (see
 * docs/adr/006-user-data-isolation.md).
 */
export interface InboxRepository {
  /** The secret part of the user's forwarding address; made the first time it is asked for. */
  tokenFor(userId: string): Promise<string>;

  /** Whose address the token is, or null. */
  findUserIdByToken(token: string): Promise<string | null>;

  create(userId: string, email: NewInboxEmail): Promise<InboxEmailRecord>;

  /** The same email already waiting or handled (same kind, number and amount), so a re-forward adds nothing. */
  existsSame(userId: string, email: NewInboxEmail): Promise<boolean>;

  /** Emails still waiting, newest first. */
  listPending(userId: string): Promise<InboxEmailRecord[]>;

  find(userId: string, id: string): Promise<InboxEmailRecord | null>;

  /**
   * Marks a pending email applied or ignored. False when it is not pending any more (handled a moment
   * ago, or not the user's), so a double tap cannot apply it twice.
   */
  finish(
    userId: string,
    id: string,
    status: 'applied' | 'ignored',
    obligationId: string | null,
  ): Promise<boolean>;

  /**
   * The obligation the user last confirmed an email for: from this sender and customer number when
   * there is one, else from the same sender address.
   */
  knownObligation(
    userId: string,
    sender: string,
    customerRef: string | null,
    fromAddress: string,
  ): Promise<string | null>;

  /** How many emails from this address the user applied and ignored, to learn what they care about. */
  senderHistory(userId: string, fromAddress: string): Promise<{ applied: number; ignored: number }>;

  listTrusted(userId: string): Promise<string[]>;
  trust(userId: string, fromAddress: string): Promise<void>;
  untrust(userId: string, fromAddress: string): Promise<void>;
}
