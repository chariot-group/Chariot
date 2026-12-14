import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Min } from 'class-validator';

/**
 * Body of the internal token credit (`POST /user/internal/tokens`), sent by the payment
 * service after a confirmed Stripe payment (FR-security-internal-routes).
 */
export class AddTokensInternalDto {
  @ApiProperty({ example: '3f1c2b9e-6d1a-4b8e-9c2f-1a2b3c4d5e6f' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 50, minimum: 1 })
  @IsInt()
  @Min(1)
  amount: number;
}
