import { Module } from '@nestjs/common';
import { IdeaDismissalsController } from './idea-dismissals.controller.js';
import { IdeaDismissalsService } from './idea-dismissals.service.js';

@Module({
  controllers: [IdeaDismissalsController],
  providers: [IdeaDismissalsService],
})
export class IdeaDismissalsModule {}
