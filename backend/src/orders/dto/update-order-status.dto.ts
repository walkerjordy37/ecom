import { IsIn } from 'class-validator';

const STATUSES = [
  'PENDING',
  'WHATSAPP_CONFIRMED',
  'SHIPPING',
  'DELIVERED',
  'CANCELLED',
] as const;

export class UpdateOrderStatusDto {
  @IsIn(STATUSES)
  status: (typeof STATUSES)[number];
}
