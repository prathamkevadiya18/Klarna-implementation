import { Module } from '@nestjs/common';
import { KlarnaService } from './klarna.service';
import { KlarnaController } from './klarna.controller';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [OrdersModule],
  controllers: [KlarnaController],
  providers: [KlarnaService],
  exports: [KlarnaService],
})
export class KlarnaModule {}
