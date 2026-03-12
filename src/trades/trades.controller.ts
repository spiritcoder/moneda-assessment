import { Controller, Get, Post, Body, UseGuards, Request, Param, Query, UseInterceptors, UploadedFile } from '@nestjs/common';
import { TradesService } from './trades.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { RaiseDisputeDto } from './dto/raise-dispute.dto';
import { ResolveDisputeDto } from './dto/resolve-dispute.dto';
import { GetTradesFilterDto } from './dto/get-trades-filter.dto';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('trades')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('trades')
export class TradesController {
    constructor(private readonly tradesService: TradesService) { }

    @Post(':adId/order')
    @ApiOperation({ summary: 'Place an order on an ad' })
    async createOrder(@Param('adId') adId: string, @Request() req) {
        return this.tradesService.createOrder(adId, req.user.userId);
    }

    @Get()
    @ApiOperation({ summary: 'List user trades' })
    async findAll(@Request() req, @Query() filterDto: GetTradesFilterDto) {
        const [items, total] = await this.tradesService.findAll(req.user.userId, filterDto);
        return {
            items,
            total,
            page: filterDto.page,
            limit: filterDto.limit,
        };
    }

    @Post(':id/mark-sent')
    @ApiOperation({ summary: 'Seller: mark goods as sent' })
    async markSent(@Param('id') id: string, @Request() req) {
        return this.tradesService.markSent(id, req.user.userId);
    }

    @Post(':id/mark-received')
    @ApiOperation({ summary: 'Buyer: mark goods as received and fulfill trade' })
    async markReceived(@Param('id') id: string, @Request() req) {
        return this.tradesService.markReceived(id, req.user.userId);
    }

    @Post(':id/dispute')
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Raise a dispute' })
    async raiseDispute(
        @Param('id') id: string,
        @Body() raiseDisputeDto: RaiseDisputeDto,
        @UploadedFile() file: Express.Multer.File,
        @Request() req
    ) {
        return this.tradesService.raiseDispute(id, req.user.userId, raiseDisputeDto.reason, file?.path);
    }

    @Post('dispute/:disputeId/resolve')
    @ApiOperation({ summary: 'Resolve a dispute and settle funds' })
    async resolveDispute(
        @Param('disputeId') disputeId: string,
        @Body() resolveDto: ResolveDisputeDto
    ) {
        return this.tradesService.resolveDispute(disputeId, resolveDto);
    }
}
