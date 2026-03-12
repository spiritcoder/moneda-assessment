import { ApiProperty } from '@nestjs/swagger';

export class FundWalletDto {
    @ApiProperty({ example: 'sme-id-123', description: 'ID of the SME whose wallet will be funded' })
    smeId: string;

    @ApiProperty({ example: 1000, description: 'Amount to fund' })
    amount: number;

    @ApiProperty({ example: 'musax-secret-123', description: 'Maintenance/testing secret key' })
    secret: string;
}
