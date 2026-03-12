import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Trade } from './trade.entity';
import { SME } from './sme.entity';

export enum DisputeStatus {
    OPEN = 'OPEN',
    RESOLVED = 'RESOLVED',
}

export enum DisputeVerdict {
    REFUND = 'REFUND',
    FULFILL = 'FULFILL',
}

@Entity('disputes')
export class Dispute {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    tradeId: string;

    @ManyToOne(() => Trade)
    @JoinColumn({ name: 'tradeId' })
    trade: Trade;

    @Column()
    raisedById: string;

    @ManyToOne(() => SME)
    @JoinColumn({ name: 'raisedById' })
    raisedBy: SME;

    @Column('text')
    reason: string;

    @Column({ nullable: true })
    evidenceUrl: string;

    @Column({ type: 'enum', enum: DisputeStatus, default: DisputeStatus.OPEN })
    status: DisputeStatus;

    @Column({ type: 'enum', enum: DisputeVerdict, nullable: true })
    verdict?: DisputeVerdict;

    @Column({ type: 'text', nullable: true })
    adminNotes?: string;

    @CreateDateColumn()
    createdAt: Date;
}
