import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsDateString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { RecordType } from '@prisma/client';

export class CreateRecordDto {
  @ApiProperty({
    example: 1500.5,
    description: 'Amount must be greater than 0',
  })
  @IsNumber()
  @Min(0.01, { message: 'Amount must be greater than 0' })
  amount: number;

  @ApiProperty({
    enum: RecordType,
    example: RecordType.INCOME,
    description: 'Must be INCOME or EXPENSE',
  })
  @IsEnum(RecordType, { message: 'Type must be INCOME or EXPENSE' })
  type: RecordType;

  @ApiProperty({ example: 'Salary', description: 'Category is required' })
  @IsString()
  @IsNotEmpty({ message: 'Category is required' })
  category: string;

  @ApiProperty({
    example: '2024-01-15T00:00:00.000Z',
    description: 'ISO 8601 date string',
  })
  @IsDateString({}, { message: 'date must be a valid ISO 8601 date string' })
  date: string;

  @ApiPropertyOptional({ example: 'Monthly salary payment' })
  @IsOptional()
  @IsString()
  notes?: string;
}
