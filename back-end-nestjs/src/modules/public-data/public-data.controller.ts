import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PublicDataService } from './public-data.service';
import { Public } from '../auth/public.decorator';

@Public()
@ApiTags('public')
@Controller('public')
export class PublicDataController {
  constructor(private readonly service: PublicDataService) {}

  @Get('anonymous-responses-data')
  @ApiOperation({
    summary:
      'Public read-only data for anonymous questionnaire simulation without persistence',
  })
  @ApiOkResponse({
    description: 'Public anonymous questionnaire data loaded successfully.',
  })
  getAnonymousResponsesData() {
    return this.service.getAnonymousResponsesData();
  }
}
