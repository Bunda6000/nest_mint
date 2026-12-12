import { Module } from '@nestjs/common';
import { IncomeModule } from '../income/income.module.js';
import { TransactionsModule } from '../transactions/transactions.module.js';
import { IDEA_SETTINGS_REPOSITORY } from './idea-settings.repository.js';
import { InsightsController } from './insights.controller.js';
import { InsightsService } from './insights.service.js';
import { PrismaIdeaSettingsRepository } from './prisma-idea-settings.repository.js';

@Module({
  imports: [IncomeModule, TransactionsModule],
  controllers: [InsightsController],
  providers: [
    InsightsService,
    { provide: IDEA_SETTINGS_REPOSITORY, useClass: PrismaIdeaSettingsRepository },
  ],
  exports: [InsightsService],
})
export class InsightsModule {}
