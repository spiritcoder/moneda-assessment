import { Controller, Get, Param, UseGuards, NotFoundException, Query, Patch, Body, Request, ParseIntPipe } from '@nestjs/common';
import { SmesService } from './smes.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery, ApiBody } from '@nestjs/swagger';

@ApiTags('smes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('smes')
export class SmesController {
    constructor(private readonly smesService: SmesService) { }

    @Get()
    @ApiOperation({ summary: 'Fetch all SMEs with pagination and search' })
    @ApiQuery({ name: 'search', required: false, description: 'Search by name or email' })
    @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
    @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
    async findAll(
        @Query('search') search?: string,
        @Query('page', new ParseIntPipe({ optional: true })) page: number = 1,
        @Query('limit', new ParseIntPipe({ optional: true })) limit: number = 10
    ) {
        const [items, total] = await this.smesService.findAll(page, limit, search);
        return { items, total, page, limit };
    }

    @Patch('profile')
    @ApiOperation({ summary: 'Update current SME profile' })
    @ApiBody({ schema: { type: 'object', properties: { name: { type: 'string' }, email: { type: 'string' } } } })
    async updateProfile(@Request() req, @Body() body: { name?: string, email?: string }) {
        return this.smesService.updateProfile(req.user.userId, body.name, body.email);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Fetch SME details and wallet balance' })
    async findOne(@Param('id') id: string) {
        const sme = await this.smesService.findOne(id);
        if (!sme) {
            throw new NotFoundException('SME not found');
        }
        return sme;
    }
}
