import { Controller, Get, Post, Body, UseGuards, Request, UnauthorizedException, Query } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { Public } from '../auth/public.decorator';
import { WalletTransactionsFilterDto } from './dto/wallet-transactions-filter.dto';

@ApiTags('wallet')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wallet')
export class WalletController {
    constructor(private readonly walletService: WalletService) { }

    @Get('balance')
    @ApiOperation({ summary: 'Get current ledger and real balances' })
    async getBalance(@Request() req) {
        const wallet = await this.walletService.getWalletBySmeId(req.user.userId);
        return this.walletService.calculateBalances(wallet);
    }

    @Get('transactions')
    @ApiOperation({ summary: 'View wallet transaction history' })
    async getTransactions(@Request() req, @Query() filterDto: WalletTransactionsFilterDto) {
        const [items, total] = await this.walletService.findTransactions(req.user.userId, filterDto);
        return {
            items,
            total,
            page: filterDto.page,
            limit: filterDto.limit,
        };
    }

    @Public()
    @Post('testing/webhook/fund')
    @ApiOperation({ summary: 'Webhook to fund a wallet for testing' })
    async fund(@Body() fundWalletDto: FundWalletDto) {
        // Basic secret check for "security" in testing
        if (fundWalletDto.secret !== 'musax-secret-123') {
            throw new UnauthorizedException('Invalid testing secret');
        }
        return this.walletService.fundWallet(fundWalletDto.smeId, fundWalletDto.amount);
    }
}
