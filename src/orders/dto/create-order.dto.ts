export class CreateOrderDto {
  name: string;
  address: string;
  amount: number;
  currency: string;  // "USD", "EUR", "SEK"
  order_lines: {
    name: string;
    quantity: number;
    unit_price: number;
    total_amount: number;
  }[];
}
