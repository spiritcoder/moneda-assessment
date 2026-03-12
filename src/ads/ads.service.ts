import { Injectable, BadRequestException, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Ad, AdType, AdStatus } from '../entities/ad.entity';
import { WalletService } from '../wallet/wallet.service';
import { TransactionReason } from '../entities/wallet-transaction.entity';
import { GetAdsFilterDto } from './dto/get-ads-filter.dto';
import { LienStatus } from '../entities/lien.entity';

@Injectable()
export class AdsService {
    private readonly AD_SETUP_FEE = 5.0;

    constructor(
        @InjectRepository(Ad)
        private adsRepository: Repository<Ad>,
        private walletService: WalletService,
    ) { }

    async createAd(creatorId: string, type: AdType, amount: number, title: string, description?: string, imageUrl?: string): Promise<Ad> {
        // Check and Deduct Setup Fee
        const wallet = await this.walletService.getWalletBySmeId(creatorId);
        const { realBalance } = this.walletService.calculateBalances(wallet);

        if (realBalance < this.AD_SETUP_FEE) {
            throw new BadRequestException('Insufficient balance to pay ad setup fee');
        }

        if (type === AdType.BUY && realBalance < amount + this.AD_SETUP_FEE) {
            throw new BadRequestException('Insufficient balance for ad amount and fee');
        }

        const ad = this.adsRepository.create({
            creatorId,
            type,
            amount,
            title,
            description,
            imageUrl,
            status: AdStatus.OPEN,
        });

        const savedAd = await this.adsRepository.save(ad);

        // Debit the fee
        await this.walletService.collectFee(creatorId, this.AD_SETUP_FEE, TransactionReason.AD_SETUP_FEE, savedAd.id);

        if (type === AdType.BUY) {
            await this.walletService.placeLien(creatorId, amount, { adId: savedAd.id });
        }

        return savedAd;
    }

    async findAll(filters: GetAdsFilterDto): Promise<[Ad[], number]> {
        const { status = AdStatus.OPEN, minAmount, maxAmount, page = 1, limit = 10, ...otherFilters } = filters;

        const where: any = {
            ...otherFilters,
            status,
        };

        if (minAmount !== undefined || maxAmount !== undefined) {
            where.amount = Between(
                minAmount !== undefined ? minAmount : 0,
                maxAmount !== undefined ? maxAmount : 1000000000,
            );
        }

        return this.adsRepository.findAndCount({
            where,
            relations: ['creator'],
            take: limit,
            skip: (page - 1) * limit,
            order: { createdAt: 'DESC' },
        });
    }

    async findOne(id: string): Promise<Ad> {
        const ad = await this.adsRepository.findOne({ where: { id }, relations: ['creator'] });
        if (!ad) throw new NotFoundException('Ad not found');
        return ad;
    }

    async updateStatus(id: string, status: AdStatus): Promise<void> {
        await this.adsRepository.update(id, { status });
    }

    async cancelAd(id: string, userId: string): Promise<void> {
        const ad = await this.findOne(id);
        if (ad.creatorId !== userId) throw new ForbiddenException('You can only cancel your own ads');
        if (ad.status !== AdStatus.OPEN) throw new BadRequestException('Only OPEN ads can be cancelled');

        await this.adsRepository.update(id, { status: AdStatus.CANCELLED });

        if (ad.type === AdType.BUY) {
            const wallet = await this.walletService.getWalletBySmeId(userId);
            const activeLien = wallet.liens?.find(l => l.adId === id && l.status === LienStatus.ACTIVE);
            if (activeLien) {
                await this.walletService.releaseLien(activeLien.id);
            }
        }
    }
}
