import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between, EntityManager } from 'typeorm';
import { Trade, TradeStatus } from '../entities/trade.entity';
import { Ad, AdStatus, AdType } from '../entities/ad.entity';
import { WalletService } from '../wallet/wallet.service';
import { AdsService } from '../ads/ads.service';
import { Lien, LienStatus } from '../entities/lien.entity';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction, TransactionType, TransactionReason } from '../entities/wallet-transaction.entity';
import { Dispute, DisputeStatus, DisputeVerdict } from '../entities/dispute.entity';
import { GetTradesFilterDto } from './dto/get-trades-filter.dto';
import { ResolveDisputeDto } from './dto/resolve-dispute.dto';

@Injectable()
export class TradesService {
    private readonly PLATFORM_FEE_PERCENT = 0.05; // 5%

    constructor(
        @InjectRepository(Trade)
        private tradesRepository: Repository<Trade>,
        @InjectRepository(Ad)
        private adsRepository: Repository<Ad>,
        @InjectRepository(Dispute)
        private disputeRepository: Repository<Dispute>,
        private walletService: WalletService,
        private adsService: AdsService,
        private dataSource: DataSource,
    ) { }

    async createOrder(adId: string, matchingUserId: string): Promise<Trade> {
        const ad = await this.adsService.findOne(adId);
        if (ad.status !== AdStatus.OPEN) {
            throw new BadRequestException('Ad is no longer open');
        }
        if (ad.creatorId === matchingUserId) {
            throw new BadRequestException('You cannot trade with yourself');
        }

        const isBuyAd = ad.type === AdType.BUY;
        const buyerId = isBuyAd ? ad.creatorId : matchingUserId;
        const sellerId = isBuyAd ? matchingUserId : ad.creatorId;

        if (!isBuyAd) {
            await this.walletService.placeLien(matchingUserId, ad.amount, { adId: ad.id });
        }

        const platformFee = Number(ad.amount) * this.PLATFORM_FEE_PERCENT;

        const trade = this.tradesRepository.create({
            adId: ad.id,
            buyerId,
            sellerId,
            amount: ad.amount,
            platformFee,
            status: TradeStatus.PENDING,
        });

        const savedTrade = await this.tradesRepository.save(trade);
        await this.adsService.updateStatus(ad.id, AdStatus.MATCHED);

        return savedTrade;
    }

    async markSent(tradeId: string, userId: string): Promise<Trade> {
        const trade = await this.tradesRepository.findOne({ where: { id: tradeId } });
        if (!trade) throw new NotFoundException('Trade not found');
        if (trade.sellerId !== userId) throw new ForbiddenException('Only the seller can mark as sent');
        if (trade.status !== TradeStatus.PENDING) throw new BadRequestException('Invalid trade status');

        trade.status = TradeStatus.SENT;
        return this.tradesRepository.save(trade);
    }

