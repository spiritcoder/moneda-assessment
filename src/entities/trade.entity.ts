import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { SME } from './sme.entity';
import { Ad } from './ad.entity';

export enum TradeStatus {
    PENDING = 'PENDING',
    SENT = 'SENT',
    RECEIVED = 'RECEIVED',
    FULFILLED = 'FULFILLED',
    DISPUTED = 'DISPUTED',
    CANCELLED = 'CANCELLED',
}

@Entity('trades')
export class Trade {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    adId: string;

    @ManyToOne(() => Ad)
    @JoinColumn({ name: 'adId' })
    ad: Ad;

    @Column()
    buyerId: string;

    @ManyToOne(() => SME)
    @JoinColumn({ name: 'buyerId' })
    buyer: SME;

    @Column()
    sellerId: string;

    @ManyToOne(() => SME)
    @JoinColumn({ name: 'sellerId' })
    seller: SME;

    @Column({ type: 'decimal', precision: 20, scale: 2 })
    amount: number;

    @Column({ type: 'decimal', precision: 20, scale: 2, default: 0 })
    platformFee: number;

    @Column({ type: 'enum', enum: TradeStatus, default: TradeStatus.PENDING })
    status: TradeStatus;

    @CreateDateColumn()
    createdAt: Date;
}
