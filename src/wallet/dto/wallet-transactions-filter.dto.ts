import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsDateString, IsUUID, IsNumber, Min } from 'class-validator';
import { TransactionType, TransactionReason } from '../../entities/wallet-transaction.entity';
import { Type } from 'class-transformer';

export class WalletTransactionsFilterDto {
    @ApiPropertyOptional({ enum: TransactionType })
    @IsOptional()
    @IsEnum(TransactionType)
    type?: TransactionType;

    @ApiPropertyOptional({ enum: TransactionReason })
    @IsOptional()
    @IsEnum(TransactionReason)
    reason?: TransactionReason;

    @ApiPropertyOptional({ description: 'Filter by reference ID (Ad or Trade ID)' })
    @IsOptional()
    @IsUUID()
    referenceId?: string;

    @ApiPropertyOptional({ description: 'Start date (ISO 8601)' })
    @IsOptional()
    @IsDateString()
    startDate?: string;

    @ApiPropertyOptional({ description: 'End date (ISO 8601)' })
    @IsOptional()
    @IsDateString()
    endDate?: string;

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
