import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmesService } from './smes.service';
import { SmesController } from './smes.controller';
import { SME } from '../entities/sme.entity';
import { Wallet } from '../entities/wallet.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SME, Wallet]),
    forwardRef(() => AuthModule),
  ],
  providers: [SmesService],
  controllers: [SmesController],
  exports: [SmesService],
})
export class SmesModule { }
