import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToOne, OneToMany } from 'typeorm';
import { Wallet } from './wallet.entity';

@Entity('smes')
export class SME {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    name: string;

    @Column({ unique: true })
    email: string;

    @Column({ select: false })
    passwordHash: string;

    @CreateDateColumn()
    createdAt: Date;

    @OneToOne(() => Wallet, (wallet) => wallet.sme, { cascade: true })
    wallet: Wallet;
}
