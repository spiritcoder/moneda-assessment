import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString, IsOptional } from 'class-validator';
import { DisputeVerdict } from '../../entities/dispute.entity';

export class ResolveDisputeDto {
    @ApiProperty({ enum: DisputeVerdict, example: DisputeVerdict.REFUND })
    @IsEnum(DisputeVerdict)
    @IsNotEmpty()
    verdict: DisputeVerdict;

    @ApiProperty({ example: 'Evidence shows goods were never sent.', required: false })
    @IsString()
    @IsOptional()
    adminNotes?: string;
}