    async markReceived(tradeId: string, userId: string): Promise<Trade> {
        const trade = await this.tradesRepository.findOne({ where: { id: tradeId }, relations: ['ad'] });
        if (!trade) throw new NotFoundException('Trade not found');
        if (trade.buyerId !== userId) throw new ForbiddenException('Only the buyer can mark as received');
        if (trade.status !== TradeStatus.SENT) throw new BadRequestException('Trade must be in SENT status');

        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const lien = await queryRunner.manager.findOne(Lien, {
                where: { adId: trade.adId, status: LienStatus.ACTIVE },
                lock: { mode: 'pessimistic_write' },
            });

            if (!lien) throw new NotFoundException('Active lien not found for this trade');

            lien.status = LienStatus.FULFILLED;
            lien.tradeId = trade.id;
            await queryRunner.manager.save(lien);

            await this.executeFundSweep(queryRunner.manager, trade);

            trade.status = TradeStatus.FULFILLED;
            const savedTrade = await queryRunner.manager.save(trade);

            await queryRunner.commitTransaction();
            return savedTrade;
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    /**
     * Internal helper to credit seller and debit buyer ledger, and collect platform fee.
     * Assumes caller handles transaction and locks.
     */
    private async executeFundSweep(manager: EntityManager, trade: Trade): Promise<void> {
        const buyerWallet = await manager.findOne(Wallet, {
            where: { smeId: trade.buyerId },
            lock: { mode: 'pessimistic_write' },
        });
        if (!buyerWallet) throw new NotFoundException('Buyer wallet not found');

        buyerWallet.ledgerBalance = Number(buyerWallet.ledgerBalance) - Number(trade.amount);
        await manager.save(buyerWallet);

        const sellerWallet = await manager.findOne(Wallet, {
            where: { smeId: trade.sellerId },
            lock: { mode: 'pessimistic_write' },
        });
        if (!sellerWallet) throw new NotFoundException('Seller wallet not found');

        const creditAmount = Number(trade.amount) - Number(trade.platformFee);
        sellerWallet.ledgerBalance = Number(sellerWallet.ledgerBalance) + creditAmount;
        await manager.save(sellerWallet);

        const buyerTx = manager.create(WalletTransaction, {
            walletId: buyerWallet.id,
            amount: trade.amount,
            type: TransactionType.DEBIT,
            reason: TransactionReason.TRADE_SWEEP,
            referenceId: trade.id,
        });
        await manager.save(buyerTx);

        const sellerTx = manager.create(WalletTransaction, {
            walletId: sellerWallet.id,
            amount: creditAmount,
            type: TransactionType.CREDIT,
            reason: TransactionReason.TRADE_SWEEP,
            referenceId: trade.id,
        });
        await manager.save(sellerTx);

        await this.walletService.collectFee(trade.sellerId, Number(trade.platformFee), TransactionReason.PLATFORM_FEE, trade.id);
    }

    async raiseDispute(tradeId: string, userId: string, reason: string, evidenceUrl?: string): Promise<Dispute> {
        const trade = await this.tradesRepository.findOne({ where: { id: tradeId } });
        if (!trade) throw new NotFoundException('Trade not found');
        if (trade.buyerId !== userId && trade.sellerId !== userId) {
            throw new ForbiddenException('You are not part of this trade');
        }

        trade.status = TradeStatus.DISPUTED;
        await this.tradesRepository.save(trade);

        const dispute = this.disputeRepository.create({
            tradeId: trade.id,
            raisedById: userId,
            reason,
            evidenceUrl,
            status: DisputeStatus.OPEN,
        });

        return this.disputeRepository.save(dispute);
    }

    async resolveDispute(disputeId: string, resolveDto: ResolveDisputeDto): Promise<Dispute> {
        const dispute = await this.disputeRepository.findOne({ where: { id: disputeId }, relations: ['trade'] });
        if (!dispute) throw new NotFoundException('Dispute not found');
        if (dispute.status === DisputeStatus.RESOLVED) throw new BadRequestException('Dispute is already resolved');

        const trade = dispute.trade;
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const lien = await queryRunner.manager.findOne(Lien, {
                where: { adId: trade.adId, status: LienStatus.ACTIVE },
                lock: { mode: 'pessimistic_write' },
            });

            if (resolveDto.verdict === DisputeVerdict.REFUND) {
                if (lien) {
                    lien.status = LienStatus.RELEASED;
                    await queryRunner.manager.save(lien);
                }
                trade.status = TradeStatus.CANCELLED;
            } else {
                if (!lien) throw new BadRequestException('No active lien found to fulfill');
                lien.status = LienStatus.FULFILLED;
                lien.tradeId = trade.id;
                await queryRunner.manager.save(lien);

                await this.executeFundSweep(queryRunner.manager, trade);
                trade.status = TradeStatus.FULFILLED;
            }

            await queryRunner.manager.save(trade);

            dispute.status = DisputeStatus.RESOLVED;
            dispute.verdict = resolveDto.verdict;
            dispute.adminNotes = resolveDto.adminNotes;
            const savedDispute = await queryRunner.manager.save(dispute);

            await queryRunner.commitTransaction();
            return savedDispute;
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async findAll(userId: string, filters: GetTradesFilterDto): Promise<[Trade[], number]> {
        const { status, startDate, endDate, page = 1, limit = 10 } = filters;

        const baseConditions = [
            { buyerId: userId },
            { sellerId: userId }
        ];

        let whereClause = baseConditions;

        if (status || startDate || endDate) {
            whereClause = baseConditions.map(condition => {
                const newCondition: any = { ...condition };
                if (status) newCondition.status = status;
                if (startDate || endDate) {
                    newCondition.createdAt = Between(
                        startDate ? new Date(startDate) : new Date(0),
                        endDate ? new Date(endDate) : new Date(),
                    );
                }
                return newCondition;
            });
        }

        return this.tradesRepository.findAndCount({
            where: whereClause,
            relations: ['ad', 'buyer', 'seller'],
            take: limit,
            skip: (page - 1) * limit,
            order: { createdAt: 'DESC' },
        });
    }
}
