import { Controller, Post, Body, UnauthorizedException, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { SmesService } from '../smes/smes.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    constructor(
        private authService: AuthService,
        private smesService: SmesService,
    ) { }

    @Post('register')
    @ApiOperation({ summary: 'Register a new SME' })
    async register(@Body() registerDto: RegisterDto) {
        return this.smesService.create(registerDto.name, registerDto.email, registerDto.password);
    }

    @HttpCode(HttpStatus.OK)
    @Post('login')
    @ApiOperation({ summary: 'Login and get JWT token' })
    async login(@Body() loginDto: LoginDto) {
        const sme = await this.authService.validateSme(loginDto.email, loginDto.password);
        if (!sme) {
            throw new UnauthorizedException();
        }
        return this.authService.login(sme);
    }
}
