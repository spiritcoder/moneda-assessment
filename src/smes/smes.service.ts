import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { SME } from '../entities/sme.entity';
import { Wallet } from '../entities/wallet.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class SmesService {
    constructor(
        @InjectRepository(SME)
        private smesRepository: Repository<SME>,
        @InjectRepository(Wallet)
        private walletRepository: Repository<Wallet>,
    ) { }

    async create(name: string, email: string, passwordPlain: string): Promise<SME> {
        const existing = await this.smesRepository.findOne({ where: { email } });
        if (existing) {
            throw new ConflictException('SME with this email already exists');
        }

        const passwordHash = await bcrypt.hash(passwordPlain, 10);
        const sme = this.smesRepository.create({
            name,
            email,
            passwordHash,
        });

        const savedSme = await this.smesRepository.save(sme);

        // Initialize wallet
        const wallet = this.walletRepository.create({
            smeId: savedSme.id,
            ledgerBalance: 0,
        });
        await this.walletRepository.save(wallet);

        const { passwordHash: _, ...result } = savedSme;
        return result as SME;
    }

    async findAll(page: number = 1, limit: number = 10, search?: string): Promise<[SME[], number]> {
        const where = search ? [
            { name: ILike(`%${search}%`) },
            { email: ILike(`%${search}%`) }
        ] : {};

        return this.smesRepository.findAndCount({
            where,
            relations: ['wallet'],
            take: Number(limit),
            skip: (Number(page) - 1) * Number(limit),
            order: { createdAt: 'DESC' },
        });
    }

    async updateProfile(id: string, name?: string, email?: string): Promise<SME> {
        const sme = await this.smesRepository.findOne({ where: { id } });
        if (!sme) throw new NotFoundException('SME not found');

        if (email && email !== sme.email) {
            const existing = await this.smesRepository.findOne({ where: { email } });
            if (existing) throw new ConflictException('Email already in use');
            sme.email = email;
        }
        if (name) sme.name = name;

        return this.smesRepository.save(sme);
    }

    async findByEmail(email: string): Promise<SME | undefined> {
        const sme = await this.smesRepository.findOne({
            where: { email },
            select: ['id', 'email', 'passwordHash', 'name'],
        });
        return sme ?? undefined;
    }

    async findOne(id: string): Promise<SME | undefined> {
        const sme = await this.smesRepository.findOne({
            where: { id },
            relations: ['wallet', 'wallet.liens'],
        });
        return sme ?? undefined;
    }
}
