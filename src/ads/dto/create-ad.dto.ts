import { ApiProperty } from '@nestjs/swagger';
import { AdType } from '../../entities/ad.entity';
import { IsEnum, IsNumber, IsString, IsNotEmpty, IsOptional, Min } from 'class-validator';

export class CreateAdDto {
    @ApiProperty({ example: 'Selling USD for NGN', description: 'Title of the ad' })
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiProperty({ example: 'Fast trade, reliable seller', description: 'Detailed description (optional)', required: false })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiProperty({ enum: AdType, description: 'Type of the ad: "BUY" or "SELL"' })
    @IsEnum(AdType)
    type: AdType;

    @ApiProperty({ example: 100, description: 'The amount for the ad' })
    @IsNumber()
    @Min(1)
    amount: number;

    @ApiProperty({ type: 'string', format: 'binary', required: false, description: 'Optional ad image' })
    @IsOptional()
    file?: any;
}
