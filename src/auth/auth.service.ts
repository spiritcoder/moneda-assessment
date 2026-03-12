import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SmesService } from '../smes/smes.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
    constructor(
        private smesService: SmesService,
        private jwtService: JwtService,
    ) { }

    async validateSme(email: string, pass: string): Promise<any> {
        if (!email || !pass) {
            return null;
        }

        const sme = await this.smesService.findByEmail(email);

        if (sme) {
            const isValid = await bcrypt.compare(pass, sme.passwordHash);

            if (isValid) {
                const { passwordHash, ...result } = sme;
                return result;
            }
        }

        return null;
    }

    async login(sme: any) {
        const payload = { email: sme.email, sub: sme.id };
        return {
            access_token: this.jwtService.sign(payload),
        };
    }
}
