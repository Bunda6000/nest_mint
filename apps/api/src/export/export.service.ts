import { Inject, Injectable } from '@nestjs/common';
import type { ExportResponse } from '@pennypeak/shared';
import { Clock } from '../common/clock.js';
import { INCOME_REPOSITORY, type IncomeRepository } from '../income/income.repository.js';
import {
  TRANSACTIONS_REPOSITORY,
  type TransactionsRepository,
} from '../transactions/transactions.repository.js';
import { USERS_REPOSITORY, type UsersRepository } from '../users/users.repository.js';

/** Collects a person's own expenses and income for download (data portability). */
@Injectable()
export class ExportService {
  constructor(
    @Inject(TRANSACTIONS_REPOSITORY) private readonly transactions: TransactionsRepository,
    @Inject(INCOME_REPOSITORY) private readonly income: IncomeRepository,
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
    private readonly clock: Clock,
  ) {}

  async everything(userId: string): Promise<ExportResponse> {
    const [transactions, income, user] = await Promise.all([
      this.transactions.listAll(userId),
      this.income.list(userId),
      this.users.findById(userId),
    ]);
    return {
      exportedAt: this.clock.now().toISOString(),
      currency: user?.baseCurrency ?? 'EUR',
      transactions,
      income,
    };
  }
}
