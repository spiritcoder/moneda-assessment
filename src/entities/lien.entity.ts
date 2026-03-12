import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Wallet } from './wallet.entity';

export enum LienStatus {
    ACTIVE = 'ACTIVE',
    RELEASED = 'RELEASED',
    FULFILLED = 'FULFILLED',
}

@Entity('liens')
export class Lien {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    walletId: string;

    @ManyToOne(() => Wallet, (wallet) => wallet.liens)
    @JoinColumn({ name: 'walletId' })
    wallet: Wallet;

    @Column({ type: 'decimal', precision: 20, scale: 2 })
    amount: number;

    @Column({ type: 'enum', enum: LienStatus, default: LienStatus.ACTIVE })
    status: LienStatus;

    @Column({ nullable: true })
    tradeId: string;

    @Column({ nullable: true })
    adId: string;

    @CreateDateColumn()
    createdAt: Date;
}
