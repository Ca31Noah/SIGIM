import { Transform } from 'class-transformer'
import {
  IsBoolean,
  IsEmail,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator'

const emptyToUndefined = ({ value }: { value: unknown }) =>
  value === '' ? undefined : value

export class CreateCitizenReportDto {
  @IsString()
  @MinLength(3)
  @MaxLength(150)
  title!: string

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string

  @IsOptional()
  @IsString()
  @MaxLength(80)
  problemType?: string

  @IsUUID()
  categoryId!: string

  @IsLatitude()
  latitude!: number

  @IsLongitude()
  longitude!: number

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(300)
  address?: string

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  perceivedUrgency?: number

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  isAnonymous?: boolean

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(120)
  reporterName?: string

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEmail()
  reporterEmail?: string

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(30)
  reporterPhone?: string
}

export class TrackReportQueryDto {
  @IsOptional()
  @Transform(emptyToUndefined)
  @IsEmail()
  email?: string

  @IsOptional()
  @Transform(emptyToUndefined)
  @IsString()
  @MaxLength(30)
  phone?: string
}
