import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsNumber, Min, IsUUID } from 'class-validator';
import { AdType, AdStatus } from '../../entities/ad.entity';
import { Type } from 'class-transformer';

export class GetAdsFilterDto {
    @ApiPropertyOptional({ enum: AdType })
    @IsOptional()
    @IsEnum(AdType)
    type?: AdType;

    @ApiPropertyOptional({ enum: AdStatus, default: AdStatus.OPEN })
    @IsOptional()
    @IsEnum(AdStatus)
    status?: AdStatus = AdStatus.OPEN;

    @ApiPropertyOptional()
    @IsOptional()
    @IsUUID()
    creatorId?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    minAmount?: number;

    @ApiPropertyOptional()
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    maxAmount?: number;

    @ApiPropertyOptional({ default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    page?: number = 1;

    @ApiPropertyOptional({ default: 10 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    limit?: number = 10;
}
