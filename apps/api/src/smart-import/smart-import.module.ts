import { Module } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { SmartImportController } from './smart-import.controller.js';
import { SmartImportService } from './smart-import.service.js';

@Module({
  controllers: [SmartImportController],
  providers: [Clock, SmartImportService],
})
export class SmartImportModule {}
