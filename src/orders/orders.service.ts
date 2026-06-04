import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class OrdersService {
  private orders: any[] = [];

  create(createOrderDto: CreateOrderDto) {
    const order = {
      id: uuidv4(),
      name: createOrderDto.name,
      address: createOrderDto.address,
      amount: createOrderDto.amount,
      currency: createOrderDto.currency,
      order_lines: createOrderDto.order_lines,
      status: 'pending',
      createdAt: new Date(),
    };

    this.orders.push(order);
    return order;
  }

  findOne(id: string) {
    const order = this.orders.find((o) => o.id === id);
    if (!order) {
      throw new NotFoundException(`Order "${id}" not found`);
    }
    return order;
  }

  update(id: string, updateData: any) {
    const order = this.findOne(id);
    Object.assign(order, updateData);
    return order;
  }
}
