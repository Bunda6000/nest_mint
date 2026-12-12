import { Controller, Get } from '@nestjs/common';
import type { ExportResponse } from '@pennypeak/shared';
import { type AuthenticatedUser, CurrentUser } from '../auth/current-user.decorator.js';
import { ExportService } from './export.service.js';

@Controller('export')
export class ExportController {
  constructor(private readonly data: ExportService) {}

  /** The signed-in person's own expenses and income, for the "Download my data" buttons. */
  @Get()
  everything(@CurrentUser() user: AuthenticatedUser): Promise<ExportResponse> {
    return this.data.everything(user.id);
  }
}
