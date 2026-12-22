import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { TokenStatus, TriageLevel } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsEmail, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { JwtAuthGuard } from './auth.module';
import { QueueService } from './queue.service';

class CheckInDto {
  @IsString() @IsNotEmpty() patientName: string;
  @IsString() @IsNotEmpty() contactPhone: string;
  @IsOptional() @Transform(({ value }) => (value === '' ? undefined : value)) @IsEmail() contactEmail?: string;
  @IsOptional() @Transform(({ value }) => (value === '' ? undefined : value)) @IsString() appointmentCode?: string;
  @IsEnum(TriageLevel) triage: TriageLevel;
  @IsUUID() servicePointId: string;
}

class CallNextDto {
  @IsUUID() servicePointId: string;
  @IsString() @IsNotEmpty() counterName: string;
}

class CompleteDto {
  @IsIn([TokenStatus.COMPLETED, TokenStatus.NO_SHOW]) status: TokenStatus;
}

@Controller('queue')
export class QueueController {
  constructor(private readonly service: QueueService) {}

  @Get('health')
  health() {
    return { status: 'ok', service: 'queuesense-api' };
  }

  @Get('board')
  getBoard() {
    return this.service.getBoard();
  }

  @Post('check-in')
  checkIn(@Body() dto: CheckInDto) {
    return this.service.checkIn(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('call-next')
  callNext(@Body() dto: CallNextDto) {
    return this.service.callNext(dto.servicePointId, dto.counterName);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('tokens/:id/status')
  complete(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CompleteDto) {
    return this.service.completeToken(id, dto.status);
  }
}
