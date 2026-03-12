import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { SME } from './sme.entity';

export enum AdType {
    BUY = 'BUY',
    SELL = 'SELL',
}

export enum AdStatus {
    OPEN = 'OPEN',
    MATCHED = 'MATCHED',
    CANCELLED = 'CANCELLED',
}

@Entity('ads')
export class Ad {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    creatorId: string;

    @ManyToOne(() => SME)
    @JoinColumn({ name: 'creatorId' })
    creator: SME;

    @Column({ type: 'enum', enum: AdType })
    type: AdType;

    @Column({ type: 'decimal', precision: 20, scale: 2 })
    amount: number;

    @Column({ default: 'Trade Advertisement' })
    title: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ nullable: true })
    imageUrl: string;

    @Column({ type: 'enum', enum: AdStatus, default: AdStatus.OPEN })
    status: AdStatus;

    @CreateDateColumn()
    createdAt: Date;
}
