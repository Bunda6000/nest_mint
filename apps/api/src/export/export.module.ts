import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { IncomeModule } from '../income/income.module.js';
import { TransactionsModule } from '../transactions/transactions.module.js';
import { UsersModule } from '../users/users.module.js';
import { ExportController } from './export.controller.js';
import { ExportService } from './export.service.js';

@Module({
  imports: [TransactionsModule, IncomeModule, UsersModule],
  controllers: [ExportController],
  providers: [ExportService, Clock],
})
export class ExportModule {}
