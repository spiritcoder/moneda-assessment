import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradesService } from './trades.service';
import { TradesController } from './trades.controller';
import { Trade } from '../entities/trade.entity';
import { Ad } from '../entities/ad.entity';
import { WalletModule } from '../wallet/wallet.module';
import { AdsModule } from '../ads/ads.module';
import { Dispute } from '../entities/dispute.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Trade, Ad, Dispute]),
    AuthModule,
    forwardRef(() => WalletModule),
    forwardRef(() => AdsModule),
  ],
  controllers: [TradesController],
  providers: [TradesService],
  exports: [TradesService],
})
export class TradesModule { }
