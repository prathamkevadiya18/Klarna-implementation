import { Controller, Post, Param, Body } from '@nestjs/common';
import { KlarnaService } from './klarna.service';

@Controller('klarna')
export class KlarnaController {
  constructor(private readonly klarnaService: KlarnaService) {}

  @Post('create-session/:orderId')
  async createSession(@Param('orderId') orderId: string) {
    return this.klarnaService.createSessionByOrderId(orderId);
  }

  // Authorization token se Klarna mein order place karo
  @Post('place-order/:orderId')
  async placeOrder(
    @Param('orderId') orderId: string,
    @Body('authorization_token') authorizationToken: string,
  ) {
    return this.klarnaService.placeOrder(orderId, authorizationToken);
  }

  // Placed Klarna order ko capture karo
  @Post('capture-order/:orderId')
  async captureOrder(@Param('orderId') orderId: string) {
    return this.klarnaService.captureOrder(orderId);
  }

  // Placed order ko cancel/release karo
  @Post('cancel-order/:orderId')
  async cancelOrder(@Param('orderId') orderId: string) {
    return this.klarnaService.cancelOrder(orderId);
  }

  // Captured order ko refund karo
  @Post('refund-order/:orderId')
  async refundOrder(@Param('orderId') orderId: string) {
    return this.klarnaService.refundOrder(orderId);
  }
}
