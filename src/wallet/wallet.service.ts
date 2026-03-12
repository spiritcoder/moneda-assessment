import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Between } from 'typeorm';
import { Wallet } from '../entities/wallet.entity';
import { WalletTransaction, TransactionType, TransactionReason } from '../entities/wallet-transaction.entity';
import { Lien, LienStatus } from '../entities/lien.entity';
import { SystemWallet } from '../entities/system-wallet.entity';
import { WalletTransactionsFilterDto } from './dto/wallet-transactions-filter.dto';

@Injectable()
export class WalletService {
    constructor(
        @InjectRepository(Wallet)
        private walletRepository: Repository<Wallet>,
        @InjectRepository(WalletTransaction)
        private txRepository: Repository<WalletTransaction>,
        @InjectRepository(Lien)
        private lienRepository: Repository<Lien>,
        @InjectRepository(SystemWallet)
        private systemWalletRepository: Repository<SystemWallet>,
        private dataSource: DataSource,
    ) { }

    async getWalletBySmeId(smeId: string): Promise<Wallet> {
        const wallet = await this.walletRepository.findOne({
            where: { smeId },
            relations: ['liens'],
        });
        if (!wallet) {
            throw new NotFoundException('Wallet not found for this SME');
        }
        return wallet;
    }

    calculateBalances(wallet: Wallet) {
        const activeLiensAmount = (wallet.liens || [])
            .filter((l) => l.status === LienStatus.ACTIVE)
            .reduce((sum, l) => sum + Number(l.amount), 0);

        const ledgerBalance = Number(wallet.ledgerBalance);
        const realBalance = ledgerBalance - activeLiensAmount;

        return { ledgerBalance, realBalance, activeLiensAmount };
    }

    async fundWallet(smeId: string, amount: number): Promise<WalletTransaction> {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const wallet = await queryRunner.manager.findOne(Wallet, {
                where: { smeId },
                lock: { mode: 'pessimistic_write' },
            });

            if (!wallet) throw new NotFoundException('Wallet not found');

            wallet.ledgerBalance = Number(wallet.ledgerBalance) + amount;
            await queryRunner.manager.save(wallet);

            const tx = this.txRepository.create({
                walletId: wallet.id,
                amount,
                type: TransactionType.CREDIT,
                reason: TransactionReason.FUNDING,
            });
            const savedTx = await queryRunner.manager.save(tx);

            await queryRunner.commitTransaction();
            return savedTx;
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async placeLien(smeId: string, amount: number, reference: { adId?: string; tradeId?: string }): Promise<Lien> {
        const wallet = await this.getWalletBySmeId(smeId);
        const { realBalance } = this.calculateBalances(wallet);

        if (realBalance < amount) {
            throw new BadRequestException('Insufficient real balance to place lien');
        }

        const lien = this.lienRepository.create({
            walletId: wallet.id,
            amount,
            status: LienStatus.ACTIVE,
            adId: reference.adId,
            tradeId: reference.tradeId,
        });

        return this.lienRepository.save(lien);
    }

    async fulfillLien(lienId: string, tradeId: string): Promise<void> {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const lien = await queryRunner.manager.findOne(Lien, {
                where: { id: lienId, status: LienStatus.ACTIVE },
                lock: { mode: 'pessimistic_write' },
            });

            if (!lien) throw new NotFoundException('Active lien not found');

            const wallet = await queryRunner.manager.findOne(Wallet, {
                where: { id: lien.walletId },
                lock: { mode: 'pessimistic_write' },
            });

            if (!wallet) throw new NotFoundException('Wallet not found for found lien');

            // Mark Lien as Fulfilled
            lien.status = LienStatus.FULFILLED;
            lien.tradeId = tradeId;
            await queryRunner.manager.save(lien);

            // Perform Debit in Ledger
            wallet.ledgerBalance = Number(wallet.ledgerBalance) - Number(lien.amount);
            await queryRunner.manager.save(wallet);

            // Record Transaction
            const tx = this.txRepository.create({
                walletId: wallet.id,
                amount: lien.amount,
                type: TransactionType.DEBIT,
                reason: TransactionReason.TRADE_SWEEP,
                referenceId: tradeId,
            });
            await queryRunner.manager.save(tx);

            await queryRunner.commitTransaction();
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async releaseLien(lienId: string): Promise<void> {
        const lien = await this.lienRepository.findOne({ where: { id: lienId, status: LienStatus.ACTIVE } });
        if (!lien) throw new NotFoundException('Active lien not found');

        lien.status = LienStatus.RELEASED;
        await this.lienRepository.save(lien);
    }

    async collectFee(smeId: string, amount: number, reason: TransactionReason, referenceId: string): Promise<void> {
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            // Debit SME wallet
            const wallet = await queryRunner.manager.findOne(Wallet, {
                where: { smeId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!wallet) throw new NotFoundException('Wallet not found');

            wallet.ledgerBalance = Number(wallet.ledgerBalance) - amount;
            await queryRunner.manager.save(wallet);

            const tx = this.txRepository.create({
                walletId: wallet.id,
                amount,
                type: TransactionType.DEBIT,
                reason,
                referenceId,
            });
            await queryRunner.manager.save(tx);

            // Credit System Wallet
            let systemWallet = await queryRunner.manager.findOne(SystemWallet, { where: {} });
            if (!systemWallet) {
                systemWallet = this.systemWalletRepository.create({ balance: 0 });
            }
            systemWallet.balance = Number(systemWallet.balance) + amount;
            await queryRunner.manager.save(systemWallet);

            await queryRunner.commitTransaction();
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async findTransactions(smeId: string, filters: WalletTransactionsFilterDto): Promise<[WalletTransaction[], number]> {
        const wallet = await this.getWalletBySmeId(smeId);
        const { type, reason, referenceId, startDate, endDate, page = 1, limit = 10 } = filters;

        const where: any = { walletId: wallet.id };
        if (type) where.type = type;
        if (reason) where.reason = reason;
        if (referenceId) where.referenceId = referenceId;

        if (startDate || endDate) {
            where.createdAt = Between(
                startDate ? new Date(startDate) : new Date(0),
                endDate ? new Date(endDate) : new Date(),
            );
        }

        return this.txRepository.findAndCount({
            where,
            take: limit,
            skip: (page - 1) * limit,
            order: { createdAt: 'DESC' },
        });
    }
}
