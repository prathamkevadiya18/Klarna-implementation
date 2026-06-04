import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrdersService } from '../orders/orders.service';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class KlarnaService {
  private baseUrl: string;
  private authHeader: string;

  constructor(
    private configService: ConfigService,
    private ordersService: OrdersService,
  ) {
    const username = this.configService.get<string>('KLARNA_USERNAME');
    const password = this.configService.get<string>('KLARNA_PASSWORD');
    this.baseUrl = this.configService.get<string>('KLARNA_BASE_URL') || 'https://api.playground.klarna.com';
    this.authHeader = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
  }

 
  async createSessionByOrderId(orderId: string) {
    const order = this.ordersService.findOne(orderId);

    const body = {
      purchase_country: 'US',
      purchase_currency: order.currency,
      locale: 'en-US',
      order_amount: order.amount,
      order_tax_amount: 0,
      order_lines: order.order_lines.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_amount: item.total_amount,
        tax_rate: 0,
        total_tax_amount: 0,
      })),
      intent: 'buy',
    };

    const response = await fetch(`${this.baseUrl}/payments/v1/sessions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.authHeader,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Klarna session failed: ${response.status} - ${JSON.stringify(error)}`,
      );
    }

    const klarnaResponse = await response.json();

    return {
      order_id: order.id,
      session_id: klarnaResponse.session_id,
      client_token: klarnaResponse.client_token,
      payment_method_categories: klarnaResponse.payment_method_categories,
    };
  }

  
  async placeOrder(orderId: string, authorizationToken: string) {
    const order = this.ordersService.findOne(orderId);

    const body = {
      purchase_country: 'US',
      purchase_currency: order.currency,
      locale: 'en-US',
      order_amount: order.amount,
      order_tax_amount: 0,
      order_lines: order.order_lines.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_amount: item.total_amount,
        tax_rate: 0,
        total_tax_amount: 0,
      })),
    };

    const response = await fetch(
      `${this.baseUrl}/payments/v1/authorizations/${authorizationToken}/order`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.authHeader,
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Klarna place order failed: ${response.status} - ${JSON.stringify(error)}`,
      );
    }

    const result = await response.json();
    this.ordersService.update(orderId, {
      status: 'placed',
      klarnaOrderId: result.order_id,
      fraudStatus: result.fraud_status,
    });
    return result;
  }

  async captureOrder(orderId: string) {
    const order = this.ordersService.findOne(orderId);
    if (!order.klarnaOrderId) {
      throw new Error(`Order "${orderId}" has no Klarna order ID. Place the order first.`);
    }

    const body = {
      captured_amount: order.amount,
      description: 'Capturing payment for order',
      order_lines: order.order_lines.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_amount: item.total_amount,
        tax_rate: 0,
        total_tax_amount: 0,
      })),
    };

    const response = await fetch(
      `${this.baseUrl}/ordermanagement/v1/orders/${order.klarnaOrderId}/captures`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.authHeader,
          'Klarna-Idempotency-Key': uuidv4(),
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Klarna capture order failed: ${response.status} - ${JSON.stringify(error)}`,
      );
    }

    const captureId = response.headers.get('capture-id') || response.headers.get('Capture-Id') || '';

    this.ordersService.update(orderId, {
      status: 'captured',
      klarnaCaptureId: captureId,
    });

    return {
      message: 'Order captured successfully',
      capture_id: captureId,
      klarna_order_id: order.klarnaOrderId,
    };
  }

  async cancelOrder(orderId: string) {
    const order = this.ordersService.findOne(orderId);
    if (!order.klarnaOrderId) {
      throw new Error(`Order "${orderId}" has no Klarna order ID. Place the order first.`);
    }

    const response = await fetch(
      `${this.baseUrl}/ordermanagement/v1/orders/${order.klarnaOrderId}/cancel`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.authHeader,
          'Klarna-Idempotency-Key': uuidv4(),
        },
        body: JSON.stringify({}),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Klarna cancel order failed: ${response.status} - ${JSON.stringify(error)}`,
      );
    }

    this.ordersService.update(orderId, {
      status: 'cancelled',
    });

    return {
      message: 'Order cancelled successfully',
      klarna_order_id: order.klarnaOrderId,
    };
  }

  async refundOrder(orderId: string) {
    const order = this.ordersService.findOne(orderId);
    if (!order.klarnaOrderId) {
      throw new Error(`Order "${orderId}" has no Klarna order ID. Place the order first.`);
    }

    const body = {
      refunded_amount: order.amount,
      description: 'Refunding payment for order',
      order_lines: order.order_lines.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_amount: item.total_amount,
        tax_rate: 0,
        total_tax_amount: 0,
      })),
    };

    const response = await fetch(
      `${this.baseUrl}/ordermanagement/v1/orders/${order.klarnaOrderId}/refunds`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: this.authHeader,
          'Klarna-Idempotency-Key': uuidv4(),
        },
        body: JSON.stringify(body),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        `Klarna refund failed: ${response.status} - ${JSON.stringify(error)}`,
      );
    }

    const refundId = response.headers.get('refund-id') || response.headers.get('Refund-Id') || '';

    this.ordersService.update(orderId, {
      status: 'refunded',
      klarnaRefundId: refundId,
    });

    return {
      message: 'Order refunded successfully',
      refund_id: refundId,
      klarna_order_id: order.klarnaOrderId,
    };
  }
}
