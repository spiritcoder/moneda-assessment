import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Wallet } from './wallet.entity';

export enum TransactionType {
    CREDIT = 'CREDIT',
    DEBIT = 'DEBIT',
}

export enum TransactionReason {
    FUNDING = 'FUNDING',
    AD_SETUP_FEE = 'AD_SETUP_FEE',
    TRADE_SWEEP = 'TRADE_SWEEP',
    PLATFORM_FEE = 'PLATFORM_FEE',
}

@Entity('wallet_transactions')
export class WalletTransaction {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    walletId: string;

    @ManyToOne(() => Wallet, (wallet) => wallet.transactions)
    @JoinColumn({ name: 'walletId' })
    wallet: Wallet;

    @Column({ type: 'decimal', precision: 20, scale: 2 })
    amount: number;

    @Column({ type: 'enum', enum: TransactionType })
    type: TransactionType;

    @Column({ type: 'enum', enum: TransactionReason })
    reason: TransactionReason;

    @Column({ nullable: true })
    referenceId: string;
    @CreateDateColumn()
    createdAt: Date;
}
