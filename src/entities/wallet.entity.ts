import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn, OneToMany } from 'typeorm';
import { SME } from './sme.entity';
import { WalletTransaction } from './wallet-transaction.entity';
import { Lien } from './lien.entity';

@Entity('wallets')
export class Wallet {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'decimal', precision: 20, scale: 2, default: 0 })
    ledgerBalance: number;

    @Column()
    smeId: string;

    @OneToOne(() => SME, (sme) => sme.wallet)
    @JoinColumn({ name: 'smeId' })
    sme: SME;

    @OneToMany(() => WalletTransaction, (tx) => tx.wallet)
    transactions: WalletTransaction[];

    @OneToMany(() => Lien, (lien) => lien.wallet)
    liens: Lien[];
}
