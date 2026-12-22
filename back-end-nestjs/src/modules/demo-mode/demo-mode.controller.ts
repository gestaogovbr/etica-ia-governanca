import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { DemoModeService } from './demo-mode.service';
import { SubmitDemoModeAssessmentDto } from './dto/submit-demo-mode-assessment.dto';
import { MetricsQueryDto } from './dto/metrics-query.dto';
import { ListAssessmentsQueryDto } from './dto/list-assessments-query.dto';
import { Public } from '../auth/public.decorator';
import { AdminGuard } from '../auth/admin.guard';
import { AuditSkip } from '../../common/decorators/audit.decorators';
import { DemoModeThrottlerGuard } from './demo-mode-throttler.guard';

const FROM_QUERY = {
  name: 'from',
  required: false,
  type: String,
  example: '2026-11-01',
  description: 'Inicio do periodo (YYYY-MM-DD ou ISO), pela data da visita',
};
const TO_QUERY = {
  name: 'to',
  required: false,
  type: String,
  example: '2026-11-30',
  description: 'Fim do periodo; data sem hora inclui o dia inteiro',
};
const TRACK_QUERY = {
  name: 'track_code',
  required: false,
  type: String,
  example: 'A_EQUIDADE',
  description: 'Trilha seguida apos a triagem',
};
const STATUS_QUERY = {
  name: 'status',
  required: false,
  type: String,
  example: 'FINISHED',
  description: 'IN_PROGRESS ou FINISHED',
};

const LIMIT_QUERY = {
  name: 'limit',
  required: false,
  type: Number,
  example: 25,
  description: 'Quantas visitas retornar (1 a 200, padrao 25)',
};
const OFFSET_QUERY = {
  name: 'offset',
  required: false,
  type: Number,
  example: 0,
  description: 'Quantas visitas pular, para paginar',
};

@ApiTags('demo-mode')
@Controller('demo-mode')
export class DemoModeController {
  constructor(private readonly service: DemoModeService) {}

  // AuditSkip e obrigatorio: o AuditInterceptor gravaria IP e user agent da submissao.
  @Public()
  @AuditSkip()
  @UseGuards(DemoModeThrottlerGuard)
  @ApiOperation({
    summary: 'Store a test mode assessment section',
  })
  @Post('assessments')
  submit(@Body() dto: SubmitDemoModeAssessmentDto) {
    return this.service.submit(dto);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'List test mode visits, without their answers' })
  @ApiQuery(FROM_QUERY)
  @ApiQuery(TO_QUERY)
  @ApiQuery(TRACK_QUERY)
  @ApiQuery(STATUS_QUERY)
  @ApiQuery(LIMIT_QUERY)
  @ApiQuery(OFFSET_QUERY)
  @Get('assessments')
  list(@Query() query: ListAssessmentsQueryDto) {
    return this.service.list(query);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'One test mode visit with all of its answers' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiNotFoundResponse({ description: 'demo_mode_assessment.not_found' })
  @Get('assessments/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Aggregated metrics of test mode assessments' })
  @ApiQuery(FROM_QUERY)
  @ApiQuery(TO_QUERY)
  @ApiQuery(TRACK_QUERY)
  @ApiQuery(STATUS_QUERY)
  @Get('metrics')
  metrics(@Query() query: MetricsQueryDto) {
    return this.service.metrics(query);
  }

  @UseGuards(AdminGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'How many visitors chose each option, per question',
  })
  @ApiQuery(FROM_QUERY)
  @ApiQuery(TO_QUERY)
  @ApiQuery(TRACK_QUERY)
  @ApiQuery(STATUS_QUERY)
  @Get('metrics/answer-distribution')
  answerDistribution(@Query() query: MetricsQueryDto) {
    return this.service.answerDistribution(query);
  }
}
