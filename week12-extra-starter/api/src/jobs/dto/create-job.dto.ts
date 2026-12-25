import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateJobDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  fileName: string;

  @IsInt()
  @Min(1)
  @Max(50)
  pages: number;
}
