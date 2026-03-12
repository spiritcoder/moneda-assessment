import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('system_wallets')
export class SystemWallet {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'decimal', precision: 20, scale: 2, default: 0 })
    balance: number;

    @UpdateDateColumn()
    updatedAt: Date;
}
