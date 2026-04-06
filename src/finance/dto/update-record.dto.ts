import { PartialType } from '@nestjs/swagger';
import { CreateRecordDto } from './create-record.dto';

/**
 * UpdateRecordDto inherits all fields from CreateRecordDto
 * but makes every field optional — PATCH semantics.
 */
export class UpdateRecordDto extends PartialType(CreateRecordDto) {}
