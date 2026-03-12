import { Controller, Get, Post, Body, UseGuards, Request, Query, Param, UseInterceptors, UploadedFile } from '@nestjs/common';
import { AdsService } from './ads.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { AdType } from '../entities/ad.entity';
import { CreateAdDto } from './dto/create-ad.dto';
import { GetAdsFilterDto } from './dto/get-ads-filter.dto';
import { FileInterceptor } from '@nestjs/platform-express';

@ApiTags('ads')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ads')
export class AdsController {
    constructor(private readonly adsService: AdsService) { }

    @Post()
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Create a Buy or Sell ad with optional image' })
    async create(
        @Request() req,
        @Body() createAdDto: CreateAdDto,
        @UploadedFile() file: Express.Multer.File
    ) {
        return this.adsService.createAd(
            req.user.userId,
            createAdDto.type,
            createAdDto.amount,
            createAdDto.title,
            createAdDto.description,
            file?.path
        );
    }

    @Get()
    @ApiOperation({ summary: 'List ads with filters and pagination' })
    async findAll(@Query() filterDto: GetAdsFilterDto) {
        const [items, total] = await this.adsService.findAll(filterDto);
        return {
            items,
            total,
            page: filterDto.page,
            limit: filterDto.limit,
        };
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get specific ad details' })
    async findOne(@Param('id') id: string) {
        return this.adsService.findOne(id);
    }

    @Post(':id/cancel')
    @ApiOperation({ summary: 'Cancel an open ad' })
    async cancel(@Param('id') id: string, @Request() req) {
        return this.adsService.cancelAd(id, req.user.userId);
    }
}
