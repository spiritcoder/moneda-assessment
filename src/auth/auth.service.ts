import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { SmesService } from '../smes/smes.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        private smesService: SmesService,
        private jwtService: JwtService,
    ) { }

    async validateSme(email: string, pass: string): Promise<any> {
        const sme = await this.smesService.findByEmail(email);
        if (sme && (await bcrypt.compare(pass, sme.passwordHash))) {
            const { passwordHash, ...result } = sme;
            return result;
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
