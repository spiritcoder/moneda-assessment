import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RaiseDisputeDto {
    @ApiProperty({ example: 'Goods not received', description: 'The reason for opening the dispute' })
    @IsString()
    @IsNotEmpty()
    reason: string;

    @ApiProperty({ type: 'string', format: 'binary', required: false, description: 'Optional evidence file' })
    @IsOptional()
    file?: any;
}
